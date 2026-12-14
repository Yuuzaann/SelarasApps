import { randomUUID } from 'node:crypto';
import { startOverlayServer, type OverlayServer } from './overlay';
import { createTwitchAdapter, createYouTubeAdapter, pollDeviceToken, requestDeviceCode, TwitchHub, TwitchTokenStore, type TwitchTokens } from '@selaras/adapters';
import { Batcher, createDemoAdapter, SessionManager } from '@selaras/chat-core';
import { settingsSchema, type AppEvent, type AppState, type Command, type SessionStatus, type Settings, type UnifiedMessage } from '@selaras/shared';
import type { HistoryStore } from '@selaras/storage';

export interface Secrets {
  twitch?: TwitchTokens;
  youtubeKey?: string;
}

export interface ControllerDeps {
  settings: Settings;
  secrets: Secrets;
  secureStorage: boolean;
  emit(event: AppEvent): void;
  saveSettings(settings: Settings): void;
  saveSecrets(secrets: Secrets): void;
  openUrl(url: string): void;
  openHistory(): HistoryStore;
}

const RECENT_LIMIT = 1000;

/** Use-case aplikasi. Sengaja bebas dari Electron agar bisa dites dan dipindah. */
export function createController(deps: ControllerDeps) {
  let settings = deps.settings;
  const secrets = { ...deps.secrets };
  let recent: UnifiedMessage[] = [];
  let history: HistoryStore | undefined;
  let twitchPending: AppState['twitch']['pending'];
  let twitchError: string | undefined;
  let loginGeneration = 0;

  let overlay: OverlayServer | undefined;
  let overlayError: string | undefined;
  let overlayGeneration = 0;
  const hiddenIds = new Set<string>();
  const hiddenUsers = new Set<string>();
  const forOverlay = (messages: UnifiedMessage[]) =>
    messages.filter((m) => !hiddenIds.has(m.id) && !hiddenUsers.has(`${m.platform}:${m.author.id}`));
  const statuses = new Map<string, SessionStatus>();
  const batcher = new Batcher<UnifiedMessage>((messages) => {
    recent = recent.concat(messages).slice(-RECENT_LIMIT);
    try {
      history?.write(messages);
    } catch (error) {
      console.error('Gagal menulis riwayat', (error as Error).message);
    }
    overlay?.send(forOverlay(messages));
    deps.emit({ type: 'messages', messages });
  });

  const twitchAuth = new TwitchTokenStore(settings.twitchClientId, secrets.twitch, (tokens) => {
    secrets.twitch = tokens;
    deps.saveSecrets(secrets);
    publish();
  });

  const manager = new SessionManager(
    [
      createTwitchAdapter(new TwitchHub(twitchAuth)),
      createYouTubeAdapter({ getApiKey: () => secrets.youtubeKey ?? '', getMinPollMs: () => settings.youtubeMinPollSeconds * 1000 }),
      createDemoAdapter(Number(process.env.SELARAS_DEMO_INTERVAL_MS) || 700),
    ],
    {
      onMessage: (m) => batcher.push(m),
      onStatus: (s) => {
        statuses.set(s.sessionId, s);
        publish();
      },
    },
  );

  function state(): AppState {
    return {
      settings,
      statuses: [...statuses.values()],
      twitch: { loggedIn: !!secrets.twitch, login: secrets.twitch?.login, pending: twitchPending, error: twitchError },
      youtube: { hasKey: !!secrets.youtubeKey },
      secureStorage: deps.secureStorage,
      overlay: {
        url: overlay && `http://127.0.0.1:${overlay.port}/overlay?key=${settings.overlayToken}`,
        error: overlayError,
        clients: overlay?.clients() ?? 0,
      },
    };
  }
  function publish() {
    deps.emit({ type: 'state', state: state() });
  }
  function save(next: Settings) {
    settings = settingsSchema.parse(next);
    deps.saveSettings(settings);
    publish();
  }
  function applyHistory() {
    if (settings.historyEnabled) {
      history ??= deps.openHistory();
      history.prune(settings.historyRetentionDays);
    } else if (history) {
      history.clear();
      history.close();
      history = undefined;
    }
  }
  async function applyOverlay() {
    const generation = ++overlayGeneration;
    overlay?.close();
    overlay = undefined;
    overlayError = undefined;
    if (!settings.overlayEnabled) return publish();
    if (!settings.overlayToken) save({ ...settings, overlayToken: randomUUID().replaceAll('-', '') });
    try {
      const started = await startOverlayServer(settings.overlayPort, settings.overlayToken, () => {
        if (generation === overlayGeneration) publish();
      });
      if (generation !== overlayGeneration) return started.close();
      overlay = started;
    } catch (error) {
      if (generation !== overlayGeneration) return;
      overlayError = (error as NodeJS.ErrnoException).code === 'EADDRINUSE'
        ? `Port ${settings.overlayPort} sedang dipakai aplikasi lain. Ganti port.`
        : `Overlay gagal dijalankan: ${(error as Error).message}`;
    }
    publish();
  }
  function testMessage(): UnifiedMessage {
    const now = new Date().toISOString();
    const text = 'Ini pesan uji overlay 👋';
    return {
      schemaVersion: 1, id: `test:${randomUUID()}`, platformMessageId: 'test', platform: 'demo', sessionId: 'test', channelId: 'test',
      timestamp: now, receivedAt: now, author: { id: 'test', displayName: 'Selaras', badges: [] },
      content: { text, parts: [{ type: 'text', text }] }, kind: 'text',
    };
  }
  function restart(platform: 'twitch' | 'youtube') {
    for (const s of settings.sessions) if (s.platform === platform) manager.start(s.id);
  }

  async function twitchLogin() {
    const generation = ++loginGeneration;
    twitchError = undefined;
    try {
      if (!settings.twitchClientId) throw new Error('Isi Client ID Twitch dahulu');
      const code = await requestDeviceCode(settings.twitchClientId);
      if (generation !== loginGeneration) return;
      twitchPending = { userCode: code.userCode, verificationUri: code.verificationUri };
      publish();
      deps.openUrl(code.verificationUri);
      const tokens = await pollDeviceToken(settings.twitchClientId, code);
      if (generation !== loginGeneration) return;
      twitchPending = undefined;
      twitchAuth.set(tokens);
      restart('twitch');
    } catch (error) {
      if (generation !== loginGeneration) return;
      twitchPending = undefined;
      twitchError = (error as Error).message;
      publish();
    }
  }

  function logoutTwitch() {
    loginGeneration++;
    twitchPending = undefined;
    twitchError = undefined;
    for (const s of settings.sessions) if (s.platform === 'twitch') manager.stop(s.id);
    twitchAuth.set(undefined);
  }

  function handle(command: Command): void {
    switch (command.type) {
      case 'hello':
        publish();
        deps.emit({ type: 'snapshot', messages: recent });
        break;
      case 'session.add': {
        const same = settings.sessions.some((s) => s.platform === command.platform && s.target.toLowerCase() === command.target.toLowerCase());
        if (same || settings.sessions.length >= 20) return;
        const session = { id: randomUUID(), platform: command.platform, target: command.target };
        save({ ...settings, sessions: [...settings.sessions, session] });
        manager.add(session);
        break;
      }
      case 'session.remove':
        manager.remove(command.id);
        statuses.delete(command.id);
        save({ ...settings, sessions: settings.sessions.filter((s) => s.id !== command.id) });
        break;
      case 'session.start':
        manager.start(command.id);
        break;
      case 'session.stop':
        manager.stop(command.id);
        break;
      case 'settings.update': {
        const clientChanged = command.patch.twitchClientId !== undefined && command.patch.twitchClientId !== settings.twitchClientId;
        if (clientChanged) logoutTwitch();
        // Hanya kunci yang dikirim yang diterapkan (default schema tidak boleh menimpa).
        const before = settings;
        save({ ...settings, ...Object.fromEntries(Object.entries(command.patch).filter(([, v]) => v !== undefined)) });
        if (before.overlayEnabled !== settings.overlayEnabled || before.overlayPort !== settings.overlayPort) void applyOverlay();
        twitchAuth.clientId = settings.twitchClientId;
        applyHistory();
        break;
      }
      case 'twitch.login':
        void twitchLogin();
        break;
      case 'twitch.logout':
        logoutTwitch();
        break;
      case 'youtube.setKey':
        secrets.youtubeKey = command.apiKey || undefined;
        deps.saveSecrets(secrets);
        publish();
        restart('youtube');
        break;
      case 'history.clear':
        history?.clear();
        recent = [];
        overlay?.clear();
        deps.emit({ type: 'snapshot', messages: [] });
        break;
      case 'overlay.test':
        overlay?.send([testMessage()]);
        break;
      case 'overlay.hide':
        if (command.id) hiddenIds.add(command.id);
        if (command.user) hiddenUsers.add(command.user);
        if (hiddenIds.size > 500) hiddenIds.delete(hiddenIds.values().next().value!);
        overlay?.remove({ id: command.id, user: command.user });
        break;
      case 'overlay.unhide':
        if (command.user) hiddenUsers.delete(command.user);
        else {
          hiddenUsers.clear();
          hiddenIds.clear();
        }
        break;
      case 'overlay.copy': // ditangani main process
      case 'window.popout':
        break; // ditangani main process
    }
  }

  applyHistory();
  if (settings.overlayEnabled) void applyOverlay();
  if (history) recent = history.recent(RECENT_LIMIT);
  for (const session of settings.sessions) manager.add(session);
  const pruneTimer = setInterval(() => history?.prune(settings.historyRetentionDays), 3_600_000);

  return {
    handle,
    state,
    dispose() {
      clearInterval(pruneTimer);
      loginGeneration++;
      manager.stopAll();
      overlayGeneration++;
      overlay?.close();
      overlay = undefined;
      batcher.flush();
      history?.close();
    },
  };
}

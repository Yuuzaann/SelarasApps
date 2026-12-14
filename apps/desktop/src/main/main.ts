import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, clipboard, ipcMain, Menu, screen, session, shell, utilityProcess, type UtilityProcess } from 'electron';
import { commandSchema, type AppEvent, type Command, type Settings } from '@selaras/shared';
import { hasSecureStorage, loadSecrets, loadSettings, saveSecrets, saveSettings } from './storage';
import type { Secrets } from '../worker/controller';

const INDEX = join(__dirname, 'renderer/index.html');
let settings: Settings;
// Disimpan di memori main agar tetap ada bila worker di-restart tanpa secure storage.
let secrets: Secrets = {};
let worker: UtilityProcess | undefined;
let quitting = false;
let crashes: number[] = [];
const windows = new Set<BrowserWindow>();
let popout: BrowserWindow | undefined;

function broadcast(event: AppEvent) {
  for (const w of windows) if (!w.isDestroyed()) w.webContents.send('app:event', event);
}

function openAllowed(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol === 'https:' && ['www.twitch.tv', 'id.twitch.tv'].includes(parsed.hostname)) void shell.openExternal(parsed.href);
}

function startWorker() {
  worker = utilityProcess.fork(join(__dirname, 'worker.cjs'), [], { serviceName: 'selaras-chat-worker' });
  worker.on('message', (message: any) => {
    if (message.type === 'event') broadcast(message.event);
    else if (message.type === 'saveSettings') {
      settings = message.settings;
      saveSettings(settings);
      for (const w of windows) w.setAlwaysOnTop(settings.alwaysOnTop);
    } else if (message.type === 'saveSecrets') saveSecrets((secrets = message.secrets));
    else if (message.type === 'openUrl') openAllowed(message.url);
  });
  worker.on('exit', () => {
    if (quitting) return;
    // Adapter crash tidak boleh mematikan UI; restart, maksimal 3x per menit.
    crashes = crashes.filter((t) => Date.now() - t < 60_000);
    crashes.push(Date.now());
    if (crashes.length <= 3) {
      startWorker();
      worker?.postMessage({ type: 'command', command: { type: 'hello' } });
    }
  });
  worker.postMessage({ type: 'init', settings, secrets, secureStorage: hasSecureStorage(), userData: app.getPath('userData') });
}

function createWindow(isPopout = false) {
  const { workArea } = screen.getPrimaryDisplay();
  const window = new BrowserWindow({
    width: Math.min(isPopout ? 440 : 1280, workArea.width),
    height: Math.min(800, workArea.height),
    minWidth: 360,
    minHeight: 400,
    backgroundColor: '#0e1015',
    alwaysOnTop: settings.alwaysOnTop,
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  windows.add(window);
  window.on('closed', () => windows.delete(window));
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (e) => e.preventDefault());
  void window.loadFile(INDEX, isPopout ? { query: { popout: '1' } } : {});
  return window;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => [...windows][0]?.focus());
  app.whenReady().then(() => {
    if (app.isPackaged) Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, done) => done(false));
    settings = loadSettings();
    ipcMain.on('app:command', (event, raw) => {
      const indexUrl = pathToFileURL(INDEX).href;
      if (!event.senderFrame?.url.startsWith(indexUrl)) return;
      const parsed = commandSchema.safeParse(raw);
      if (!parsed.success) return;
      let command: Command = parsed.data;
      // zod mengisi default pada partial(); teruskan hanya kunci yang benar-benar dikirim.
      if (command.type === 'settings.update') {
        const sent = Object.keys((raw as { patch: object }).patch);
        command = { type: 'settings.update', patch: Object.fromEntries(Object.entries(command.patch).filter(([k]) => sent.includes(k))) };
      }
      if (command.type === 'overlay.copy') return clipboard.writeText(command.url);
      if (command.type === 'window.popout') {
        if (popout && !popout.isDestroyed()) popout.focus();
        else popout = createWindow(true);
        return;
      }
      worker?.postMessage({ type: 'command', command });
    });
    secrets = loadSecrets();
    startWorker();
    createWindow();
    app.on('activate', () => windows.size === 0 && createWindow());
  });
  app.on('before-quit', () => (quitting = true));
  app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
}

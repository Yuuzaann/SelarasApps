import { unifiedMessageSchema, type ConnectionState, type MessageDraft, type PlatformId, type SessionConfig, type SessionStatus, type UnifiedMessage } from '@selaras/shared';
import { FatalAdapterError, RetryableError, type Connection, type PlatformAdapter } from './adapter';
import { backoffDelay, Deduplicator, type BackoffOptions } from './util';

export interface SessionManagerOptions {
  onMessage(message: UnifiedMessage): void;
  onStatus(status: SessionStatus): void;
  backoff?: BackoffOptions;
  /** Circuit breaker: berhenti setelah sekian kegagalan beruntun. */
  maxAttempts?: number;
  /** Koneksi harus bertahan selama ini sebelum hitungan gagal direset. */
  stableAfterMs?: number;
  connectTimeoutMs?: number;
}

interface Session {
  config: SessionConfig;
  state: ConnectionState;
  title?: string;
  detail?: string;
  connection?: Connection;
  attempts: number;
  /** Naik tiap connect/stop; callback dari koneksi lama diabaikan. */
  generation: number;
  retryTimer?: ReturnType<typeof setTimeout>;
  connectTimer?: ReturnType<typeof setTimeout>;
  stableTimer?: ReturnType<typeof setTimeout>;
}

export class SessionManager {
  private sessions = new Map<string, Session>();
  private dedup = new Deduplicator();
  private adapters: Map<PlatformId, PlatformAdapter>;
  private counter = 0;
  rejected = 0;

  constructor(adapters: PlatformAdapter[], private readonly options: SessionManagerOptions) {
    this.adapters = new Map(adapters.map((a) => [a.id, a]));
  }

  add(config: SessionConfig): void {
    if (this.sessions.has(config.id)) return;
    this.sessions.set(config.id, { config, state: 'idle', attempts: 0, generation: 0 });
    this.start(config.id);
  }

  remove(id: string): void {
    this.stop(id);
    this.sessions.delete(id);
  }

  start(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;
    session.attempts = 0;
    this.connect(session);
  }

  stop(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;
    this.teardown(session);
    this.setState(session, 'stopped');
  }

  stopAll(): void {
    for (const id of this.sessions.keys()) this.stop(id);
  }

  statuses(): SessionStatus[] {
    return [...this.sessions.values()].map((s) => this.status(s));
  }

  private status(s: Session): SessionStatus {
    return { sessionId: s.config.id, state: s.state, detail: s.detail, title: s.title };
  }

  private setState(session: Session, state: ConnectionState, detail?: string): void {
    session.state = state;
    session.detail = detail;
    this.options.onStatus(this.status(session));
  }

  private teardown(session: Session): void {
    session.generation++;
    clearTimeout(session.retryTimer);
    clearTimeout(session.connectTimer);
    clearTimeout(session.stableTimer);
    const connection = session.connection;
    session.connection = undefined;
    try {
      connection?.stop();
    } catch {
      // Adapter yang rusak tidak boleh menjatuhkan sesi lain.
    }
  }

  private connect(session: Session): void {
    this.teardown(session);
    const generation = session.generation;
    const current = () => generation === session.generation;
    const adapter = this.adapters.get(session.config.platform);
    if (!adapter) return this.setState(session, 'error', 'Platform belum didukung');

    this.setState(session, session.attempts > 0 ? 'reconnecting' : 'connecting');
    const fail = (error: unknown) => {
      if (current()) this.handleFailure(session, error);
    };
    session.connectTimer = setTimeout(
      () => fail(new RetryableError('Timeout saat menyambung')),
      this.options.connectTimeoutMs ?? 20_000,
    );

    try {
      const connection = adapter.open(session.config, {
        connected: (title) => {
          if (!current()) return;
          clearTimeout(session.connectTimer);
          session.title = title ?? session.title;
          session.stableTimer = setTimeout(() => (session.attempts = 0), this.options.stableAfterMs ?? 30_000);
          this.setState(session, 'connected');
        },
        message: (draft) => {
          if (current()) this.ingest(session, draft);
        },
        failed: fail,
      });
      // open() bisa saja sudah gagal secara sinkron.
      if (current()) session.connection = connection;
      else connection.stop();
    } catch (error) {
      fail(error);
    }
  }

  private handleFailure(session: Session, error: unknown): void {
    this.teardown(session);
    const detail = error instanceof Error ? error.message : String(error);
    if (error instanceof FatalAdapterError) return this.setState(session, 'error', detail);

    session.attempts++;
    if (session.attempts >= (this.options.maxAttempts ?? 8)) {
      return this.setState(session, 'error', `Gagal ${session.attempts}x beruntun: ${detail}`);
    }
    const delay = Math.max(
      backoffDelay(session.attempts, this.options.backoff ?? { baseMs: 1000, maxMs: 60_000 }),
      error instanceof RetryableError ? (error.retryAfterMs ?? 0) : 0,
    );
    this.setState(session, 'reconnecting', `${detail} (coba lagi ${Math.ceil(delay / 1000)} dtk)`);
    session.retryTimer = setTimeout(() => this.connect(session), delay);
  }

  private ingest(session: Session, draft: MessageDraft): void {
    const { platform, id: sessionId } = session.config;
    const parsed = unifiedMessageSchema.safeParse({
      ...draft,
      schemaVersion: 1,
      id: `${sessionId}:${++this.counter}`,
      platform,
      sessionId,
      receivedAt: new Date().toISOString(),
    });
    if (!parsed.success) {
      this.rejected++;
      return;
    }
    if (this.dedup.isDuplicate(`${platform}|${draft.channelId}|${draft.platformMessageId}`)) return;
    this.options.onMessage(parsed.data);
  }
}

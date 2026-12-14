import type { Capabilities, MessageDraft, PlatformId, SessionConfig } from '@selaras/shared';

export interface AdapterSink {
  /** Panggil setelah koneksi benar-benar siap menerima pesan. */
  connected(title?: string): void;
  message(draft: MessageDraft): void;
  /** Koneksi putus. SessionManager yang memutuskan retry. */
  failed(error: unknown): void;
}

export interface Connection {
  stop(): void;
}

export interface PlatformAdapter {
  id: PlatformId;
  capabilities: Capabilities;
  /** Harus segera mengembalikan Connection; proses connect berjalan async. */
  open(session: SessionConfig, sink: AdapterSink): Connection;
}

/** Tidak ada gunanya retry (kredensial salah, kuota habis, chat sudah selesai). */
export class FatalAdapterError extends Error {}

export class RetryableError extends Error {
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
  }
}

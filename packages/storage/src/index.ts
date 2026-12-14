import { DatabaseSync } from 'node:sqlite';
import type { UnifiedMessage } from '@selaras/shared';

/** Riwayat chat opsional (default mati). Retensi ditegakkan lewat prune(). */
export class HistoryStore {
  private db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS messages (
        key TEXT PRIMARY KEY, received_at TEXT NOT NULL, session_id TEXT NOT NULL, json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_messages_time ON messages(received_at);
    `);
  }

  write(messages: UnifiedMessage[]): void {
    const insert = this.db.prepare('INSERT OR IGNORE INTO messages VALUES (?, ?, ?, ?)');
    this.db.exec('BEGIN');
    try {
      for (const m of messages) {
        insert.run(`${m.platform}|${m.channelId}|${m.platformMessageId}`, m.receivedAt, m.sessionId, JSON.stringify(m));
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  recent(limit = 500): UnifiedMessage[] {
    const rows = this.db.prepare('SELECT json FROM messages ORDER BY received_at DESC LIMIT ?').all(limit);
    return rows.reverse().map((row) => JSON.parse(String(row.json)) as UnifiedMessage);
  }

  prune(retentionDays: number, now = Date.now()): void {
    const cutoff = new Date(now - retentionDays * 86_400_000).toISOString();
    this.db.prepare('DELETE FROM messages WHERE received_at < ?').run(cutoff);
  }

  clear(): void {
    this.db.exec('DELETE FROM messages');
  }

  close(): void {
    this.db.close();
  }
}

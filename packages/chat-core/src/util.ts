export interface BackoffOptions {
  baseMs: number;
  maxMs: number;
}

/** Exponential backoff dengan "equal jitter". */
export function backoffDelay(attempt: number, { baseMs, maxMs }: BackoffOptions, random = Math.random): number {
  const exp = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.round(exp / 2 + random() * (exp / 2));
}

/** Deduplikasi dengan memori terbatas (LRU berbasis urutan sisip). */
export class Deduplicator {
  private seen = new Set<string>();
  constructor(private readonly capacity = 5000) {}

  isDuplicate(key: string): boolean {
    if (this.seen.delete(key)) {
      this.seen.add(key);
      return true;
    }
    this.seen.add(key);
    if (this.seen.size > this.capacity) this.seen.delete(this.seen.values().next().value!);
    return false;
  }
}

/** Mengumpulkan item lalu mengirim per interval, agar IPC & render tidak kebanjiran. */
export class Batcher<T> {
  private items: T[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  dropped = 0;

  constructor(
    private readonly flushFn: (items: T[]) => void,
    private readonly intervalMs = 80,
    private readonly maxPending = 2000,
  ) {}

  push(item: T): void {
    this.items.push(item);
    if (this.items.length > this.maxPending) {
      this.items.shift();
      this.dropped++;
    }
    this.timer ??= setTimeout(() => this.flush(), this.intervalMs);
  }

  flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.items.length === 0) return;
    const out = this.items;
    this.items = [];
    this.flushFn(out);
  }
}

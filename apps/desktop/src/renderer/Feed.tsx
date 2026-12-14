import { memo, useMemo, useRef, useState } from 'react';
import { Virtuoso, type VirtuosoHandle } from 'react-virtuoso';
import type { UnifiedMessage } from '@selaras/shared';
import { applyFilters, isPriority, useStore, userKey } from './store';
import { Button, PlatformTag } from './ui';

const time = (iso: string) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

interface RowProps {
  m: UnifiedMessage;
  channel?: string;
  compact: boolean;
  timestamps: boolean;
  pinned: boolean;
}

// Isi chat selalu dirender sebagai teks React (tanpa innerHTML).
export const Row = memo(function Row({ m, channel, compact, timestamps, pinned }: RowProps) {
  const { togglePin, setFilters } = useStore.getState();
  const hide = () => {
    setFilters({ hiddenIds: [...useStore.getState().filters.hiddenIds, m.id].slice(-500) });
    window.selaras.send({ type: 'overlay.hide', id: m.id });
  };
  const hideUser = () => {
    setFilters({ hiddenUsers: [...useStore.getState().filters.hiddenUsers, { key: userKey(m), name: m.author.displayName }] });
    window.selaras.send({ type: 'overlay.hide', user: userKey(m) });
  };
  return (
    <div className={`group relative flex gap-2 border-l-2 px-3 ${compact ? 'py-0.5' : 'py-1.5'} ${isPriority(m) ? 'border-amber-400 bg-amber-400/10' : 'border-transparent hover:bg-raised/60'}`}>
      {!compact &&
        (m.author.avatarUrl ? (
          <img src={m.author.avatarUrl} alt="" loading="lazy" className="mt-0.5 size-7 rounded-full" />
        ) : (
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-raised font-bold uppercase text-muted">{[...m.author.displayName][0]}</span>
        ))}
      <div className="min-w-0 flex-1 break-words leading-snug">
        {timestamps && <time className="mr-1.5 text-[0.8em] text-muted">{time(m.timestamp)}</time>}
        <PlatformTag platform={m.platform} />
        {channel && <span className="ml-1.5 text-[0.8em] text-muted">{channel}</span>}
        {m.author.badges.map((b) => (
          <span key={b} className="ml-1 rounded border border-line px-1 text-[0.7em] text-muted">{b}</span>
        ))}
        <b className="ml-1.5">{m.author.displayName}</b>
        {m.amount && <span className="ml-1.5 rounded bg-amber-400 px-1.5 font-bold text-black">{m.amount.display}</span>}
        {m.kind !== 'text' && <span className="ml-1.5 text-[0.75em] font-semibold text-amber-500 uppercase">{m.kind}</span>}
        <span className="ml-2">
          {m.content.parts.map((p, i) =>
            p.type === 'emote' && p.imageUrl ? (
              <img key={i} src={p.imageUrl} alt={p.text} title={p.text} className="inline-block h-[1.6em] align-middle" />
            ) : (
              <span key={i}>{p.text}</span>
            ),
          )}
        </span>
      </div>
      <div className="row-actions absolute top-0.5 right-2 gap-1 text-[11px]">
        <Button onClick={() => togglePin(m)}>{pinned ? 'Lepas' : 'Tandai'}</Button>
        <Button onClick={hide}>Sembunyikan</Button>
        <Button onClick={hideUser}>Bisukan user</Button>
      </div>
    </div>
  );
});

export function Feed() {
  const messages = useStore((s) => s.messages);
  const filters = useStore((s) => s.filters);
  const pinned = useStore((s) => s.pinned);
  const app = useStore((s) => s.app);
  const ref = useRef<VirtuosoHandle>(null);
  // Saat digulir ke atas, tampilan dibekukan agar posisi baca tidak bergeser.
  const [frozen, setFrozen] = useState<{ list: UnifiedMessage[]; total: number; manual: boolean } | null>(null);
  const total = useStore((s) => s.total);

  const visible = useMemo(() => applyFilters(frozen?.list ?? messages, filters), [frozen, messages, filters]);
  const titles = useMemo(() => new Map(app?.statuses.map((s) => [s.sessionId, s.title])), [app?.statuses]);
  const pinnedIds = useMemo(() => new Set(pinned.map((p) => p.id)), [pinned]);
  const settings = app!.settings;

  const resume = () => {
    setFrozen(null);
    requestAnimationFrame(() => ref.current?.scrollToIndex({ index: 'LAST' }));
  };

  return (
    <div className="relative h-full" style={{ fontSize: settings.fontSize }}>
      {visible.length === 0 ? (
        <div className="grid h-full place-items-center p-6 text-center text-muted">
          {messages.length ? 'Tidak ada pesan yang cocok dengan filter.' : 'Belum ada pesan. Tambahkan sesi di panel kiri (coba platform Demo).'}
        </div>
      ) : (
        <Virtuoso
          ref={ref}
          data={visible}
          computeItemKey={(_, m) => m.id}
          initialTopMostItemIndex={visible.length - 1}
          followOutput={frozen ? false : 'auto'}
          atBottomThreshold={40}
          onWheel={(e) => e.deltaY < 0 && !frozen && setFrozen({ list: messages, total, manual: false })}
          // Jeda manual hanya dilepas lewat tombol; jeda karena gulir dilepas saat kembali ke bawah.
          atBottomStateChange={(bottom) => bottom && setFrozen((f) => (f?.manual ? f : null))}
          itemContent={(_, m) => (
            <Row m={m} channel={titles.get(m.sessionId)} compact={settings.compact} timestamps={settings.showTimestamps} pinned={pinnedIds.has(m.id)} />
          )}
        />
      )}
      <div className="absolute right-4 bottom-3">
        {frozen ? (
          <Button active onClick={resume}>▼ Lanjutkan ({total - frozen.total} pesan baru)</Button>
        ) : (
          visible.length > 0 && <Button onClick={() => setFrozen({ list: messages, total, manual: true })}>⏸ Jeda</Button>
        )}
      </div>
    </div>
  );
}

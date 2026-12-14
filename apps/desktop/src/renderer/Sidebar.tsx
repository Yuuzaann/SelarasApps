import { useState, type FormEvent } from 'react';
import { PLATFORMS, type ConnectionState, type PlatformId, type Settings } from '@selaras/shared';
import { Overlay } from './Overlay';
import { useStore } from './store';
import { Button, PLATFORM_META, PlatformTag } from './ui';

export const STATE_COLOR: Record<ConnectionState, string> = {
  idle: '#8d94a8', stopped: '#8d94a8', connecting: '#f5b942', reconnecting: '#f5b942', connected: '#34d399', error: '#f87171',
};

const send = window.selaras.send;
const update = (patch: Partial<Settings>) => send({ type: 'settings.update', patch });

function Sessions() {
  const app = useStore((s) => s.app)!;
  const [platform, setPlatform] = useState<PlatformId>('twitch');
  const [target, setTarget] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!target.trim()) return;
    send({ type: 'session.add', platform, target: target.trim() });
    setTarget('');
  };
  return (
    <>
      <form onSubmit={submit} className="grid gap-1.5">
        <select aria-label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value as PlatformId)}>
          {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_META[p].name}</option>)}
        </select>
        <input aria-label="Target" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={PLATFORM_META[platform].hint} />
        <Button type="submit" active>Tambah sesi</Button>
      </form>
      {app.settings.sessions.map((s) => {
        const status = app.statuses.find((x) => x.sessionId === s.id);
        const state = status?.state ?? 'idle';
        const off = state === 'stopped' || state === 'error';
        return (
          <div key={s.id} className="rounded-lg border border-line bg-raised/50 p-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ background: STATE_COLOR[state] }} />
              <PlatformTag platform={s.platform} />
              <b className="truncate" title={s.target}>{status?.title ?? s.target}</b>
            </div>
            <div className="mt-1 break-words text-muted">{state}{status?.detail && ` — ${status.detail}`}</div>
            <div className="mt-1.5 flex gap-1">
              <Button onClick={() => send({ type: off ? 'session.start' : 'session.stop', id: s.id })}>{off ? 'Sambungkan' : 'Putuskan'}</Button>
              <Button onClick={() => send({ type: 'session.remove', id: s.id })}>Hapus</Button>
            </div>
          </div>
        );
      })}
    </>
  );
}

function Filters() {
  const app = useStore((s) => s.app)!;
  const f = useStore((s) => s.filters);
  const set = useStore((s) => s.setFilters);
  return (
    <>
      <div className="flex flex-wrap gap-1">
        {PLATFORMS.map((p) => {
          const shown = !f.hiddenPlatforms.includes(p);
          return (
            <Button key={p} active={shown} aria-pressed={shown}
              onClick={() => set({ hiddenPlatforms: shown ? [...f.hiddenPlatforms, p] : f.hiddenPlatforms.filter((x) => x !== p) })}>
              {PLATFORM_META[p].name}
            </Button>
          );
        })}
      </div>
      <select aria-label="Sesi" value={f.sessionId} onChange={(e) => set({ sessionId: e.target.value })}>
        <option value="">Semua sesi</option>
        {app.settings.sessions.map((s) => <option key={s.id} value={s.id}>{PLATFORM_META[s.platform].name}: {s.target}</option>)}
      </select>
      <input aria-label="Cari username" placeholder="Cari username" value={f.user} onChange={(e) => set({ user: e.target.value })} />
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={f.paidOnly} onChange={(e) => set({ paidOnly: e.target.checked })} /> Hanya donasi / member / gift
      </label>
      {(f.hiddenUsers.length > 0 || f.hiddenIds.length > 0) && (
        <>
          {f.hiddenUsers.map((u) => (
            <Button key={u.key} onClick={() => { set({ hiddenUsers: f.hiddenUsers.filter((x) => x.key !== u.key) }); send({ type: 'overlay.unhide', user: u.key }); }}>Bunyikan lagi: {u.name}</Button>
          ))}
          <Button onClick={() => { set({ hiddenUsers: [], hiddenIds: [] }); send({ type: 'overlay.unhide' }); }}>Reset yang disembunyikan</Button>
        </>
      )}
    </>
  );
}

function Accounts() {
  const app = useStore((s) => s.app)!;
  const [clientId, setClientId] = useState(app.settings.twitchClientId);
  const [key, setKey] = useState('');
  return (
    <>
      {!app.secureStorage && <p className="rounded-md border border-amber-500 p-2">Secure storage OS tidak tersedia: token dan API key hanya disimpan selama aplikasi berjalan.</p>}
      <h3 className="font-bold">Twitch</h3>
      <input aria-label="Twitch Client ID" placeholder="Client ID aplikasi Twitch Anda" value={clientId} onChange={(e) => setClientId(e.target.value)}
        onBlur={() => clientId.trim() !== app.settings.twitchClientId && update({ twitchClientId: clientId.trim() })} />
      {app.twitch.loggedIn ? (
        <>
          <p>Login sebagai <b>{app.twitch.login}</b></p>
          <Button onClick={() => send({ type: 'twitch.logout' })}>Logout & hapus token</Button>
        </>
      ) : (
        <Button active disabled={!app.settings.twitchClientId || !!app.twitch.pending} onClick={() => send({ type: 'twitch.login' })}>Login Twitch</Button>
      )}
      {app.twitch.pending && (
        <p>Masukkan kode <b className="text-base tracking-widest">{app.twitch.pending.userCode}</b> di <span className="break-all select-all">{app.twitch.pending.verificationUri}</span></p>
      )}
      {app.twitch.error && <p className="text-red-400">{app.twitch.error}</p>}
      <h3 className="mt-3 font-bold">YouTube</h3>
      <input aria-label="YouTube API key" type="password" placeholder={app.youtube.hasKey ? 'API key tersimpan' : 'API key YouTube Data v3'} value={key} onChange={(e) => setKey(e.target.value)} />
      <div className="flex gap-1">
        <Button active disabled={!key.trim()} onClick={() => { send({ type: 'youtube.setKey', apiKey: key.trim() }); setKey(''); }}>Simpan</Button>
        <Button disabled={!app.youtube.hasKey} onClick={() => send({ type: 'youtube.setKey', apiKey: '' })}>Hapus</Button>
      </div>
      <p className="text-muted">Polling YouTube memakai kuota harian API Anda. Jeda lebih besar = lebih hemat.</p>
    </>
  );
}

function Preferences() {
  const s = useStore((x) => x.app)!.settings;
  const check = (label: string, key: 'compact' | 'showTimestamps' | 'alwaysOnTop' | 'historyEnabled') => (
    <label className="flex items-center gap-2"><input type="checkbox" checked={s[key]} onChange={(e) => update({ [key]: e.target.checked })} />{label}</label>
  );
  const number = (label: string, key: 'fontSize' | 'youtubeMinPollSeconds' | 'historyRetentionDays', min: number, max: number) => (
    <label className="flex items-center justify-between gap-2">{label}
      <input key={s[key]} type="number" className="w-20" min={min} max={max} defaultValue={s[key]}
        onBlur={(e) => update({ [key]: Math.min(max, Math.max(min, Math.round(Number(e.target.value)) || s[key])) })} />
    </label>
  );
  return (
    <>
      <Button onClick={() => update({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>Tema: {s.theme === 'dark' ? 'Gelap' : 'Terang'}</Button>
      {check('Mode ringkas', 'compact')}
      {check('Tampilkan waktu', 'showTimestamps')}
      {check('Selalu di atas', 'alwaysOnTop')}
      {number('Ukuran font', 'fontSize', 11, 22)}
      {number('Jeda polling YouTube (dtk)', 'youtubeMinPollSeconds', 3, 60)}
      <h3 className="mt-3 font-bold">Riwayat chat</h3>
      {check('Simpan riwayat di komputer ini', 'historyEnabled')}
      {number('Retensi (hari)', 'historyRetentionDays', 1, 30)}
      <p className="text-muted">Riwayat berisi data orang lain dan tidak dienkripsi. Mematikannya akan menghapus riwayat.</p>
      <Button onClick={() => send({ type: 'history.clear' })}>Hapus riwayat & bersihkan feed</Button>
    </>
  );
}

const TABS = { Sesi: Sessions, Filter: Filters, Overlay, Akun: Accounts, Atur: Preferences };

export function Sidebar() {
  const [tab, setTab] = useState<keyof typeof TABS>('Sesi');
  const Panel = TABS[tab];
  return (
    <aside className="flex w-80 shrink-0 flex-col border-r border-line bg-panel max-md:absolute max-md:inset-y-0 max-md:z-10">
      <nav className="flex gap-1 border-b border-line p-2">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} active={t === tab} onClick={() => setTab(t)}>{t}</Button>)}
      </nav>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3"><Panel /></div>
    </aside>
  );
}

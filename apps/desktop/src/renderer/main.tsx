import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Feed, Row } from './Feed';
import { Sidebar } from './Sidebar';
import { useStore } from './store';
import { Button } from './ui';
import './styles.css';

const isPopout = new URLSearchParams(location.search).has('popout');

function App() {
  const app = useStore((s) => s.app);
  const text = useStore((s) => s.filters.text);
  const pinned = useStore((s) => s.pinned);
  const total = useStore((s) => s.total);
  const [sidebar, setSidebar] = useState(window.innerWidth >= 768);
  const [info, setInfo] = useState(false);

  useEffect(() => {
    const off = window.selaras.subscribe((e) => useStore.getState().receive(e));
    window.selaras.send({ type: 'hello' });
    return off;
  }, []);
  useEffect(() => {
    if (app) document.documentElement.dataset.theme = app.settings.theme;
  }, [app?.settings.theme]);

  if (!app) return <p className="p-4 text-muted">Memuat…</p>;
  const connected = app.statuses.filter((s) => s.state === 'connected').length;
  const problems = app.statuses.filter((s) => s.state === 'error' || s.state === 'reconnecting').length;

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-panel px-3 py-2">
        {!isPopout && <Button aria-label="Tampilkan sidebar" onClick={() => setSidebar(!sidebar)}>☰</Button>}
        <b className="max-lg:hidden">Selaras</b>
        <span className="text-muted">
          <span style={{ color: connected ? '#34d399' : undefined }}>●</span> {connected}/{app.settings.sessions.length} sesi
          {problems > 0 && <span className="ml-2 text-amber-500">{problems} bermasalah</span>}
        </span>
        <input className="ml-auto w-56 max-sm:w-32" type="search" aria-label="Cari isi pesan" placeholder="Cari isi pesan" value={text}
          onChange={(e) => useStore.getState().setFilters({ text: e.target.value })} />
        {!isPopout && (
          <>
            <Button active={info} onClick={() => setInfo(!info)}>Ditandai ({pinned.length})</Button>
            <Button onClick={() => window.selaras.send({ type: 'window.popout' })}>Jendela chat ↗</Button>
          </>
        )}
      </header>
      <div className="relative flex min-h-0 flex-1">
        {!isPopout && sidebar && <Sidebar />}
        <main className="min-w-0 flex-1"><Feed /></main>
        {info && (
          <aside className="w-72 shrink-0 overflow-y-auto border-l border-line bg-panel py-2 max-lg:absolute max-lg:inset-y-0 max-lg:right-0">
            <p className="px-3 pb-2 text-muted">{total} pesan diterima sejak dibuka</p>
            {pinned.length === 0 && <p className="px-3">Arahkan kursor ke pesan lalu pilih “Tandai”.</p>}
            {pinned.map((m) => <Row key={m.id} m={m} compact timestamps pinned />)}
          </aside>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

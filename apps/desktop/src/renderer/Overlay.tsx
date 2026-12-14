import { useState } from 'react';
import { useStore } from './store';
import { Button } from './ui';

const DEFAULTS = { size: 20, max: 15, fade: 30, bg: 55, tag: true, badges: true, avatar: false };
type Style = typeof DEFAULTS;

function loadStyle(): Style {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('overlayStyle') ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

export function Overlay() {
  const app = useStore((s) => s.app)!;
  const [style, setStyle] = useState(loadStyle);
  const [copied, setCopied] = useState('');
  const send = window.selaras.send;

  const change = (patch: Partial<Style>) => {
    const next = { ...style, ...patch };
    setStyle(next);
    try {
      localStorage.setItem('overlayStyle', JSON.stringify(next));
    } catch {
      // penyimpanan preferensi bersifat opsional
    }
  };

  const params = new URLSearchParams();
  for (const key of ['size', 'max', 'fade', 'bg'] as const) if (style[key] !== DEFAULTS[key]) params.set(key, String(style[key]));
  if (!style.tag) params.set('tag', '0');
  if (!style.badges) params.set('badges', '0');
  if (style.avatar) params.set('avatar', '1');
  const link = app.overlay.url ? `${app.overlay.url}${params.size ? `&${params}` : ''}` : '';

  const number = (label: string, key: 'size' | 'max' | 'fade' | 'bg', min: number, max: number) => (
    <label className="flex items-center justify-between gap-2">{label}
      <input type="number" className="w-20" min={min} max={max} value={style[key]}
        onChange={(e) => change({ [key]: Math.min(max, Math.max(0, Math.round(Number(e.target.value)) || 0)) })} />
    </label>
  );
  const check = (label: string, key: 'tag' | 'badges' | 'avatar') => (
    <label className="flex items-center gap-2"><input type="checkbox" checked={style[key]} onChange={(e) => change({ [key]: e.target.checked })} />{label}</label>
  );

  return (
    <>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={app.settings.overlayEnabled} onChange={(e) => send({ type: 'settings.update', patch: { overlayEnabled: e.target.checked } })} />
        Aktifkan overlay OBS
      </label>
      {app.overlay.error && <p className="text-red-400">{app.overlay.error}</p>}
      <label className="flex items-center justify-between gap-2">Port
        <input key={app.settings.overlayPort} type="number" className="w-24" defaultValue={app.settings.overlayPort}
          onBlur={(e) => {
            const port = Number(e.target.value);
            if (Number.isInteger(port) && port >= 1024 && port <= 65535 && port !== app.settings.overlayPort)
              send({ type: 'settings.update', patch: { overlayPort: port } });
          }} />
      </label>
      {link && (
        <>
          <input readOnly aria-label="Link overlay" value={link} onFocus={(e) => e.target.select()} />
          <div className="flex gap-1">
            <Button active onClick={() => { send({ type: 'overlay.copy', url: link }); setCopied(link); }}>{copied === link ? 'Tersalin ✓' : 'Salin link'}</Button>
            <Button onClick={() => send({ type: 'overlay.test' })}>Kirim pesan uji</Button>
          </div>
          <p className="text-muted">{app.overlay.clients} overlay tersambung. Di OBS: Sources → + → Browser, tempel link, lalu atur lebar × tinggi (mis. 450 × 800).</p>
          <h3 className="mt-2 font-bold">Tampilan</h3>
          {number('Ukuran font', 'size', 10, 72)}
          {number('Maks. pesan', 'max', 1, 100)}
          {number('Hilang setelah (dtk, 0 = tetap)', 'fade', 0, 3600)}
          {number('Gelap latar pesan (%)', 'bg', 0, 100)}
          {check('Label platform', 'tag')}
          {check('Badge', 'badges')}
          {check('Avatar', 'avatar')}
          <p className="text-muted">Mengubah tampilan mengubah link: salin dan tempel ulang di OBS. Aplikasi ini harus tetap berjalan selama live.</p>
        </>
      )}
    </>
  );
}

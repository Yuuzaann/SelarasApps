/** Halaman overlay: HTML statis tanpa framework. Isi chat hanya dipasang lewat textContent. */
export const OVERLAY_HTML = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Selaras Overlay</title>
<link rel="stylesheet" href="/overlay.css"></head>
<body><div id="chat"></div><script src="/overlay.js"></script></body></html>`;

export const OVERLAY_CSS = `
html,body{margin:0;height:100%;overflow:hidden;background:transparent}
body{font-family:'Segoe UI',system-ui,sans-serif;color:#fff;font-weight:600;font-size:20px}
#chat{position:absolute;left:0;right:0;bottom:0;padding:8px;display:flex;flex-direction:column;align-items:flex-start;gap:.3em}
.msg{flex:none;max-width:100%;box-sizing:border-box;padding:.25em .55em;border-radius:.45em;background:rgba(10,12,18,var(--bg,.55));
  text-shadow:0 1px 2px #000,0 0 3px #000;overflow-wrap:anywhere;line-height:1.35;animation:in .2s ease-out;transition:opacity .6s}
.msg.paid{border-left:.25em solid #fbbf24;background:rgba(90,62,0,.8)}
.msg.out{opacity:0}
.tag{font-size:.6em;font-weight:800;text-transform:uppercase;padding:.1em .4em;border-radius:.3em;margin-right:.45em;vertical-align:middle;text-shadow:none}
.twitch{background:#9146ff}.youtube{background:#ff3b3b}.demo{background:#0f9e8e}
.badge{font-size:.6em;border:1px solid rgba(255,255,255,.5);border-radius:.3em;padding:0 .3em;margin-right:.35em;vertical-align:middle}
.name{color:#c4bcff;margin-right:.45em}
.amount{background:#fbbf24;color:#000;border-radius:.3em;padding:0 .3em;margin-right:.45em;text-shadow:none}
.avatar{width:1.3em;height:1.3em;border-radius:50%;vertical-align:middle;margin-right:.35em}
.emote{height:1.5em;vertical-align:middle}
@keyframes in{from{opacity:0;transform:translateY(.6em)}}
`;

export const OVERLAY_JS = `'use strict';
const q = new URLSearchParams(location.search);
const num = (name, def, min, max) => { const v = Number(q.get(name) ?? def); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const max = num('max', 15, 1, 100), fade = num('fade', 30, 0, 3600);
const showTag = q.get('tag') !== '0', showBadges = q.get('badges') !== '0', showAvatar = q.get('avatar') === '1';
const only = q.get('platforms') ? q.get('platforms').split(',') : null;
const chat = document.getElementById('chat');
document.body.style.fontSize = num('size', 20, 10, 72) + 'px';
document.documentElement.style.setProperty('--bg', String(num('bg', 55, 0, 100) / 100));

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function image(src, className, alt) {
  const node = el('img', className);
  node.src = src; node.alt = alt;
  return node;
}
function add(m) {
  if (only && !only.includes(m.platform)) return;
  const row = el('div', 'msg' + (m.kind !== 'text' && m.kind !== 'system' ? ' paid' : ''));
  row.dataset.id = m.id;
  row.dataset.user = m.userKey;
  if (showAvatar && m.avatarUrl) row.append(image(m.avatarUrl, 'avatar', ''));
  if (showTag) row.append(el('span', 'tag ' + m.platform, m.platform));
  if (showBadges) for (const b of m.badges) row.append(el('span', 'badge', b));
  row.append(el('span', 'name', m.name));
  if (m.amount) row.append(el('span', 'amount', m.amount));
  for (const p of m.parts) row.append(p.type === 'emote' && p.imageUrl ? image(p.imageUrl, 'emote', p.text) : el('span', '', p.text));
  chat.append(row);
  while (chat.children.length > max) chat.firstElementChild.remove();
  if (fade) setTimeout(() => { row.classList.add('out'); setTimeout(() => row.remove(), 700); }, fade * 1000);
}
const source = new EventSource('/events?key=' + encodeURIComponent(q.get('key') ?? ''));
source.addEventListener('messages', (e) => JSON.parse(e.data).forEach(add));
source.addEventListener('remove', (e) => {
  const { id, user } = JSON.parse(e.data);
  for (const row of [...chat.children]) if (row.dataset.id === id || row.dataset.user === user) row.remove();
});
source.addEventListener('clear', () => chat.replaceChildren());
`;

# Discussion Memory — Universal Live Chat Aggregator

> **Nama proyek sejak 2026-12-14: Selaras** (sebelumnya ULCA). Catatan di bawah masih memakai nama lama.

> **Terakhir diperbarui:** 2026-12-14
> **Status proyek:** User menyetujui semua phase. Versi 0.1.0 sudah diimplementasikan. **Twitch & YouTube belum diuji dengan akun asli.** Lihat bagian 6.
> **Bahasa diskusi:** Indonesia (istilah teknis tetap bahasa Inggris).

**Legenda label (dipakai di seluruh dokumen):**
- `[REQ]` = diminta langsung oleh user (dari master prompt).
- `[FAKTA]` = ditemukan dari sumber saat riset (lihat daftar sumber di bagian 5).
- `[UMUM]` = pengetahuan umum AI, **belum diverifikasi** dengan sumber pada sesi ini. Wajib dicek sebelum dijadikan dasar keputusan.
- `[REKOMENDASI]` = usulan AI, **belum disetujui user**.
- `[ASUMSI]` = asumsi yang belum dikonfirmasi.
- Persetujuan: user menulis "lanjutkan, setujui semua phase" (2026-12-13, diulang 2026-12-14). Point 01–06 dibiarkan sebagai catatan sejarah; bila berbeda, **bagian 4, 6, dan Point 07 yang berlaku**.

---

## 1. Project Overview

- **Nama proyek (sementara):** Universal Live Chat Aggregator `[REQ]`
- **Tujuan:** aplikasi desktop mandiri (bukan website yang dibungkus) yang menggabungkan live chat dari banyak platform live streaming ke satu timeline real-time. `[REQ]`
- **Konsep inti:**
  - Unified Chat Feed (satu timeline gabungan).
  - Multiple Live Sessions (beberapa siaran sekaligus).
  - Platform Adapter yang modular (platform baru tidak boleh mengubah engine inti).
  - Mendukung 1 monitor maupun multi-monitor; UI modern, minimalis, dark-mode first. `[REQ]`
- **Platform target (bukan batasan):** YouTube Live, TikTok LIVE, Twitch, Facebook Live, Instagram Live, Kick, Trovo, dan platform lain. **Discord TIDAK termasuk.** `[REQ]`
- **Target pengguna:** `[ASUMSI — BELUM DIKONFIRMASI]` Belum jelas apakah (a) streamer yang memantau siaran **miliknya sendiri** di banyak platform (multistreaming), atau (b) pemantau/viewer yang memantau siaran **orang lain**. Ini mempengaruhi kelayakan Facebook & Instagram secara drastis (lihat Point 02 dan bagian 8).

---

## 2. Requirements

### 2.1 Functional `[REQ]`
- Unified feed: username, avatar, platform, isi pesan, timestamp, tipe pesan, badge, emote/emoji, metadata platform.
- Multiple sessions: tambah/hapus sesi, kelola koneksi, pantau status, filter per sesi, gabung ke satu timeline, hindari duplikasi.
- Platform management: tambah platform, hubungkan akun, kelola auth, hapus koneksi, lihat status, preferensi per platform.
- Filtering: per platform, per sesi, cari username, cari isi pesan, sembunyikan pesan, tandai penting, prioritas pesan.
- Interaksi khusus (jika didukung platform & izin): gift, donation/Super Chat, membership, subscriber event, emote khusus, moderator badge, highlight. Tidak boleh diasumsikan tersedia di semua platform.
- Connection management: auto reconnect, monitoring, error handling, timeout, rate-limit handling, status indicator, retry, graceful disconnect. Satu koneksi bermasalah tidak boleh mematikan aplikasi.
- Display: single monitor (responsif, sidebar collapsible, compact mode) dan multi-monitor (multi-window, posisi/ukuran jendela); minimize/maximize/resize/fullscreen; always-on-top & multi-window opsional.

### 2.2 Non-functional `[REQ]`
- Ringan (RAM/CPU), virtualized list, batasi buffer pesan, hindari memory leak & unnecessary re-render.
- Aman: secure OAuth, token terenkripsi (tidak plaintext), input validation, secure IPC (Electron) / secure WebView (Tauri), tanpa hardcoded credential, least privilege.
- Modular, Separation of Concerns: Desktop / Presentation / Application / Integration / Data layer.
- Dokumentasi konsisten via `POINT.md`.

### 2.3 Platform integration rules `[REQ]`
- Prioritaskan API resmi & metode yang diizinkan; evaluasi auth, rate limit, ToS.
- Jangan janjikan integrasi sebelum kelayakan diverifikasi.
- **Scraping / reverse engineering tidak boleh menjadi fondasi utama aplikasi.**
- Klasifikasi: Supported (sudah berhasil **diuji**) / Limited / Experimental / Unsupported.

### 2.4 UI/UX `[REQ]`
- Layout: Sidebar (Dashboard, Connected Platforms, Active Sessions, Chat Filters, Settings), Header (nama app, status koneksi, jumlah sesi aktif, search, pengaturan tampilan), Main Chat Area, Optional Info Panel (bisa disembunyikan).
- Kustomisasi: dark/light, compact, font size, message density, chat width, panel visibility, warna platform, custom layout.

### 2.5 Aturan kerja AI `[REQ]`
- Analisis dulu, jangan langsung membuat seluruh aplikasi; jelaskan arsitektur sebelum fitur kompleks.
- Jangan mengarang hasil pengujian; jangan klaim fitur selesai sebelum diuji; jangan klaim file dibuat jika belum.
- Kritis terhadap keputusan desain; sampaikan alternatif.
- **Tunggu persetujuan user sebelum implementasi.**

---

## 3. Discussion History

### Point 01 — Analisis konsep & temuan kritis atas master prompt
- **Pembahasan:** Evaluasi menyeluruh konsep dan spesifikasi.
- **Informasi penting / temuan:**
  1. `Supported` menurut definisi user berarti "sudah berhasil diuji". Karena belum ada pengujian apa pun, **tidak ada platform yang boleh diberi label Supported sekarang**. Dokumen ini memakai label *Predicted* (prediksi) sampai ada bukti uji.
  2. Platform berbeda secara fundamental dalam hal *siapa yang boleh membaca chat siapa*. Facebook & Instagram (jalur resmi) hanya untuk siaran milik akun yang terhubung — bukan untuk memantau siaran orang lain.
  3. Beberapa jalur resmi memakai **webhook** (butuh endpoint HTTPS publik). Aplikasi desktop lokal tidak punya endpoint publik → bertentangan dengan arsitektur "desktop mandiri" kecuali ada relay/tunnel.
  4. Delapan platform sekaligus adalah scope berisiko; MVP harus dipersempit ke 2 platform dengan jalur resmi paling jelas.
  5. Menyimpan chat orang lain (chat history) = menyimpan data pribadi pihak ketiga; retensi default sebaiknya mati/pendek.
  6. Jika aplikasi didistribusikan, kuota API pihak ketiga (mis. YouTube) bisa terikat ke satu project developer dan dipakai bersama semua pengguna `[UMUM — verifikasi]`.
- **Analisis:** Arsitektur harus memperlakukan setiap platform sebagai *capability-based adapter* (adapter mendeklarasikan apa yang bisa dilakukannya), bukan mengasumsikan kesetaraan.
- **Kesimpulan:** Scope MVP dipersempit; klasifikasi platform bersifat prediktif; pertanyaan target pengguna menjadi keputusan terbuka #1.

### Point 02 — Feasibility study platform (riset web, 2026-12-13)
- **Pembahasan:** Cek dokumentasi resmi/pustaka untuk tiap platform. Detail tabel ada di bagian 5.
- **Informasi penting:**
  - **Twitch** `[FAKTA]`: EventSub `channel.chat.message` mendukung transport WebSocket; membaca chat butuh scope `user:read:chat` dari user yang login. IRC sedang digantikan oleh EventSub (ada panduan migrasi resmi).
  - **YouTube** `[FAKTA]`: `liveChatMessages.streamList` = server-streaming low latency (lebih efisien daripada polling), biaya kuota 5 unit per panggilan, mendukung resume lewat `nextPageToken`, ada error `RESOURCE_EXHAUSTED` jika terlalu sering.
  - **Trovo** `[FAKTA]`: ada chat service WebSocket resmi (`wss://open-chat.trovo.live/chat`); token chat hanya berlaku ±20 detik sehingga **harus diambil ulang setiap connect/reconnect**.
  - **Kick** `[FAKTA]`: API resmi `api.kick.com/public/v1` + webhook (event chat, follow, sub, gift, ban, dll) yang **mengirim ke URL HTTPS publik**. Feed realtime WebSocket yang dipakai website Kick **tidak resmi**, bisa berubah tanpa pemberitahuan, dan berada di area abu-abu ToS (menurut dokumentasi pustaka pihak ketiga).
  - **TikTok** `[FAKTA]`: tidak ditemukan API publik resmi untuk membaca live chat siaran orang lain. Pustaka yang ada (TikTokLive, tiktok-live-connector) adalah **proyek reverse engineering** dan README-nya sendiri menyebut "not production-ready / not an official API".
  - **Instagram** `[FAKTA]`: ada webhook field `live_comments`, tetapi hanya untuk live media milik akun Instagram profesional (Business/Creator) yang terhubung ke app; butuh Advanced Access + business verification untuk produksi; akun harus publik; notifikasi berhenti saat siaran berakhir; butuh endpoint webhook publik.
  - **Facebook** `[FAKTA parsial]`: Live Video API memerlukan App Review dan (untuk akses tertentu) business verification. Riset sesi ini hanya mengonfirmasi sisi *publishing*; jalur resmi untuk **membaca komentar live** belum terverifikasi → status tetap Experimental.
- **Analisis:** Hanya Twitch, YouTube, dan Trovo yang punya jalur resmi yang cocok dengan aplikasi lokal tanpa server. Kick/IG/FB cenderung memerlukan relay webhook. TikTok sepenuhnya tidak resmi.
- **Kesimpulan:** Urutan implementasi usulan: Twitch → YouTube → Trovo (opsional) → Kick/TikTok sebagai plugin eksperimental opsional (default nonaktif) → IG/FB hanya jika target pengguna = streamer pemilik siaran dan ada keputusan soal relay.

### Point 03 — Electron vs Tauri
- **Pembahasan:** Perbandingan untuk kasus spesifik proyek ini.
- **Informasi penting:**

| Kriteria | Electron | Tauri (v2) |
|---|---|---|
| Runtime UI | Chromium bawaan (konsisten di semua OS) | WebView bawaan OS (WebView2/WKWebView/WebKitGTK) → rendering bisa berbeda antar OS `[UMUM]` |
| Ukuran installer & RAM | Lebih besar & boros (membawa Chromium + Node) `[UMUM]` | Umumnya lebih kecil & hemat `[UMUM]` |
| Backend | Node.js — sama dengan ekosistem library adapter | Rust; menjalankan library Node perlu *sidecar* (bundling Node/binary tambahan) |
| Ekosistem library platform (Twitch/YouTube/Kick/TikTok) | Banyak library JS/TS siap pakai | Library JS tetap bisa di-frontend/sidecar, atau tulis ulang di Rust |
| Multi-window / multi-monitor | Matang | Didukung |
| Keamanan | Perlu disiplin: contextIsolation, sandbox, CSP, IPC typed | Model izin (capabilities) lebih ketat secara default |
| Secure credential storage | `safeStorage` (DPAPI/Keychain/libsecret) | Plugin/crate keyring |
| Kompleksitas pengembangan | Satu bahasa (TS) end-to-end | Dua bahasa (TS + Rust) |

  - Angka RAM/ukuran **tidak diukur** pada sesi ini. Jangan mengutip angka spesifik tanpa pengukuran.
- **Analisis:** Bottleneck proyek ini bukan binary size melainkan (1) throughput render pesan, (2) stabilitas koneksi, (3) ekosistem library adapter. Ketiganya lebih mudah di Electron. Penghematan RAM Tauri nyata tetapi dibayar dengan kompleksitas sidecar/Rust dan risiko inkonsistensi WebView (terutama Linux).
- **Kesimpulan `[REKOMENDASI]`:** **Electron + TypeScript** untuk MVP. Pisahkan seluruh logika integrasi ke package `chat-core` + `adapters` yang **tidak bergantung pada Electron**, sehingga migrasi ke Tauri (dengan sidecar Node) tetap mungkin jika RAM terbukti menjadi masalah. Opsional: *spike* 1–2 hari mengukur RAM idle dengan 3 sesi simulasi sebelum mengunci keputusan.

### Point 04 — Arsitektur sistem & alur data
- **Pembahasan:** Layered architecture + isolasi proses.
- **Rancangan `[REKOMENDASI]`:**
  - **Proses:** `Main process` (window manager, tray, IPC, safeStorage, lifecycle) · `Worker process` (Electron `utilityProcess`; menjalankan chat-core + semua adapter, sehingga crash adapter tidak mematikan UI) · `Renderer(s)` (React; satu per jendela).
  - **Layer:** Desktop (main) · Presentation (React/Tailwind/Zustand) · Application (SessionManager, filter, use-case) · Integration (adapters) · Data (SQLite, credential vault).
  - **Alur data:**

```
Platform (WS / gRPC / webhook / unofficial feed)
   │
   ▼
[Adapter]  auth · connect · terima event mentah · handle error/reconnect
   │  raw event
   ▼
[Normalizer]  → UnifiedMessage (validasi schema, buang data sensitif)
   │
   ▼
[Deduplicator]  key = platform + channelId + platformMessageId (bounded LRU)
   │
   ▼
[Event Bus / SessionManager]  routing per sesi, filter awal, status koneksi
   │
   ├──► [Batcher 50–100 ms] ──MessagePort/IPC──► [Renderer Store: ring buffer, cap N pesan]
   │                                                   │
   │                                                   ▼
   │                                       [Virtualized list → Unified Feed]
   └──► [Storage Writer (opsional, batched)] ──► SQLite
```

  - **Connection state machine per sesi:** `idle → connecting → connected → reconnecting → error → stopped`; exponential backoff + jitter; hormati rate limit / Retry-After; circuit breaker bila gagal berulang; satu sesi gagal tidak memengaruhi sesi lain.
  - **Kontrak adapter (konseptual, bukan kode final):** setiap adapter mendeklarasikan `id`, `capabilities` (mis. bisa baca chat, gift, superchat, badge, kirim pesan, butuh auth, butuh endpoint publik), dan menyediakan `connect(sessionConfig)`, `disconnect()`, serta emit `message` / `event` / `status`. UI membaca `capabilities` untuk menampilkan/menyembunyikan fitur — **tidak ada asumsi kesetaraan antar platform**.
  - **OAuth:** buka browser sistem + loopback redirect (127.0.0.1) dengan PKCE; **bukan** embedded webview. Token disimpan terenkripsi via `safeStorage`. `[UMUM — verifikasi tiap platform mendukung flow ini untuk public/desktop client]`
  - **Keamanan renderer:** `contextIsolation: true`, `nodeIntegration: false`, sandbox, CSP ketat, preload API minimal & typed, validasi payload IPC dengan schema. **Render isi chat sebagai teks, jangan `innerHTML`** (chat = input tak tepercaya → risiko XSS). Gambar avatar/emote hanya dari allowlist domain.
- **Kesimpulan:** Arsitektur di atas diusulkan; menunggu persetujuan.

### Point 05 — Unified Message schema (usulan perbaikan dari contoh user)
- **Pembahasan:** Contoh schema user bersifat konseptual dan diminta dievaluasi.
- **Rekomendasi `[REKOMENDASI]` (field konseptual):**
  - `schemaVersion`, `id` (internal), `platformMessageId`, `platform`, `sessionId`, `channelId`
  - `timestamp` (waktu dari platform, ISO 8601 UTC) **dan** `receivedAt` (waktu diterima lokal)
  - `author`: `{ id, displayName, avatarUrl?, badges[] }`
  - `content`: `{ text, parts[] }` dengan `parts` bertipe `text | emote | link` (agar emote dirender benar, bukan sekadar string)
  - `kind`: `text | superchat | gift | membership | subscription | raid | system | moderation`
  - `amount?`: `{ value, currency }` untuk donasi/Super Chat
  - `meta`: whitelist metadata platform (ukuran dibatasi); `raw` payload **dinonaktifkan secara default** agar tidak membengkakkan RAM
- **Aturan:** token/credential tidak boleh masuk objek pesan; validasi schema (mis. Zod) di batas setiap adapter; fallback dedup hash `(author + text + bucket waktu)` hanya untuk platform tanpa message ID `[UMUM]`.
- **Kesimpulan:** Disarankan memakai struktur `parts[]` dan memisahkan `timestamp`/`receivedAt`.

### Point 06 — Struktur folder, MVP, roadmap
- **Struktur folder `[REKOMENDASI]` (monorepo pnpm workspaces):**

```
ulca/
├─ POINT.md
├─ apps/
│  └─ desktop/
│     ├─ src/main/        # window manager, tray, IPC, safeStorage, lifecycle
│     ├─ src/preload/     # contextBridge: API typed & minimal
│     ├─ src/worker/      # entry utilityProcess: jalankan chat-core + adapters
│     └─ src/renderer/    # React app
│        ├─ app/  components/  styles/  hooks/  stores/
│        └─ features/ (feed, sessions, platforms, filters, settings)
├─ packages/
│  ├─ shared/             # tipe, schema Zod (UnifiedMessage, SessionConfig, kontrak IPC)
│  ├─ chat-core/          # EventBus, normalizer pipeline, dedup, SessionManager, backoff, rate limiter
│  ├─ adapters/
│  │  ├─ adapter-sdk/     # interface PlatformAdapter + test harness + mock adapter
│  │  ├─ twitch/  youtube/  trovo/
│  │  └─ experimental/    # kick/  tiktok/  (terisolasi, default nonaktif)
│  └─ storage/            # SQLite, migrasi, repository, credential-vault
└─ docs/                  # catatan riset platform, ADR (architecture decision records)
```

- **Fitur MVP `[REKOMENDASI]`:**
  1. Shell aplikasi (window, navigasi sidebar, dark mode, settings tersimpan lokal).
  2. Unified feed dengan virtualized list + ring buffer + auto-scroll yang bisa di-pause.
  3. Dua platform resmi: **Twitch** lalu **YouTube**.
  4. Tambah/hapus sesi, indikator status koneksi per sesi, auto-reconnect.
  5. Filter per platform/sesi + pencarian username/isi pesan.
  6. Deduplikasi, penyimpanan token terenkripsi, error isolation antar sesi.
  - **Di luar MVP:** multi-window, chat history, highlight/prioritas lanjutan, custom layout, Kick/TikTok/Trovo/IG/FB, light mode & kustomisasi mendalam.
- **Roadmap `[REKOMENDASI]` (mengikuti Phase 1–7 master prompt; tanpa estimasi waktu karena belum ada data kecepatan kerja):**
  - **Phase 1** — Research & Planning: *exit criteria* = dokumen ini disetujui user + keputusan terbuka #1–#4 terjawab.
  - **Phase 2** — Core app: shell, navigasi, settings, storage, credential vault.
  - **Phase 3** — Unified Chat Engine: schema, pipeline, dedup, filter, mock adapter + load test sintetis.
  - **Phase 4** — Integrasi: Twitch → uji nyata → YouTube → uji nyata. Status Supported baru boleh diberikan setelah uji nyata berhasil.
  - **Phase 5** — Advanced: multi-session lanjutan, multi-window, highlight, history, platform tambahan.
  - **Phase 6** — Testing & optimasi: unit/integration/perf/security, memory profiling, cross-OS.
  - **Phase 7** — Release: packaging, installer, auto-update, versioning, dokumentasi rilis.

### Point 07 — Persetujuan & implementasi (2026-12-13 s/d 14)
- **Persetujuan:** semua phase disetujui. Pertanyaan terbuka tidak dijawab, jadi AI memakai asumsi (bagian 8) yang bisa diubah user.
- **Temuan verifikasi yang mengubah rancangan:**
  - `[FAKTA]` Twitch: maksimal 3 koneksi WebSocket ber-subscription per user token, 300 subscription per koneksi → semua sesi Twitch berbagi **satu** socket (`TwitchHub`).
  - `[FAKTA]` Twitch Device Code Grant Flow: tanpa client secret; refresh token sekali pakai, kedaluwarsa setelah 30 hari tidak aktif; access token 4 jam → menggantikan loopback+PKCE.
  - `[FAKTA]` YouTube: chat publik bisa dibaca dengan API key; `liveChatMessages.list` mengembalikan `pollingIntervalMillis`. `streamList` tidak dipakai (perkiraan AI: gRPC, halaman dokumentasinya tidak berhasil dibuka), jadi memakai polling `list`.
- **Belum terverifikasi `[UMUM]`:** biaya kuota `list` (5 unit) & jatah 10.000/hari; reason error `quotaExceeded`/`liveChatEnded`; nama field notifikasi Twitch (`notice_type`, `system_message`); field `message_id`/`chatter_user_name` diambil dari pustaka pihak ketiga, bukan dokumen resmi.
- **Bug yang ditemukan saat uji & diperbaiki:** tombol aksi pesan tidak muncul bila OS melaporkan `hover: none`; tombol Jeda terlepas sendiri saat panel info dibuka.

### Point 08 — Overlay OBS (2026-12-14)
- **Permintaan user `[REQ]`:** berbasis overlay OBS; aplikasi menghasilkan link untuk dimasukkan ke OBS; overlay hanya menampilkan chat.
- **Tafsiran AI:** overlay ditambahkan ke aplikasi desktop (desktop tetap tempat mengatur sesi), bukan mengganti aplikasi dengan website/hosting.
- **Implementasi:** server HTTP + SSE di worker, hanya `127.0.0.1` (port default 4747), kunci di link, cek header Host, CSP, hanya-baca. Latar transparan. Opsi tampilan lewat parameter link. Default nonaktif. Sembunyikan/bisukan di aplikasi ikut berlaku di overlay.
- **Uji:** 28 tes lolos; uji asap membuka link di jendela Chromium (Electron) dengan platform Demo. **Belum diuji di OBS asli.**
- **Batasan:** hanya untuk OBS di komputer yang sama; aplikasi harus tetap berjalan; pesan yang dihapus moderator di platform belum ikut terhapus (prioritas berikutnya).

---

## 4. Technical Decisions

> Status: **`AGREED`** (disetujui user 2026-12-13). Kolom berikut mencatat perubahan saat implementasi.

| # | Topik | Usulan | Alasan | Alternatif & alasan ditolak (sementara) |
|---|---|---|---|---|
| D1 | Desktop framework | Electron | Ekosistem Node untuk adapter, rendering konsisten, satu bahasa (TS) | Tauri: hemat RAM tapi butuh sidecar Node/Rust & WebView tidak seragam. Tetap kandidat jika spike membuktikan RAM kritis |
| D2 | Frontend | React + TypeScript + Vite | Sesuai kandidat user; ekosistem matang | Vue: valid, tidak ada alasan teknis kuat untuk beralih |
| D3 | Styling | Tailwind CSS | Cepat, konsisten untuk design tokens & dark mode | — |
| D4 | State | Zustand + selector, ring buffer untuk pesan | Ringan, mudah membatasi re-render | Redux: lebih verbose untuk kebutuhan ini |
| D5 | Proses | Adapter berjalan di `utilityProcess`, bukan renderer | Isolasi crash & beban dari UI | Semua di main process: crash adapter bisa menjatuhkan app |
| D6 | Realtime internal | IPC worker → main → renderer, batching 80 ms (bukan MessagePort langsung) | Hindari flood IPC & re-render | Kirim per pesan: boros CPU saat chat ramai |
| D7 | Local DB | SQLite via `node:sqlite` bawaan (tanpa native module); riwayat default mati | Ringan, embedded | — |
| D8 | Credential | Electron `safeStorage` | Memakai secure store OS | Plaintext/electron-store polos: ditolak (melanggar requirement) |
| D9 | OAuth | **Diubah:** Twitch Device Code Flow lewat browser sistem; YouTube API key | Tanpa secret & tanpa redirect | Loopback+PKCE tidak diperlukan. Embedded webview: ditolak |
| D10 | Strategi integrasi | API resmi dulu; unofficial hanya sebagai plugin eksperimental opsional, default nonaktif | Sesuai aturan user: reverse engineering bukan fondasi | Menjadikan scraping fondasi: ditolak oleh requirement |
| D11 | Urutan platform | Twitch → YouTube → (Trovo) → eksperimental | Jalur resmi & cocok untuk aplikasi lokal | Mulai dari TikTok: ditolak (tidak resmi, rapuh) |
| D12 | Webhook-only platform | Tidak masuk MVP; relay/tunnel menjadi keputusan terpisah | Menjaga prinsip desktop-mandiri | Cloud relay: menambah biaya, server, risiko privasi |

---

## 5. Platform Feasibility

**Penting:** Semua kolom "Prediksi" berbasis dokumentasi/pustaka, **bukan hasil uji**. Belum ada satu pun platform berstatus `Supported`. Adapter Twitch & YouTube **sudah ditulis** dan lolos tes dengan server tiruan saja.

| Platform | Prediksi | Jalur integrasi | Kelayakan untuk app lokal | Keterbatasan / risiko | Perlu diverifikasi |
|---|---|---|---|---|---|
| **Twitch** | Kandidat Supported | EventSub WebSocket `channel.chat.message` | Ya (WebSocket, tanpa endpoint publik) | Perlu login user (`user:read:chat`); batas koneksi/subscription EventSub | Flow OAuth untuk public desktop client; batas koneksi; fetch badge & emote |
| **YouTube** | Kandidat Limited→Supported | YouTube Live Streaming API `liveChatMessages.streamList` (server-streaming) / list | Ya | Kuota (5 unit/panggilan streamList); kuota terikat Google Cloud project; verifikasi app Google bila distribusi luas `[UMUM]` | Cara dapat `liveChatId` untuk siaran orang lain (`[UMUM]` via `videos.list` → `liveStreamingDetails.activeLiveChatId`); apakah API key cukup atau wajib OAuth; kuota default harian; dukungan Super Chat/membership |
| **Trovo** | Kandidat Supported | Open API + WebSocket chat resmi | Ya | Chat token ±20 detik → ambil ulang tiap reconnect; ukuran/aktivitas platform kecil | Status & kestabilan API di 2026; scope OAuth; rate limit |
| **Kick** | Experimental (lokal) / Limited (jika ada relay) | API resmi + webhook; WebSocket feed tidak resmi | Webhook: **tidak** tanpa endpoint publik. Feed tidak resmi: bisa lokal tapi rapuh | ToS abu-abu untuk feed tidak resmi; bisa berubah mendadak | Ada/tidaknya subscription chat non-webhook resmi; ToS terbaru |
| **TikTok LIVE** | Experimental | Pustaka reverse-engineering (WebCast) | Bisa lokal, tidak resmi | Tanpa API publik resmi untuk baca chat orang lain; bisa rusak/diblokir kapan saja; risiko ToS & rate limit/CAPTCHA | Kebijakan resmi TikTok terbaru; apakah ada program/API resmi yang relevan |
| **Instagram Live** | Limited (hanya siaran milik sendiri) | Webhook `live_comments` (Graph API) | **Tidak** tanpa endpoint publik | Hanya akun Business/Creator milik pengguna; Advanced Access + business verification; akun publik; berhenti saat siaran selesai | Proses review untuk app personal/open-source; kelayakan relay |
| **Facebook Live** | Experimental | Graph API + App Review (jalur baca komentar live belum terverifikasi) | Belum jelas | App Review & business verification; kemungkinan hanya Page/siaran milik sendiri | Endpoint resmi untuk membaca live comments & izin yang dibutuhkan |
| **Lainnya** | Unsupported (belum diteliti) | — | — | — | Riset bila ada permintaan |

**Sumber riset (diakses 2026-12-13) — gunakan untuk verifikasi ulang:**
- YouTube `liveChatMessages.streamList`: https://developers.google.com/youtube/v3/live/docs/liveChatMessages/streamList
- Twitch EventSub Chat: https://dev.twitch.tv/docs/eventsub/reference/chat/ · Migrasi IRC: https://dev.twitch.tv/docs/chat/irc-migration · Scopes: https://dev.twitch.tv/docs/authentication/scopes/
- Trovo Chat Service: https://developer.trovo.live/docs/Chat%20Service.html
- Instagram webhooks (`live_comments`): https://developers.facebook.com/documentation/instagram-platform/webhooks/setup
- Facebook Live Video API: https://developers.facebook.com/docs/features-reference/live-video-api
- Kick (dokumentasi pustaka pihak ketiga, bukan dokumen resmi Kick): https://docs.rs/crate/kicksdk/latest · https://pypi.org/project/kickpython/1.0.0/
- TikTok (pustaka tidak resmi): https://pypi.org/project/TikTokLive/ · https://github.com/zerodytrash/TikTok-Chat-Reader

---

## 6. Development Progress

| Phase | Status | Isi / yang kurang |
|---|---|---|
| 1 Research & Planning | Selesai | Disetujui user |
| 2 Core app | Selesai | Shell, sidebar, settings, vault `safeStorage`, worker terisolasi |
| 3 Chat engine | Selesai | Schema, dedup, batcher, backoff, circuit breaker, filter, adapter Demo |
| 4 Integrasi | **Kode selesai, belum diuji nyata** | Twitch (chat + notifikasi sub/raid), YouTube (polling) |
| 5 Advanced | Sebagian | Ada: multi-sesi, jendela chat terpisah, tandai/sembunyikan, riwayat, always-on-top. Belum: platform lain, simpan posisi jendela, custom layout, warna platform, chat width |
| 6 Testing | Sebagian | Ada: 25 tes, uji asap UI, load test. Belum: Windows, profiling memori mendalam, audit keamanan |
| 7 Release | Sebagian | AppImage Linux terbangun (±126 MB); workflow CI ditulis tapi **belum dijalankan**. Belum: installer Windows, auto-update, code signing, ikon |

**Hasil uji (2026-12-14, container Ubuntu, Xvfb, tanpa GPU):**
- `pnpm typecheck` bersih; `pnpm test` 25/25.
- Load test Demo ±570 pesan/dtk selama ±100 dtk (±57 ribu pesan): ±60 fps, frame terburuk 17 ms, 18 baris DOM. Working set renderer 219→232 MB, worker 131→140 MB (naik sedikit; uji panjang diperlukan untuk memastikan tidak ada leak).
- Aplikasi hasil paket (linux-unpacked) berjalan dan menulis riwayat. File AppImage-nya sendiri tidak dijalankan.
- `pnpm audit`: temuan hanya pada dependensi `electron-builder` (alat build).

---

## 7. Important Files

| File / folder | Fungsi |
|---|---|
| `POINT.md` | Memori diskusi & handoff (file ini) |
| `README.md` | Cara menjalankan, setup Twitch/YouTube, batasan |
| `apps/desktop/src/{main,preload,worker,renderer}` | Aplikasi Electron |
| `apps/desktop/src/worker/controller.ts` | Use-case (bebas Electron) |
| `packages/{shared,chat-core,adapters,storage}` | Schema, engine, adapter, riwayat |
| `apps/desktop/e2e/smoke.cjs` | Uji asap UI |
| `.github/workflows/build.yml` | Build Windows & Linux |

---

## 8. Unresolved Discussions

Asumsi yang dipakai (belum dijawab eksplisit oleh user):

| # | Pertanyaan | Asumsi |
|---|---|---|
| 1 | Target pengguna | Siaran sendiri maupun orang lain (Twitch & YouTube) |
| 2 | Relay webhook | Tidak; 100% lokal (Kick/IG/FB ditunda) |
| 3 | Balas chat | Read-only |
| 4 | Distribusi | Pribadi; Client ID & API key milik sendiri |
| 5 | OS | Windows & Linux |
| 6 | Riwayat | Default mati |
| 7–8 | Pengalaman tim, spike RAM | Langsung Electron, tanpa spike |

Masih terbuka: #9 kelengkapan gift/Super Chat/membership per platform (perlu uji nyata).

---

## 9. Next Steps

0. Uji overlay di OBS asli, lalu tambahkan sinkronisasi hapus pesan/ban dari moderator (Twitch & YouTube).
1. User menguji **Twitch** dengan Client ID sendiri (langkah di README), lalu catat hasil apa adanya di bagian 5.
2. Uji **YouTube** dengan API key; cek pemakaian kuota sebenarnya di Google Cloud Console.
3. Push ke GitHub agar workflow membuat installer Windows; coba di Windows.
4. Perbaiki temuan uji. Baru setelah lolos, ubah label platform menjadi `Supported`.
5. Sesudahnya: Trovo, simpan posisi jendela, ikon, auto-update.

---

## 10. Instructions for Next AI

- Baca seluruh isi `POINT.md` sebelum menjawab. Untuk detail kode lihat folder proyek.
- Jangan mengulang pembahasan yang sudah selesai (Point 01–07).
- Keputusan D1–D12 sudah `AGREED`. Perubahan besar tetap dibicarakan dulu dengan user.
- **Kode sudah ada, tetapi integrasi platform belum diuji nyata.** Jangan mengklaim Twitch/YouTube berfungsi atau memberi label `Supported` tanpa bukti uji nyata.
- Item berlabel `[UMUM]` belum diverifikasi — cek dokumentasi resmi terbaru sebelum menjadikannya dasar implementasi (kebijakan/API platform sering berubah).
- Pertahankan aturan user: API resmi dulu; scraping/reverse engineering bukan fondasi; tidak ada Discord; jangan terburu-buru coding; jelaskan dulu sebelum fitur kompleks.
- Gaya jawaban: bahasa Indonesia profesional, kritis, tidak asal setuju; gunakan format Analysis → Considerations → Recommendation → Implementation → Validation → Documentation → Next Steps bila relevan.
- Setiap ada perkembangan penting, perbarui `POINT.md` (tanpa menghapus poin lama yang masih relevan), lalu berikan file yang bisa diunduh. Jangan menyimpan password/token/API key di dokumen ini.
- Bila ada informasi yang bertentangan antara dokumen ini dan pesan user terbaru, tanyakan klarifikasi.

> **Update 2026-12-14:** user melaporkan YouTube sudah diuji nyata dan berjalan (cakupan Super Chat/member/OBS belum dirinci).
> **Update 2026-12-14:** user melaporkan overlay muncul di OBS asli.

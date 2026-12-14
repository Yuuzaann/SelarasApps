# Selaras

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia)

## English

**Selaras** ("selaras" is Indonesian for in harmony) is a desktop app (Electron) that merges **Twitch** and **YouTube** live chat into a single timeline, with a transparent overlay for OBS. It only **reads** chat and never sends messages.

> **Status: version 0.1.0 (early).** YouTube live chat (with a real stream) and the OBS overlay (in real OBS) have been tested and work. **Twitch has not yet been tested with a real account.**
>
> The app interface is currently in Indonesian. Button and tab names below are written as they appear on screen.

### Features

- Up to 20 chat sessions in one feed
- Filter by platform, session, username, or donations/members/gifts only
- Pause the feed, mark or hide messages, mute users
- Separate chat window, always on top, dark/light theme, compact mode
- Automatic reconnect
- OBS overlay through a local link
- Optional chat history (off by default)
- **Demo** platform to try it without any account

**Not available yet:** Trovo, Kick, TikTok, Facebook, Instagram, auto-update, code signing, badge images, third-party emotes, layout/color customization.

### Getting started

Requirements: [Git](https://git-scm.com/), [Node.js](https://nodejs.org/) 22+, pnpm 10 (`npm install -g pnpm@10`), Windows or Linux.

```bash
git clone https://github.com/Yuuzaann/SelarasApps.git
cd SelarasApps
pnpm install
pnpm dev
```

To try without an account: in the **Sesi** (Sessions) tab, choose **Demo**, enter any name, then click **Tambah sesi** (Add session).

| Command | Purpose |
|---|---|
| `pnpm build` | Build only |
| `pnpm start` | Run the build |
| `pnpm test` | Unit and integration tests |
| `pnpm typecheck` | TypeScript type check |
| `pnpm --filter @selaras/desktop e2e` | UI smoke test (headless Linux: prefix with `xvfb-run`) |
| `pnpm dist` | Build an installer for the current OS |

### Creating a YouTube API key

An **API key** is enough; no OAuth or client secret. Each user uses their own key.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in.
2. In the project picker, choose **New Project**, name it (e.g. `selaras`), click **Create**, and make sure it is selected.
3. Open [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) and click **Enable**.
4. Open [Credentials](https://console.cloud.google.com/apis/credentials), then **Create credentials → API key**.
5. Under **API restrictions**, choose **Restrict key**, tick only **YouTube Data API v3**, then **Save**. *Application restrictions* can stay **None** for a desktop app.
6. In Selaras, open the **Akun** (Account) tab, paste the key, and click **Simpan** (Save).
7. In the **Sesi** tab, choose **YouTube**, paste the URL or ID of a video that is **currently live**, then click **Tambah sesi**.

> Never put your API key in code, the README, screenshots, or GitHub issues. If it leaks, delete it and create a new one.

#### Quota

The default is 10,000 units per day per project, resetting at midnight Pacific Time. Each chat fetch (`liveChatMessages.list`) costs 5 units. At the default 8-second interval, **one** session can run for about **4.4 hours** a day; two sessions use it twice as fast. Raise **Jeda polling YouTube** (polling interval, 3–60 s) in the **Atur** (Settings) tab to save quota.

References: [quota costs](https://developers.google.com/youtube/v3/determine_quota_cost), [liveChatMessages.list](https://developers.google.com/youtube/data/live/reference/rest/v3/liveChatMessages/list).

### Creating a Twitch Client ID

1. Verify your Twitch email and enable **two-factor authentication**.
2. Open the [Twitch Developer Console](https://dev.twitch.tv/console) and choose **Register Your Application**.
3. Fill in a unique **Name**, **OAuth Redirect URLs** `http://localhost` (required by the form, unused by the app), a **Category** such as *Application Integration*, and **Client Type: Public**.
4. Click **Create**, open **Manage**, and copy the **Client ID**. No client secret is needed.
5. In Selaras, open the **Akun** tab, paste the Client ID, click outside the field, then **Login Twitch**.
6. Enter the code shown in the app on the Twitch page that opens, and approve.
7. In the **Sesi** tab, choose **Twitch**, enter a channel name, then click **Tambah sesi**.

The only permission requested is `user:read:chat`.

### OBS overlay

1. Add a chat session, open the **Overlay** tab, and tick **Aktifkan overlay OBS** (Enable OBS overlay).
2. Click **Salin link** (Copy link).
3. In OBS: **Sources → + → Browser**, paste the link, set the size (e.g. 450 × 800).
4. Click **Kirim pesan uji** (Send test message) to position it.

Appearance settings are part of the link, so copy it again after changing them.

- The link works only on the same computer while the app is running.
- It contains an access key, so do not show it on stream or share it.
- The default port is 4747 and can be changed.
- Messages you hide in the app are removed from the overlay, but **messages deleted by Twitch/YouTube moderators are not removed automatically**.

### Building an installer

```bash
pnpm dist
```

Output goes to `release/`: `.exe` on Windows, `.AppImage` on Linux. Installers are unsigned, so Windows may show a warning. The GitHub Actions workflow also builds both on every push and pull request.

### Security and privacy

- Twitch tokens and the YouTube API key are encrypted with the OS `safeStorage`. Without secure storage (e.g. Linux without a keyring), credentials are not written to disk.
- The renderer uses a sandbox, `contextIsolation`, CSP, and validated IPC, and renders chat as text.
- The overlay server listens only on `127.0.0.1`, is read-only, and requires a key.
- Chat history is off by default. If enabled, it is stored **unencrypted** in SQLite for 1–30 days and contains other people's data.

### Troubleshooting

| Problem | Fix |
|---|---|
| Electron binary missing | `node node_modules/electron/install.js` |
| YouTube daily quota exhausted | Wait for the reset and raise the polling interval |
| Video has no active live chat | Check that the stream is live with chat enabled |
| YouTube returns 403 | Check the API is enabled and the key restriction is correct |
| Twitch login button disabled | Enter the Client ID, then click outside the field |
| Overlay port in use | Change the port in the **Overlay** tab |

### Project structure

```
apps/desktop        main, preload, worker (utilityProcess), renderer (React)
packages/shared     message schema, settings, IPC contract
packages/chat-core  SessionManager, backoff, dedup, batcher, Demo adapter
packages/adapters   Twitch and YouTube
packages/storage    SQLite history
```

### License

[MIT](LICENSE) © 2026 Arya Permadi

---

## Bahasa Indonesia

**Selaras** (semua chat seirama) adalah aplikasi desktop (Electron) yang menggabungkan live chat **Twitch** dan **YouTube** ke dalam satu timeline, dengan overlay transparan untuk OBS. Aplikasi ini hanya **membaca** chat, tidak mengirim pesan.

> **Status: versi 0.1.0 (tahap awal).** Live chat YouTube (dengan siaran asli) dan overlay (di OBS asli) sudah diuji dan berjalan. **Twitch belum diuji dengan akun asli.**

### Daftar isi

- [Fitur](#fitur)
- [Cara menjalankan](#cara-menjalankan)
- [Membuat API key YouTube](#membuat-api-key-youtube)
- [Membuat Client ID Twitch](#membuat-client-id-twitch)
- [Overlay OBS](#overlay-obs)
- [Membuat installer](#membuat-installer)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Masalah umum](#masalah-umum)
- [Struktur proyek](#struktur-proyek)

### Fitur

- Banyak sesi chat sekaligus (maksimal 20) dalam satu feed
- Filter per platform, per sesi, username, dan khusus donasi/member/gift
- Jeda feed, tandai pesan, sembunyikan pesan, bisukan pengguna
- Jendela chat terpisah, selalu di atas, tema gelap/terang, mode ringkas
- Sambung ulang otomatis bila koneksi terputus
- Overlay OBS lewat link lokal
- Riwayat chat opsional (mati secara default)
- Platform **Demo** untuk mencoba tanpa akun apa pun

**Belum ada:** Trovo, Kick, TikTok, Facebook, Instagram, auto-update, code signing, gambar badge, emote pihak ketiga, kustomisasi layout/warna.

### Cara menjalankan

#### Kebutuhan

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) 22 atau lebih baru
- pnpm 10 (`npm install -g pnpm@10`)
- Windows atau Linux

#### Langkah

```bash
git clone https://github.com/Yuuzaann/SelarasApps.git
cd SelarasApps
pnpm install
pnpm dev
```

`pnpm dev` melakukan build lalu membuka aplikasi.

Untuk mencoba tanpa akun: di tab **Sesi**, pilih platform **Demo**, isi nama bebas, lalu klik **Tambah sesi**.

#### Perintah lain

| Perintah | Fungsi |
|---|---|
| `pnpm build` | Build saja |
| `pnpm start` | Jalankan hasil build |
| `pnpm test` | Tes unit dan integrasi |
| `pnpm typecheck` | Cek tipe TypeScript |
| `pnpm --filter @selaras/desktop e2e` | Uji asap UI (Linux tanpa layar: awali `xvfb-run`) |
| `pnpm dist` | Buat installer untuk OS yang sedang dipakai |

### Membuat API key YouTube

Cukup **API key**. Tidak perlu OAuth atau client secret. Setiap pengguna memakai key miliknya sendiri.

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan login dengan akun Google.
2. Klik pemilih project di bagian atas, pilih **New Project**, beri nama (misalnya `selaras`), lalu **Create**. Pastikan project itu yang sedang aktif.
3. Buka [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com), lalu klik **Enable**.
4. Buka [Credentials](https://console.cloud.google.com/apis/credentials), klik **Create credentials → API key**.
5. Batasi key tersebut: di **API restrictions** pilih **Restrict key**, centang hanya **YouTube Data API v3**, lalu **Save**. Untuk aplikasi desktop, *Application restrictions* bisa dibiarkan **None**.
6. Di aplikasi Selaras, buka tab **Akun**, tempel key di kolom YouTube, lalu **Simpan**.
7. Buka tab **Sesi**, pilih **YouTube**, tempel URL atau ID video **yang sedang live**, lalu **Tambah sesi**.

> Jangan pernah menaruh API key di kode, README, screenshot, atau issue GitHub. Bila terlanjur bocor, hapus key itu di Credentials dan buat yang baru.

#### Kuota

Jatah bawaan adalah 10.000 unit per hari per project (reset tengah malam Pacific Time). Setiap pengambilan chat (`liveChatMessages.list`) memakai 5 unit.

Dengan jeda 8 detik (bawaan), **satu** sesi bisa berjalan sekitar **4,4 jam** per hari. Dua sesi menghabiskannya dua kali lebih cepat. Untuk berhemat, naikkan **Jeda polling YouTube** di tab **Atur** (3–60 detik). YouTube juga bisa meminta jeda yang lebih lama, dan aplikasi akan mengikutinya.

Referensi: [biaya kuota](https://developers.google.com/youtube/v3/determine_quota_cost), [liveChatMessages.list](https://developers.google.com/youtube/data/live/reference/rest/v3/liveChatMessages/list).

### Membuat Client ID Twitch

1. Pastikan email akun Twitch sudah terverifikasi dan **two-factor authentication (2FA)** aktif.
2. Buka [Twitch Developer Console](https://dev.twitch.tv/console), lalu **Register Your Application**.
3. Isi:
   - **Name:** bebas, tetapi harus unik
   - **OAuth Redirect URLs:** `http://localhost` (wajib diisi, tidak dipakai oleh aplikasi)
   - **Category:** pilih yang paling sesuai, misalnya *Application Integration*
   - **Client Type:** **Public**
4. Klik **Create**, buka **Manage**, lalu salin **Client ID**. Client secret **tidak diperlukan**.
5. Di Selaras, buka tab **Akun**, tempel Client ID, klik di luar kolom, lalu **Login Twitch**.
6. Masukkan kode yang tampil di aplikasi ke halaman Twitch yang terbuka, lalu setujui.
7. Buka tab **Sesi**, pilih **Twitch**, isi nama channel, lalu **Tambah sesi**.

Izin yang diminta hanya `user:read:chat` (membaca chat).

### Overlay OBS

1. Tambahkan sesi chat, buka tab **Overlay**, lalu centang **Aktifkan overlay OBS**.
2. Klik **Salin link**.
3. Di OBS: **Sources → + → Browser**, tempel link, isi ukuran (misalnya 450 × 800).
4. Klik **Kirim pesan uji** untuk mengatur posisinya.

Ukuran font, jumlah pesan, waktu hilang, label platform, badge, dan avatar diatur di tab yang sama. Setelah mengubahnya, salin ulang link karena pengaturan ikut tersimpan di link.

Catatan:

- Link hanya berlaku di komputer yang sama dan selama aplikasi berjalan.
- Link berisi kunci akses. Jangan tampilkan di siaran atau dibagikan.
- Port bawaan 4747, bisa diganti bila bentrok.
- Pesan yang Anda sembunyikan di aplikasi ikut hilang dari overlay, tetapi **pesan yang dihapus moderator di Twitch/YouTube belum terhapus otomatis**.

### Membuat installer

```bash
pnpm dist
```

Hasilnya ada di folder `release/`: installer `.exe` di Windows, `.AppImage` di Linux. Installer belum ditandatangani (code signing), sehingga Windows bisa menampilkan peringatan.

Repo ini juga menyertakan GitHub Actions (`.github/workflows/build.yml`) yang menjalankan typecheck, tes, dan build untuk Windows serta Linux pada setiap push dan pull request. Hasilnya bisa diunduh dari bagian **Artifacts** di tab **Actions**.

### Keamanan dan privasi

- Token Twitch dan API key YouTube dienkripsi dengan `safeStorage` milik OS. Tanpa secure storage (misalnya Linux tanpa keyring), kredensial tidak ditulis ke disk dan harus diisi ulang setiap aplikasi dibuka.
- Renderer memakai sandbox, `contextIsolation`, CSP, validasi IPC, dan isi chat dirender sebagai teks.
- Server overlay hanya mendengarkan di `127.0.0.1`, hanya-baca, dan butuh kunci.
- Riwayat chat mati secara default. Bila diaktifkan, disimpan di SQLite **tanpa enkripsi** dengan retensi 1–30 hari. Riwayat berisi data orang lain.

### Masalah umum

| Masalah | Solusi |
|---|---|
| Electron mengeluh binary tidak ada | `node node_modules/electron/install.js` |
| Kuota harian YouTube API habis | Tunggu reset, lalu naikkan jeda polling |
| Video tidak punya live chat aktif | Pastikan siaran sedang live dan chat diaktifkan |
| YouTube menolak (403) | Cek API sudah di-*Enable* dan pembatasan key benar |
| Tombol Login Twitch tidak bisa diklik | Isi Client ID, lalu klik di luar kolom |
| Port overlay sedang dipakai | Ganti port di tab **Overlay** |

### Struktur proyek

```
apps/desktop        main, preload, worker (utilityProcess), renderer (React)
packages/shared     skema pesan, pengaturan, kontrak IPC
packages/chat-core  SessionManager, backoff, dedup, batcher, adapter Demo
packages/adapters   Twitch dan YouTube
packages/storage    riwayat SQLite
```

Teknologi: Electron, TypeScript, React, Tailwind CSS, Zustand, Zod, Vite, Vitest, pnpm workspaces.

### Lisensi

[MIT](LICENSE) © 2026 Arya Permadi

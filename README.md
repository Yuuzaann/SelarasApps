# Selaras

<p align="center">
  <strong>Satu ruang. Semua percakapan. Selaras.</strong>
</p>

<p align="center">
  Aplikasi desktop untuk menggabungkan live chat Twitch dan YouTube dalam satu tampilan terpadu.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.1.0-blue?style=flat-square" alt="Versi 0.1.0">
  <img src="https://img.shields.io/badge/Status-Early%20Development-orange?style=flat-square" alt="Tahap Pengembangan Awal">
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-lightgrey?style=flat-square" alt="Windows dan Linux">
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="Lisensi MIT">
</p>

---

## Tentang Selaras

**Selaras** merupakan aplikasi desktop berbasis Electron yang dirancang untuk menyatukan percakapan dari berbagai platform siaran langsung ke dalam satu aliran pesan (*unified chat feed*).

Melalui Selaras, pengguna dapat memantau live chat **Twitch** dan **YouTube** secara bersamaan tanpa harus berpindah-pindah jendela. Seluruh pesan ditampilkan dalam satu antarmuka yang terorganisasi, dilengkapi berbagai fitur pengelolaan pesan serta dukungan overlay transparan untuk OBS Studio.

Nama *Selaras* berasal dari bahasa Indonesia yang menggambarkan keselarasan dan kesatuan. Nama ini merepresentasikan tujuan utama aplikasi: menghadirkan berbagai percakapan dari platform berbeda ke dalam satu ruang yang terintegrasi.

> **Prinsip utama:** Selaras hanya membaca dan menampilkan pesan. Aplikasi tidak mengirimkan pesan ke platform mana pun.

### Status Pengembangan

<details>
<summary><strong>Informasi versi 0.1.0</strong></summary>

Selaras saat ini masih berada dalam tahap pengembangan awal.

| Komponen | Status |
|---|---|
| Antarmuka desktop | Tersedia |
| Integrasi YouTube Live Chat | Telah diuji dengan siaran asli |
| Overlay OBS Studio | Telah diuji menggunakan OBS asli |
| Integrasi Twitch | Implementasi tersedia, belum diuji dengan akun asli |
| Mode Demo | Tersedia |
| Installer Windows | Didukung |
| Installer Linux | Didukung |

Informasi status di atas mengacu pada pengujian yang telah dilakukan untuk versi 0.1.0.

</details>

---

## Daftar Isi

- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi](#instalasi)
- [Penggunaan](#penggunaan)
- [Konfigurasi Platform](#konfigurasi-platform)
  - [YouTube](#1-youtube)
  - [Twitch](#2-twitch)
- [Integrasi OBS Studio](#integrasi-obs-studio)
- [Konfigurasi Pengembangan](#konfigurasi-pengembangan)
- [Membangun Aplikasi](#membangun-aplikasi)
- [Arsitektur Proyek](#arsitektur-proyek)
- [Keamanan dan Privasi](#keamanan-dan-privasi)
- [Pemecahan Masalah](#pemecahan-masalah)
- [Rencana Pengembangan](#rencana-pengembangan)
- [Lisensi](#lisensi)

---

## Fitur

Selaras menyediakan berbagai fitur untuk membantu pengelolaan live chat dalam satu lingkungan kerja.

### Integrasi Multi-Platform

- Menggabungkan Twitch dan YouTube dalam satu aliran pesan.
- Mendukung hingga 20 sesi chat secara bersamaan.
- Mengelola beberapa kanal dari platform yang sama.
- Menyediakan platform Demo untuk pengujian tanpa akun eksternal.

### Pengelolaan Pesan

- Menyaring pesan berdasarkan platform dan sesi.
- Menyaring pesan berdasarkan nama pengguna.
- Menampilkan interaksi khusus seperti donasi, keanggotaan, dan hadiah.
- Menjeda aliran pesan tanpa memutus sesi.
- Menandai dan menyembunyikan pesan.
- Membisukan pengguna tertentu.

### Antarmuka

- Jendela chat terpisah.
- Fitur selalu di atas (*Always on Top*).
- Tema gelap dan terang.
- Mode ringkas untuk menghemat ruang layar.
- Pemulihan koneksi secara otomatis.

### Overlay OBS Studio

- Overlay transparan melalui alamat lokal.
- Integrasi menggunakan sumber Browser OBS.
- Pengaturan ukuran font dan jumlah pesan.
- Pengaturan durasi tampilan pesan.
- Dukungan label platform, lencana, dan avatar.

### Penyimpanan

- Riwayat percakapan bersifat opsional.
- Penyimpanan lokal menggunakan SQLite.
- Pengaturan masa penyimpanan antara 1–30 hari.
- Riwayat dinonaktifkan secara bawaan.

### Fitur yang Belum Tersedia

Fitur berikut belum termasuk dalam cakupan versi 0.1.0:

| Fitur | Status |
|---|---|
| Trovo | Belum tersedia |
| Kick | Belum tersedia |
| TikTok Live | Belum tersedia |
| Facebook Live | Belum tersedia |
| Instagram Live | Belum tersedia |
| Pembaruan otomatis | Belum tersedia |
| Penandatanganan digital | Belum tersedia |
| Gambar lencana pengguna | Belum tersedia |
| Emote pihak ketiga | Belum tersedia |
| Kustomisasi warna dan tata letak | Belum tersedia |

---

## Teknologi

Selaras dibangun menggunakan ekosistem JavaScript dan TypeScript dengan pendekatan modular berbasis monorepo.

| Teknologi | Peran |
|---|---|
| Electron | Kerangka aplikasi desktop |
| TypeScript | Bahasa pemrograman utama |
| React | Antarmuka pengguna |
| Tailwind CSS | Sistem gaya antarmuka |
| Zustand | Pengelolaan state |
| Zod | Validasi data |
| Vite | Sistem build dan pengembangan |
| Vitest | Pengujian otomatis |
| SQLite | Penyimpanan lokal |
| pnpm | Pengelolaan paket dan workspace |

---

## Persyaratan Sistem

Pastikan seluruh kebutuhan berikut tersedia sebelum menjalankan proyek.

| Komponen | Persyaratan |
|---|---|
| Sistem Operasi | Windows atau Linux |
| Git | Terpasang |
| Node.js | 22 atau lebih baru |
| pnpm | Versi 10 |
| Koneksi Internet | Dibutuhkan untuk mengambil live chat |

### Memasang pnpm

```bash
npm install -g pnpm@10
```

Periksa instalasi:

```bash
node --version
pnpm --version
git --version
```

---

## Instalasi

### 1. Mengunduh Repositori

```bash
git clone https://github.com/Yuuzaann/SelarasApps.git
```

### 2. Masuk ke Direktori Proyek

```bash
cd SelarasApps
```

### 3. Memasang Dependensi

```bash
pnpm install
```

### 4. Menjalankan Aplikasi

```bash
pnpm dev
```

Perintah tersebut menjalankan proses build pengembangan dan membuka aplikasi desktop.

---

## Penggunaan

### Mode Demo

Belum memiliki API Key YouTube atau Client ID Twitch? Tidak masalah.

Selaras menyediakan mode Demo agar pengguna dapat mencoba antarmuka dan fitur pengelolaan pesan tanpa perlu menghubungkan akun.

Langkah penggunaan:

1. Jalankan aplikasi Selaras.
2. Buka tab **Sesi**.
3. Pilih platform **Demo**.
4. Masukkan nama sesi.
5. Klik **Tambah sesi**.

Setelah sesi dibuat, aplikasi akan menampilkan data percobaan untuk menguji pengalaman penggunaan.

---

## Konfigurasi Platform

Untuk mengakses live chat asli, setiap platform memerlukan konfigurasi autentikasi masing-masing.

### 1. YouTube

Selaras menggunakan YouTube Data API v3 untuk mengambil pesan dari siaran langsung.

**Kebutuhan:**
- Akun Google.
- Proyek Google Cloud.
- YouTube Data API v3.
- API Key pribadi.

Tidak diperlukan OAuth maupun Client Secret.

#### Membuat API Key

**Langkah 1 — Membuat proyek Google Cloud**

Buka [Google Cloud Console](https://console.cloud.google.com/).

1. Masuk menggunakan akun Google.
2. Pilih pemilih proyek.
3. Klik **New Project**.
4. Masukkan nama proyek, misalnya `selaras`.
5. Klik **Create**.

**Langkah 2 — Mengaktifkan API**

Buka [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com).

Klik **Enable** untuk mengaktifkan layanan.

**Langkah 3 — Membuat kredensial**

Buka [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials).

Pilih:

`Create credentials → API key`

Salin API Key yang dihasilkan.

**Langkah 4 — Membatasi API Key**

Untuk mengurangi risiko penyalahgunaan:

- Buka pengaturan API Key.
- Pilih **API restrictions**.
- Aktifkan **Restrict key**.
- Pilih hanya **YouTube Data API v3**.
- Simpan perubahan.

Pembatasan aplikasi dapat menggunakan pilihan **None** sesuai konfigurasi desktop Selaras saat ini.

**Langkah 5 — Menghubungkan YouTube ke Selaras**

1. Jalankan Selaras.
2. Buka tab **Akun**.
3. Masukkan API Key.
4. Klik **Simpan**.

**Langkah 6 — Menambahkan sesi**

1. Buka tab **Sesi**.
2. Pilih **YouTube**.
3. Masukkan URL atau ID video yang sedang melakukan siaran langsung.
4. Klik **Tambah sesi**.

Jika konfigurasi berhasil, Selaras akan mulai mengambil pesan dari live chat.

#### Informasi Kuota API

YouTube Data API v3 menyediakan kuota bawaan sebesar 10.000 unit per hari untuk setiap proyek.

| Parameter | Nilai |
|---|---|
| Kuota harian | 10.000 unit |
| Biaya `liveChatMessages.list` | 5 unit |
| Interval bawaan | 8 detik |
| Interval minimum | 3 detik |
| Interval maksimum | 60 detik |
| Pengaturan ulang kuota | Tengah malam waktu Pasifik |

Dengan interval 8 detik, satu sesi secara teoritis dapat melakukan sekitar 2.160 permintaan per hari. Artinya, konsumsi kuotanya sekitar 10.800 unit jika berjalan terus-menerus selama 24 jam.

Berdasarkan perhitungan tersebut, satu sesi dapat berjalan sekitar **4,4 jam per hari** sebelum menghabiskan kuota bawaan, dengan asumsi tidak ada penggunaan API lainnya.

Untuk menghemat kuota:

1. Buka tab **Atur**.
2. Cari **Jeda polling YouTube**.
3. Tingkatkan interval pengambilan pesan.

YouTube juga dapat memberikan rekomendasi jeda pengambilan yang lebih panjang, dan aplikasi akan mengikutinya.

**Dokumentasi resmi:**
- [YouTube Data API — Quota Costs](https://developers.google.com/youtube/v3/determine_quota_cost)
- [YouTube Live Chat Messages API](https://developers.google.com/youtube/data/live/reference/rest/v3/liveChatMessages/list)

> **Keamanan:** Jangan menyimpan API Key langsung di kode sumber atau mengunggahnya ke repositori publik. Jika kredensial terlanjur terekspos, segera cabut dan buat kredensial pengganti.

### 2. Twitch

Integrasi Twitch menggunakan Client ID dan autentikasi berbasis perangkat pengguna.

Client Secret tidak diperlukan.

#### Membuat Client ID

**Langkah 1 — Mempersiapkan akun**

Pastikan akun Twitch:
- Memiliki alamat email terverifikasi.
- Mengaktifkan autentikasi dua faktor (2FA).

**Langkah 2 — Mendaftarkan aplikasi**

Buka [Twitch Developer Console](https://dev.twitch.tv/console).

Pilih **Register Your Application**.

**Langkah 3 — Mengisi informasi aplikasi**

| Kolom | Konfigurasi |
|---|---|
| Name | Nama aplikasi yang unik |
| OAuth Redirect URLs | `http://localhost` |
| Category | Application Integration |
| Client Type | Public |

Alamat pengalihan tersebut merupakan persyaratan formulir pendaftaran dan tidak digunakan langsung oleh aplikasi.

**Langkah 4 — Mengambil Client ID**

1. Klik **Create**.
2. Buka aplikasi yang telah dibuat.
3. Pilih **Manage**.
4. Salin **Client ID**.

**Langkah 5 — Menghubungkan akun**

1. Buka Selaras.
2. Masuk ke tab **Akun**.
3. Tempel Client ID pada kolom Twitch.
4. Klik di luar kolom.
5. Klik **Login Twitch**.
6. Masukkan kode yang ditampilkan aplikasi pada halaman Twitch.
7. Setujui permintaan akses.

**Langkah 6 — Menambahkan sesi Twitch**

1. Buka tab **Sesi**.
2. Pilih **Twitch**.
3. Masukkan nama kanal.
4. Klik **Tambah sesi**.

#### Izin Akses

Selaras hanya meminta izin berikut:

```text
user:read:chat
```

Izin ini digunakan untuk membaca pesan live chat, bukan untuk mengirimkan pesan.

---

## Integrasi OBS Studio

Salah satu fungsi utama Selaras adalah menyediakan overlay transparan yang dapat ditampilkan langsung di OBS Studio.

Dengan fitur ini, streamer dapat menampilkan percakapan dari berbagai platform dalam satu tampilan.

### Mengaktifkan Overlay

**1. Aktifkan fitur overlay**

- Tambahkan setidaknya satu sesi chat.
- Buka tab **Overlay**.
- Centang **Aktifkan overlay OBS**.

**2. Salin alamat overlay**

Klik **Salin link**.

Alamat tersebut akan digunakan sebagai sumber Browser di OBS Studio.

**3. Tambahkan sumber Browser**

Buka OBS Studio:

`Sources → + → Browser`

Masukkan alamat overlay yang telah disalin.

Contoh dimensi:

| Parameter | Nilai |
|---|---|
| Lebar | 450 px |
| Tinggi | 800 px |

Sesuaikan dimensi berdasarkan kebutuhan tata letak siaran.

**4. Menguji overlay**

Kembali ke Selaras dan klik **Kirim pesan uji** untuk memeriksa tampilan dan posisi overlay.

### Pengaturan Tampilan

Overlay menyediakan beberapa pengaturan:

- Ukuran font.
- Jumlah pesan yang ditampilkan.
- Durasi pesan sebelum menghilang.
- Label platform.
- Lencana pengguna.
- Avatar pengguna.

Setiap perubahan pengaturan tampilan perlu diikuti dengan menyalin ulang alamat overlay.

### Catatan Penting

- Overlay hanya dapat digunakan pada komputer yang menjalankan Selaras.
- Aplikasi harus tetap berjalan selama overlay digunakan.
- Alamat overlay mengandung kunci akses pribadi.
- Jangan membagikan alamat tersebut atau memperlihatkannya secara terbuka saat siaran.
- Port bawaan adalah `4747` dan dapat diubah melalui pengaturan Overlay.
- Pesan yang disembunyikan di Selaras juga akan dihilangkan dari overlay.
- Pesan yang dihapus moderator Twitch atau YouTube belum otomatis dihapus dari overlay.

---

## Konfigurasi Pengembangan

Berikut perintah yang dapat digunakan selama proses pengembangan.

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Menjalankan aplikasi dalam mode pengembangan |
| `pnpm build` | Membuat hasil build |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian unit dan integrasi |
| `pnpm typecheck` | Memeriksa tipe TypeScript |
| `pnpm --filter @selaras/desktop e2e` | Menjalankan pengujian antarmuka |
| `pnpm dist` | Membuat installer |

Untuk menjalankan pengujian antarmuka di Linux tanpa lingkungan grafis:

```bash
xvfb-run pnpm --filter @selaras/desktop e2e
```

### Pemulihan Binary Electron

Jika binary Electron tidak ditemukan, jalankan:

```bash
node node_modules/electron/install.js
```

---

## Membangun Aplikasi

Selaras menggunakan sistem build untuk menghasilkan installer sesuai sistem operasi.

Jalankan:

```bash
pnpm dist
```

Hasil build akan disimpan dalam direktori:

```text
release/
```

| Sistem Operasi | Format |
|---|---|
| Windows | `.exe` |
| Linux | `.AppImage` |

### Build Otomatis

Repositori juga menyediakan GitHub Actions melalui:

```text
.github/workflows/build.yml
```

Alur otomatis tersebut menjalankan pemeriksaan tipe, pengujian, serta build untuk Windows dan Linux setiap kali terdapat push atau pull request.

Hasil build tersedia melalui bagian **Actions → Artifacts** pada repositori GitHub.

> Installer versi saat ini belum memiliki tanda tangan digital. Windows mungkin menampilkan peringatan keamanan ketika aplikasi dipasang atau dijalankan.

---

## Arsitektur Proyek

Selaras menggunakan pendekatan monorepo untuk memisahkan tanggung jawab setiap komponen.

```text
SelarasApps/
│
├── apps/
│   └── desktop/
│       ├── main/             # Proses utama Electron
│       ├── preload/          # Jembatan komunikasi IPC
│       ├── worker/           # Pemrosesan latar utilityProcess
│       └── renderer/         # Antarmuka React
│
├── packages/
│   ├── shared/               # Skema pesan, pengaturan, kontrak IPC
│   ├── chat-core/            # Pengelolaan sesi dan pemrosesan pesan
│   ├── adapters/             # Integrasi Twitch dan YouTube
│   └── storage/              # Penyimpanan riwayat SQLite
│
└── .github/
    └── workflows/
        └── build.yml         # Otomatisasi CI
```

### Pembagian Tanggung Jawab

| Modul | Tanggung Jawab |
|---|---|
| `apps/desktop` | Menangani proses utama, preload, worker, dan antarmuka aplikasi |
| `packages/shared` | Menyediakan kontrak data dan pengaturan bersama |
| `packages/chat-core` | Mengelola sesi, koneksi ulang, deduplikasi, dan pengelompokan pesan |
| `packages/adapters` | Menangani komunikasi dengan API platform |
| `packages/storage` | Menyimpan riwayat pesan secara lokal |

Pemisahan ini membantu menjaga modularitas kode, mempermudah pemeliharaan, dan memungkinkan pengembangan integrasi platform secara terpisah.

---

## Keamanan dan Privasi

Selaras menerapkan beberapa mekanisme perlindungan untuk menjaga kredensial, komunikasi, dan data pengguna.

### Perlindungan Kredensial

- Token Twitch dan API Key YouTube dienkripsi menggunakan `safeStorage` milik sistem operasi.
- Kredensial tidak ditulis ke disk jika fasilitas penyimpanan aman tidak tersedia.
- Pada Linux tanpa keyring yang sesuai, pengguna perlu memasukkan ulang kredensial setelah aplikasi dibuka kembali.

### Keamanan Renderer

- Sandbox diaktifkan.
- `contextIsolation` diterapkan.
- Content Security Policy (CSP) digunakan.
- Komunikasi IPC melalui proses utama divalidasi.
- Pesan chat ditampilkan sebagai teks untuk mencegah eksekusi konten HTML berbahaya.

### Keamanan Overlay

- Server hanya mendengarkan koneksi pada `127.0.0.1`.
- Akses overlay memerlukan kunci autentikasi.
- Overlay hanya menyediakan akses baca.

### Penyimpanan Riwayat

Riwayat chat bersifat opsional dan dinonaktifkan secara bawaan.

Jika diaktifkan:

- Data disimpan menggunakan SQLite.
- Data tidak dienkripsi.
- Masa retensi dapat diatur antara 1–30 hari.
- Data dapat mencakup percakapan milik pengguna lain.

Pengguna bertanggung jawab mempertimbangkan privasi dan keamanan data sebelum mengaktifkan fitur riwayat.

---

## Pemecahan Masalah

| Permasalahan | Penanganan |
|---|---|
| Binary Electron tidak ditemukan | Jalankan `node node_modules/electron/install.js` |
| Kuota YouTube habis | Tunggu hingga kuota diatur ulang dan tingkatkan interval polling |
| Video tidak memiliki live chat | Pastikan siaran sedang berlangsung dan live chat diaktifkan |
| YouTube mengembalikan HTTP 403 | Periksa aktivasi API dan pembatasan API Key |
| Tombol Login Twitch tidak aktif | Masukkan Client ID, lalu klik di luar kolom |
| Port overlay sedang digunakan | Ubah port melalui tab Overlay |
| Kredensial tidak tersimpan di Linux | Pastikan layanan keyring tersedia |

---

## Rencana Pengembangan

Selaras masih berada dalam tahap awal. Pengembangan selanjutnya dapat diarahkan pada perluasan dukungan platform dan peningkatan pengalaman pengguna.

Beberapa area pengembangan yang dapat dipertimbangkan:

- [ ] Pengujian integrasi Twitch menggunakan akun asli.
- [ ] Dukungan platform live streaming tambahan.
- [ ] Dukungan emote pihak ketiga.
- [ ] Tampilan lencana pengguna.
- [ ] Kustomisasi tampilan overlay.
- [ ] Pengembangan sistem pembaruan otomatis.
- [ ] Penandatanganan digital installer.
- [ ] Peningkatan pengelolaan riwayat dan privasi.

Daftar ini merupakan arah pengembangan, bukan jaminan jadwal rilis.

---

## Lisensi

Selaras didistribusikan menggunakan **MIT License**.

Hak cipta © 2026 **Arya Permadi**.

Silakan lihat berkas [LICENSE](LICENSE) untuk mengetahui ketentuan penggunaan, modifikasi, dan distribusi perangkat lunak.

---

<p align="center">
  <strong>Selaras</strong>
  <br>
  Semua percakapan, dalam satu keselarasan.
  <br><br>
  <sub>Dibuat oleh Arya Permadi · 2026</sub>
</p>

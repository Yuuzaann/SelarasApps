# Selaras

**Selaras** adalah aplikasi desktop berbasis Electron yang menggabungkan live chat dari **Twitch** dan **YouTube** ke dalam satu timeline terpadu, lengkap dengan overlay transparan yang dapat digunakan di OBS Studio.

Dibuat untuk membantu streamer memantau percakapan dari berbagai platform melalui satu antarmuka tanpa perlu membuka banyak jendela.

> **Status pengembangan: v0.1.0 — Tahap awal**
>
> Integrasi YouTube Live Chat menggunakan siaran asli dan overlay OBS melalui OBS Studio telah berhasil diuji. Integrasi Twitch masih memerlukan pengujian lebih lanjut menggunakan akun asli.
>
> Seluruh antarmuka aplikasi saat ini menggunakan Bahasa Indonesia.

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Fitur yang Belum Tersedia](#fitur-yang-belum-tersedia)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi dan Menjalankan Aplikasi](#instalasi-dan-menjalankan-aplikasi)
- [Perintah Pengembangan](#perintah-pengembangan)
- [Konfigurasi API YouTube](#konfigurasi-api-youtube)
- [Konfigurasi Twitch](#konfigurasi-twitch)
- [Integrasi OBS Studio](#integrasi-obs-studio)
- [Membuat Installer](#membuat-installer)
- [Keamanan dan Privasi](#keamanan-dan-privasi)
- [Pemecahan Masalah](#pemecahan-masalah)
- [Struktur Proyek](#struktur-proyek)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Lisensi](#lisensi)

---

## Fitur Utama

- **Multi-Sesi:** Menggabungkan hingga 20 sesi live chat dalam satu tampilan.
- **Filter Pesan:** Menyaring pesan berdasarkan platform, sesi, nama pengguna, maupun jenis interaksi seperti donasi, keanggotaan, dan hadiah.
- **Manajemen Pesan:** Menjeda aliran chat, menandai pesan, menyembunyikan pesan, dan membisukan pengguna.
- **Jendela Terpisah:** Membuka tampilan chat dalam jendela tersendiri dengan dukungan fitur selalu di atas.
- **Tema Antarmuka:** Mendukung tema gelap, terang, dan mode ringkas.
- **Sambung Ulang Otomatis:** Memulihkan koneksi ketika terjadi gangguan jaringan.
- **Overlay OBS:** Menampilkan live chat melalui alamat lokal yang dapat ditambahkan sebagai sumber Browser di OBS Studio.
- **Riwayat Chat:** Menyimpan riwayat percakapan secara opsional.
- **Mode Demo:** Mencoba fitur aplikasi tanpa perlu menghubungkan akun Twitch maupun YouTube.

## Fitur yang Belum Tersedia

Beberapa fitur berikut belum tersedia pada versi saat ini:

- Integrasi Trovo dan Kick.
- Integrasi TikTok, Facebook, dan Instagram.
- Pembaruan aplikasi otomatis.
- Penandatanganan digital aplikasi.
- Tampilan gambar lencana pengguna.
- Dukungan emote pihak ketiga.
- Kustomisasi tata letak dan warna antarmuka.

## Persyaratan Sistem

Sebelum menjalankan proyek, pastikan perangkat telah memenuhi kebutuhan berikut:

| Komponen | Persyaratan |
|---|---|
| Sistem Operasi | Windows atau Linux |
| Git | Versi terbaru |
| Node.js | Versi 22 atau lebih baru |
| pnpm | Versi 10 |
| Koneksi Internet | Diperlukan untuk integrasi live chat |

Pasang pnpm melalui perintah berikut:

```bash
npm install -g pnpm@10
```

## Instalasi dan Menjalankan Aplikasi

Ikuti langkah berikut untuk mendapatkan dan menjalankan proyek Selaras.

**1. Unduh repositori**

```bash
git clone https://github.com/Yuuzaann/SelarasApps.git
```

**2. Masuk ke direktori proyek**

```bash
cd SelarasApps
```

**3. Pasang seluruh dependensi**

```bash
pnpm install
```

**4. Jalankan aplikasi**

```bash
pnpm dev
```

Perintah tersebut akan membangun aplikasi dalam mode pengembangan sekaligus membuka jendela aplikasi Electron.

### Mencoba Mode Demo

Jika ingin mencoba aplikasi tanpa menghubungkan akun, gunakan fitur Demo.

1. Buka tab **Sesi**.
2. Pilih platform **Demo**.
3. Masukkan nama sesi sesuai keinginan.
4. Klik **Tambah sesi**.

Aplikasi akan membuat sesi percobaan sehingga fitur tampilan dan pengelolaan chat dapat dicoba tanpa akun eksternal.

## Perintah Pengembangan

Berikut daftar perintah yang tersedia selama proses pengembangan:

| Perintah | Keterangan |
|---|---|
| `pnpm dev` | Menjalankan aplikasi dalam mode pengembangan |
| `pnpm build` | Membangun aplikasi |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian unit dan integrasi |
| `pnpm typecheck` | Memeriksa kesesuaian tipe TypeScript |
| `pnpm --filter @selaras/desktop e2e` | Menjalankan pengujian antarmuka |
| `pnpm dist` | Membuat installer sesuai sistem operasi |

**Catatan:** Pada Linux tanpa lingkungan tampilan grafis, jalankan pengujian antarmuka menggunakan `xvfb-run`:

```bash
xvfb-run pnpm --filter @selaras/desktop e2e
```

## Konfigurasi API YouTube

Untuk menghubungkan YouTube Live Chat, setiap pengguna perlu menyediakan API Key milik masing-masing.

Selaras hanya membutuhkan **API Key**, tanpa OAuth maupun Client Secret.

### Langkah Membuat API Key

**1. Buat proyek Google Cloud**

Buka [Google Cloud Console](https://console.cloud.google.com/) dan masuk menggunakan akun Google.

Pada pemilih proyek, pilih **New Project**, kemudian:

- Masukkan nama proyek, misalnya `selaras`.
- Klik **Create**.
- Pastikan proyek yang baru dibuat sudah dipilih.

**2. Aktifkan YouTube Data API v3**

Buka halaman [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com).

Klik **Enable** untuk mengaktifkan API.

**3. Buat API Key**

Buka halaman [Credentials](https://console.cloud.google.com/apis/credentials).

Pilih:

`Create credentials → API key`

Google Cloud akan membuat API Key yang dapat digunakan oleh aplikasi.

**4. Batasi penggunaan API Key**

Untuk meningkatkan keamanan:

- Buka pengaturan API Key.
- Pada bagian **API restrictions**, pilih **Restrict key**.
- Pilih hanya **YouTube Data API v3**.
- Simpan perubahan.

Pembatasan aplikasi dapat dibiarkan pada pilihan **None** untuk penggunaan aplikasi desktop.

**5. Masukkan API Key ke Selaras**

1. Buka aplikasi Selaras.
2. Masuk ke tab **Akun**.
3. Tempel API Key pada kolom YouTube.
4. Klik **Simpan**.

**6. Tambahkan sesi YouTube**

1. Buka tab **Sesi**.
2. Pilih platform **YouTube**.
3. Masukkan URL atau ID video yang sedang melakukan siaran langsung.
4. Klik **Tambah sesi**.

Jika konfigurasi berhasil, aplikasi akan mulai mengambil pesan dari live chat tersebut.

> **Penting:** Jangan pernah membagikan API Key melalui kode sumber, tangkapan layar, dokumentasi publik, atau repositori GitHub. Jika terlanjur bocor, segera hapus dan buat API Key baru.

### Kuota YouTube API

YouTube Data API v3 memiliki batas penggunaan kuota harian.

| Informasi | Nilai |
|---|---|
| Kuota bawaan | 10.000 unit per hari |
| Biaya `liveChatMessages.list` | 5 unit per permintaan |
| Jeda pengambilan bawaan | 8 detik |
| Rentang pengaturan jeda | 3–60 detik |
| Waktu pengaturan ulang | Tengah malam waktu Pasifik |

Dengan jeda bawaan 8 detik, satu sesi dapat berjalan sekitar **4,4 jam per hari** berdasarkan kuota bawaan.

Semakin banyak sesi yang aktif, semakin cepat kuota digunakan.

Untuk menghemat kuota:

1. Buka tab **Atur**.
2. Cari pengaturan **Jeda polling YouTube**.
3. Tingkatkan interval pengambilan pesan sesuai kebutuhan.

Aplikasi juga akan mengikuti jeda yang lebih panjang apabila diminta oleh YouTube.

Referensi:
- [Biaya Kuota YouTube Data API](https://developers.google.com/youtube/v3/determine_quota_cost)
- [Dokumentasi liveChatMessages.list](https://developers.google.com/youtube/data/live/reference/rest/v3/liveChatMessages/list)

## Konfigurasi Twitch

Integrasi Twitch menggunakan Client ID dan autentikasi melalui perangkat pengguna.

Selaras tidak memerlukan Client Secret.

### Langkah Membuat Client ID

**1. Persiapkan akun Twitch**

Pastikan alamat email telah diverifikasi dan autentikasi dua faktor (2FA) sudah diaktifkan.

**2. Daftarkan aplikasi**

Buka [Twitch Developer Console](https://dev.twitch.tv/console).

Pilih **Register Your Application**.

**3. Isi informasi aplikasi**

Gunakan konfigurasi berikut:

| Pengaturan | Nilai |
|---|---|
| Name | Nama aplikasi yang unik |
| OAuth Redirect URLs | `http://localhost` |
| Category | Application Integration |
| Client Type | Public |

Alamat pengalihan tersebut diwajibkan oleh formulir pendaftaran, tetapi tidak digunakan langsung oleh aplikasi.

**4. Ambil Client ID**

Setelah aplikasi berhasil dibuat:

1. Buka aplikasi yang telah didaftarkan.
2. Pilih **Manage**.
3. Salin nilai **Client ID**.

Client Secret tidak diperlukan.

**5. Hubungkan akun Twitch**

1. Buka aplikasi Selaras.
2. Masuk ke tab **Akun**.
3. Tempel Client ID pada kolom Twitch.
4. Klik area di luar kolom.
5. Pilih **Login Twitch**.
6. Masukkan kode yang ditampilkan aplikasi pada halaman Twitch yang terbuka.
7. Setujui permintaan akses.

**6. Tambahkan sesi Twitch**

1. Buka tab **Sesi**.
2. Pilih platform **Twitch**.
3. Masukkan nama kanal Twitch.
4. Klik **Tambah sesi**.

Selaras hanya meminta izin:

`user:read:chat`

Izin tersebut digunakan untuk membaca pesan live chat.

## Integrasi OBS Studio

Selaras menyediakan overlay transparan yang memungkinkan pesan dari berbagai platform ditampilkan langsung di OBS Studio.

### Cara Mengaktifkan Overlay

**1. Aktifkan overlay**

- Tambahkan setidaknya satu sesi chat.
- Buka tab **Overlay**.
- Aktifkan opsi **Aktifkan overlay OBS**.

**2. Salin alamat overlay**

Klik tombol **Salin link** untuk menyalin alamat overlay.

**3. Tambahkan ke OBS Studio**

Buka OBS Studio, kemudian:

1. Masuk ke bagian **Sources**.
2. Klik tombol **+**.
3. Pilih **Browser**.
4. Tempel alamat overlay yang telah disalin.
5. Atur ukuran tampilan sesuai kebutuhan.

Contoh ukuran:

```text
Lebar  : 450 px
Tinggi : 800 px
```

**4. Uji tampilan overlay**

Kembali ke Selaras, kemudian klik **Kirim pesan uji** untuk memeriksa posisi dan tampilan overlay.

### Pengaturan Overlay

Overlay mendukung pengaturan berikut:

- Ukuran font.
- Jumlah pesan yang ditampilkan.
- Durasi pesan sebelum menghilang.
- Label platform.
- Lencana pengguna.
- Avatar pengguna.

Setelah mengubah pengaturan tampilan, salin kembali alamat overlay agar perubahan diterapkan.

### Catatan Keamanan Overlay

- Alamat overlay hanya dapat digunakan pada komputer yang sama selama Selaras berjalan.
- Alamat overlay mengandung kunci akses. Jangan membagikannya kepada orang lain atau menampilkannya secara terbuka saat siaran.
- Port bawaan menggunakan `4747` dan dapat diubah melalui pengaturan Overlay.
- Pesan yang disembunyikan melalui Selaras juga akan dihilangkan dari overlay.
- Pesan yang dihapus oleh moderator Twitch atau YouTube belum otomatis dihapus dari overlay.

## Membuat Installer

Untuk membuat installer aplikasi, jalankan:

```bash
pnpm dist
```

Hasil build akan disimpan dalam direktori:

```text
release/
```

Format installer yang dihasilkan:

| Sistem Operasi | Format |
|---|---|
| Windows | `.exe` |
| Linux | `.AppImage` |

**Catatan:** Installer saat ini belum menggunakan tanda tangan digital (code signing). Oleh karena itu, Windows mungkin menampilkan peringatan keamanan ketika installer dijalankan.

### Build Otomatis melalui GitHub Actions

Repositori juga menyediakan alur otomatis melalui GitHub Actions.

Proses ini akan menjalankan:

- Pemeriksaan tipe TypeScript.
- Pengujian unit dan integrasi.
- Build untuk Windows.
- Build untuk Linux.

Proses tersebut berjalan setiap kali terdapat push atau pull request.

Hasil build dapat diunduh melalui bagian **Artifacts** pada tab **Actions** di repositori GitHub.

## Keamanan dan Privasi

Selaras dirancang dengan memperhatikan keamanan kredensial dan data pengguna.

### Perlindungan Kredensial

- Token Twitch dan API Key YouTube dienkripsi menggunakan fasilitas `safeStorage` milik sistem operasi.
- Jika fasilitas penyimpanan aman tidak tersedia, misalnya Linux tanpa keyring, kredensial tidak akan disimpan ke disk.
- Pengguna perlu memasukkan kembali kredensial ketika aplikasi dijalankan kembali dalam kondisi tersebut.

### Keamanan Aplikasi

- Renderer menggunakan sandbox.
- `contextIsolation` diaktifkan.
- Content Security Policy (CSP) diterapkan.
- Komunikasi IPC divalidasi.
- Pesan chat ditampilkan sebagai teks, bukan HTML yang dapat dieksekusi.

### Keamanan Overlay

- Server overlay hanya mendengarkan koneksi melalui `127.0.0.1`.
- Overlay bersifat hanya-baca.
- Setiap akses memerlukan kunci autentikasi.

### Penyimpanan Riwayat Chat

Riwayat chat dinonaktifkan secara bawaan.

Jika diaktifkan:

- Data disimpan menggunakan SQLite.
- Data tidak dienkripsi.
- Masa penyimpanan dapat diatur antara 1–30 hari.
- Riwayat dapat berisi informasi dan pesan milik pengguna lain.

Pengguna perlu mempertimbangkan aspek privasi sebelum mengaktifkan fitur ini.

## Pemecahan Masalah

Berikut beberapa masalah umum beserta langkah penanganannya.

| Masalah | Solusi |
|---|---|
| Binary Electron tidak ditemukan | Jalankan `node node_modules/electron/install.js` |
| Kuota harian YouTube habis | Tunggu hingga kuota diatur ulang dan tingkatkan jeda polling |
| Video tidak memiliki live chat aktif | Pastikan siaran sedang berlangsung dan fitur live chat diaktifkan |
| YouTube mengembalikan HTTP 403 | Periksa apakah API telah diaktifkan dan pembatasan API Key sudah benar |
| Tombol Login Twitch tidak aktif | Masukkan Client ID, kemudian klik di luar kolom |
| Port overlay sudah digunakan | Ubah port melalui tab Overlay |

## Struktur Proyek

Selaras menggunakan pendekatan monorepo untuk memisahkan tanggung jawab setiap bagian aplikasi.

```text
SelarasApps/
│
├── apps/
│   └── desktop/
│       ├── main/          # Proses utama Electron
│       ├── preload/       # Jembatan komunikasi IPC
│       ├── worker/        # Proses latar utilityProcess
│       └── renderer/      # Antarmuka React
│
├── packages/
│   ├── shared/            # Skema pesan, pengaturan, kontrak IPC
│   ├── chat-core/         # Pengelolaan sesi dan pemrosesan chat
│   ├── adapters/          # Integrasi Twitch dan YouTube
│   └── storage/           # Penyimpanan riwayat SQLite
│
└── .github/
    └── workflows/
        └── build.yml      # Otomatisasi build
```

### Penjelasan Komponen

| Komponen | Tanggung Jawab |
|---|---|
| `apps/desktop` | Menangani aplikasi Electron dan antarmuka pengguna |
| `packages/shared` | Menyediakan tipe data dan kontrak komunikasi |
| `packages/chat-core` | Mengelola sesi, percobaan ulang koneksi, deduplikasi, dan pengelompokan pesan |
| `packages/adapters` | Menghubungkan aplikasi dengan layanan Twitch dan YouTube |
| `packages/storage` | Mengelola penyimpanan riwayat chat menggunakan SQLite |

## Teknologi yang Digunakan

Selaras dikembangkan menggunakan teknologi berikut:

| Teknologi | Kegunaan |
|---|---|
| Electron | Kerangka aplikasi desktop |
| TypeScript | Bahasa pemrograman utama |
| React | Pengembangan antarmuka |
| Tailwind CSS | Pengelolaan gaya antarmuka |
| Zustand | Manajemen state |
| Zod | Validasi skema data |
| Vite | Build dan server pengembangan |
| Vitest | Pengujian otomatis |
| SQLite | Penyimpanan data lokal |
| pnpm Workspaces | Pengelolaan monorepo |

## Lisensi

Proyek ini menggunakan lisensi **MIT**.

Hak cipta © 2026 **Arya Permadi**.

Lihat berkas [LICENSE](LICENSE) untuk informasi lebih lanjut mengenai ketentuan penggunaan.

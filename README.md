# HYPER DOWNLOADER

Frontend hitam-kuning + backend Node.js sebagai bridge ke **instance Cobalt milik sendiri**. Mendukung URL TikTok, Instagram, YouTube, dan Pinterest (selama layanan tersebut tersedia di instance Cobalt dan kontennya dapat diakses secara publik).

## Persyaratan
- Node.js 20 atau lebih baru
- Instance Cobalt yang sudah berjalan dan dapat dijangkau backend ini

> Catatan penting: proyek ini **tidak** memanggil `api.cobalt.tools` milik publik. Dokumentasi resmi Cobalt menyatakan instance publik memakai perlindungan bot dan tidak ditujukan untuk dipakai proyek lain tanpa izin. Host instance sendiri atau minta akses dari pemilik instance.

## Menjalankan website

```bash
cp .env.example .env
```

Edit `.env` dan isi URL instance Cobalt milikmu:

```env
COBALT_API_URL=http://127.0.0.1:9000
COBALT_API_KEY=
PORT=3000
```

Lalu jalankan:

```bash
npm install
npm start
```

Buka `http://localhost:3000`.

## Menyiapkan Cobalt

Ikuti petunjuk resmi terbaru dari proyek Cobalt untuk menjalankan API sendiri dengan Docker Compose:

- Repository: https://github.com/imputnet/cobalt
- Panduan menjalankan instance: https://github.com/imputnet/cobalt/blob/main/docs/run-an-instance.md
- API: https://github.com/imputnet/cobalt/blob/main/docs/api.md

Konfigurasikan `API_URL` pada instance Cobalt sesuai alamat publik/akses yang benar. Jika instance memerlukan API key, isi `COBALT_API_KEY` pada `.env` website dengan key tersebut. Jangan pernah menaruh API key di file frontend.

## Deploy

Aplikasi ini membutuhkan proses Node.js yang selalu berjalan dan akses jaringan ke Cobalt. Vercel static hosting saja tidak cukup untuk menjalankan mesin Cobalt; deploy backend dan Cobalt pada VPS/container host, atau gunakan platform yang mendukung persistent Node service + Docker. Jika frontend dan backend berada di server yang sama, satu deployment Node ini sudah menyajikan keduanya.

## Keamanan & batasan
- Backend membatasi URL ke domain TikTok, Instagram, YouTube, dan Pinterest serta hanya menerima HTTPS.
- Endpoint download dibatasi 12 permintaan per menit per IP secara default.
- Jangan membuka instance Cobalt ke publik tanpa rate limit, autentikasi/Turnstile, dan pembatasan resource.
- Download hanya konten yang kamu miliki atau yang memang diizinkan untuk disimpan. Hormati hak cipta dan ketentuan tiap platform.
- Cobalt dapat mengembalikan `local-processing` untuk beberapa jenis media; versi awal ini menampilkan tunnel yang tersedia tetapi belum menggabungkan file secara lokal.

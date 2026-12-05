# RagaTools — Toko Reseller Produk Digital

Toko online dengan pembayaran QRIS (bisa dibayar pakai DANA, OVO, GoPay, ShopeePay, m-banking)
dan **untung otomatis**: harga jual = harga modal + markup (default Rp1.000).

## Cara kerja

1. Pembeli pilih produk → isi WhatsApp & catatan → dapat QRIS dengan **nominal unik**
   (mis. Rp4.137 = harga Rp4.000 + kode unik 137), berlaku 10 menit.
2. Pembeli bayar → (opsional) klik "Konfirmasi via WhatsApp".
3. Kamu buka `/admin`, cocokkan nominal dengan mutasi QRIS → klik **Lunas**.
4. Pesan produk ke supplier (VipRezka) secara manual.
5. Klik **Selesai** & isi detail untuk pembeli → otomatis muncul di halaman pesanan pembeli.

Panel admin menampilkan omzet & **untung hari ini** (total dibayar − modal).

## Setup (± 15 menit)

### 1. Database (Supabase, gratis)
- Daftar di supabase.com → New project.
- SQL Editor → paste isi `supabase.sql` → Run.
- Project Settings → API → salin **Project URL** dan **service_role key**.

### 2. Upload ke GitHub
Buat repo baru, upload semua file di folder ini.

### 3. Deploy ke Vercel
- vercel.com → Add New Project → pilih repo tadi.
- Isi Environment Variables sesuai `.env.example`:
  - `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
  - `QRIS_STATIC` — teks QRIS statis milikmu (sama dengan yang dipakai di kasir QRIS-mu sekarang)
  - `ADMIN_PASSWORD` — password panjang & rahasia
  - `DEFAULT_MARKUP` — untung default, mis. `1000`
  - `NEXT_PUBLIC_ADMIN_WA` — nomor WA admin format `628xxx`
  - `NEXT_PUBLIC_STORE_NAME` — `RagaTools`
- Deploy.

### 4. Isi produk
Buka `https://domainmu/admin` → login → tab **Produk & Harga** → tambah produk
dengan harga modal dari supplier. Kosongkan kolom untung untuk pakai default, atau isi
angka lain per produk.

## Jalankan di komputer (opsional)
```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev                   # buka http://localhost:3000
```

## Struktur
```
app/page.js                 Katalog + form checkout
app/order/[id]/page.js      Halaman bayar QRIS + status pesanan
app/cek/page.js             Cek pesanan by nomor
app/admin/page.js           Panel admin (pesanan, produk, untung)
app/api/...                 API server
lib/qris.js                 Ubah QRIS statis → dinamis (nominal + CRC)
lib/db.js                   Helper Supabase
supabase.sql                Skema database
```

## Catatan keamanan
- `SUPABASE_SERVICE_KEY` & `ADMIN_PASSWORD` hanya ada di server — jangan ditaruh di kode/GitHub.
- Konfirmasi "Lunas" dilakukan manual karena QRIS statis tidak memberi notifikasi otomatis.
  Selalu cek mutasi asli, **jangan percaya screenshot bukti transfer** saja.
- Nomor pesanan berfungsi sebagai kunci untuk melihat detail pesanan — pembeli jangan membagikannya.

## Pengembangan berikutnya
- Ganti ke payment gateway (Midtrans/Xendit/Tripay) → status Lunas otomatis via webhook.
- Kalau supplier menyediakan API → pemesanan ke supplier juga otomatis.
- Notifikasi pesanan baru ke WhatsApp/Telegram admin.

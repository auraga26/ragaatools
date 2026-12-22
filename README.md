# JioSaavn API proxy (Vercel)

Starter serverless API untuk proyek pribadi. Ini adalah proxy tipis ke endpoint web JioSaavn; endpoint tidak resmi dapat berubah atau membatasi akses sewaktu-waktu.

## Deploy
1. Buat repository GitHub baru dan unggah seluruh isi folder ini.
2. Buka https://vercel.com/new, impor repository tersebut.
3. Framework preset: Other. Klik Deploy.
4. Setelah selesai, salin domain Vercel, misalnya `https://nama-proyek.vercel.app`.
5. Isi domain itu di kolom **Server Musik JioSaavn** pada panel admin website Anda.

## Tes
- `https://DOMAIN-ANDA.vercel.app/api/search?q=alan%20walker`
- `https://DOMAIN-ANDA.vercel.app/api/stream?id=SONG_ID`

## Catatan penting
- `/api/search` mengembalikan metadata hasil pencarian.
- `/api/stream` mengembalikan detail lagu dan hanya meneruskan URL media bila tersedia. Starter ini **tidak menjamin pemutaran full song**. Endpoint publik JioSaavn dapat berubah, dan URL audio mungkin terenkripsi, dibatasi, atau tidak diberikan.
- Website utama harus memang memanggil rute `/api/search` dan `/api/stream` dengan format respons yang sesuai. Bila website mengharapkan skema lain, perlu penyesuaian.
- Gunakan hanya konten yang boleh Anda akses dan putar. Hormati hak cipta, ketentuan layanan, serta batasan wilayah.

# Kopiria POS

Aplikasi kasir kafe dengan data PostgreSQL yang berjalan lokal.

## Teknologi

- Frontend: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Context API, Axios, dan Zod.
- Backend: Node.js, Express, TypeScript, JWT, bcryptjs, Zod, dan Prisma ORM.
- Database: PostgreSQL lokal.
- API: REST.

## Menjalankan aplikasi

1. Buat database PostgreSQL lokal bernama `kopiria_db`.
2. Salin `backend/.env.example` menjadi `backend/.env`, lalu sesuaikan akun PostgreSQL lokal dan `JWT_SECRET`.
3. Untuk QRIS, isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY` dengan kunci Sandbox Midtrans. Pastikan metode **Other QRIS** aktif di pengaturan Snap. Gunakan `MIDTRANS_IS_PRODUCTION=false` saat pengembangan.
   Saat backend dipasang di server publik, arahkan URL notifikasi Midtrans ke `/api/payments/notification` pada domain backend.
4. Di folder `backend`, jalankan `npm install`, lalu:

   ```text
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   npm run dev
   ```

5. Di terminal lain, masuk ke folder `frontend`, jalankan `npm install`, lalu `npm run dev`.
6. Buka alamat Vite yang ditampilkan di terminal.

Akun demo dibuat oleh seed:

- Admin: `admin` / `admin123`
- Kasir: `budi` / `kopiria123`

## Fitur

- Login dan pengelolaan menu.
- Pembuatan pesanan dari popup Dashboard dengan pembayaran tunai atau QRIS Midtrans Snap.
- Riwayat transaksi dengan pencarian, filter status/tanggal, detail pesanan, dan cetak ulang struk.
- Dashboard penjualan hari ini dan pengelolaan pesanan aktif.
- Laporan harian, mingguan, bulanan, dan rentang tanggal. Tombol **Unduh PDF** membuka dialog cetak browser; pilih **Save as PDF**.
- Pengaturan printer, pajak dan biaya layanan, pembayaran, serta password. Identitas kafe dan pesan kaki struk berasal dari konfigurasi aplikasi.

## Catatan penerusan obrolan Gemini

- Fokus Jumat adalah dashboard, laporan PDF, empat bagian pengaturan, dan README; pekerjaan itu diteruskan di project lokal ini.
- Chat Gemini menandai pembayaran dan transaksi hari Kamis selesai, tetapi berkas lokal untuk keduanya ternyata masih kosong. Riwayat transaksi sekarang membaca catatan transaksi yang dibuat bersama pesanan.
- Pembayaran QRIS menggunakan Midtrans Snap. Kunci Sandbox atau Production harus diisi sendiri di `backend/.env`; debit tidak tersedia untuk pesanan baru.
- Requirement stack tetap mengikuti tabel yang dilampirkan: React/Vite/TypeScript, Tailwind/shadcn, Context, Axios, Zod, Express/TypeScript, JWT/bcrypt, Prisma, PostgreSQL lokal, dan REST API.

## Struktur ringkas

```text
Kopiria/
├── backend/
│   ├── prisma/       # Skema, migrasi, dan data awal
│   └── src/          # API Express, dikelompokkan berdasarkan fungsi
├── docs/
│   ├── design/       # Gambar dan file sumber desain UI
│   └── reference/    # Dokumen referensi project
└── frontend/
    ├── public/       # Aset statis
    └── src/          # Halaman, komponen, state, dan akses API
```

Frontend dan backend memiliki dependensi serta perintah jalankan masing-masing.

API tersedia di `/api`; pemeriksaan server dan database ada di `/api/health`.

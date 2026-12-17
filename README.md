# uc_competition_recap

Dashboard web untuk merekap dan melaporkan hasil kompetisi/prestasi mahasiswa dari data
Excel (.xlsx), dengan perbandingan antar tahun ajaran (TA, TA-1, TA-2, TA-3), filter
multi-dimensi, insight otomatis, dan histori report.

## Struktur proyek

- `client/` — frontend React (Vite + Tailwind CSS v4 + Recharts + Framer Motion)
- `server/` — backend Express (upload & parsing file .xlsx, penyimpanan metadata report)
- `data/` — penyimpanan file .xlsx yang diupload dan `data.json` (metadata seluruh report)

## Menjalankan secara lokal

```bash
npm run install:all   # install dependency client & server
npm run dev            # menjalankan server (port 4000) & client dev server (port 5173) bersamaan
```

Buka `http://localhost:5173` saat development (proxy otomatis ke server di port 4000).

## Build untuk produksi

```bash
npm run build   # build frontend ke client/dist
npm start        # menjalankan server Express yang juga menyajikan hasil build client
```

Server berjalan di `http://localhost:4000` (dapat diubah lewat env `PORT`).

## Deploy ke VPS (domain sendiri)

```bash
sudo ./deploy.sh setup --domain uccomp.mychaelengeldcs.cloud   # sekali di awal
sudo ./deploy.sh update                                        # setiap ada perubahan baru
```

Script ini otomatis memasang Node.js, PM2, Nginx, dan sertifikat SSL (Let's Encrypt), lalu
menjalankan server agar selalu aktif (auto-restart & auto-start saat reboot). Lihat
`./deploy.sh --help` untuk opsi lengkap (port custom, kode autentikasi, lewati Nginx/SSL, dst).

## Autentikasi pembuatan report

Pembuatan report baru memerlukan kode autentikasi (default: `SAUCKEREN`, dapat diubah
lewat env `REPORT_AUTH_CODE` di server). Kode yang sama juga dipakai untuk Mode Admin di
Histori Report (mencentang report yang tampil di menu Dashboard Report, dan menghapus
report).

## Dashboard Report & Histori Report

- **Histori Report**: daftar semua report yang pernah dibuat. Mode Admin (perlu kode
  autentikasi) menampilkan checkbox untuk memilih report mana yang digabung ke Dashboard
  Report, serta tombol hapus permanen (menghapus entri + file .xlsx-nya).
- **Dashboard Report**: menu terpisah yang otomatis menggabungkan data dari seluruh report
  yang dicentang di Histori Report, lalu menampilkannya sebagai satu dashboard analitik.

## Format data Excel

Setiap file .xlsx yang diupload harus mengikuti kolom pada `data/template.xlsx`, dengan
baris pertama sebagai header. Baris dengan `Proposal No` yang sama dihitung sebagai satu
prestasi (baik individu maupun tim).

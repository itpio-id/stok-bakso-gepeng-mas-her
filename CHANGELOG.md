# Catatan Versi — Stok Bakso Gepeng Mas Her

## v0.1.2 — 23 Nov 2026
- Halaman publik `/privasi/` (Kebijakan Privasi), syarat publish login Google; tautan di halaman masuk.
- Google Cloud project `baksogepengmasher`: branding, domain itpio.id, status In production, OAuth client "Stok Mas Her Web".

## v0.1.1 — 23 Nov 2026
- Akun developer (jasawebcustom@gmail.com) dengan akses penuh (owner) dan **terkunci**: tidak bisa diubah, diturunkan, atau dinonaktifkan dari aplikasi oleh siapa pun. Hanya bisa diubah lewat Supabase SQL Editor.
- Halaman Staf menampilkan tanda 🔒 Terkunci.
- Pesan error yang lebih jelas untuk Gmail/nama item yang sudah terdaftar.
- Migrasi: `supabase/migrations/002_akun_developer_terkunci.sql`.

## v0.1.0 — 23 Nov 2026 (versi pertama)
- Login Google, akses berdasarkan Gmail yang didaftarkan owner (Owner, Supervisor, Staf Dapur, Staf Outlet).
- 3 lokasi: Dapur Utama, Putroagung, Mealhub. 19 item + batas minimum dari dashboard lama.
- Alur order: outlet order → minta ACC via WA → ACC/ubah/tolak → dapur kirim → outlet terima (selisih ditandai merah).
- Produksi dapur, sisa harian outlet (pemakaian otomatis, ganti hari jam 04.00), rusak/retur/tester, stok opname.
- Laporan: stok, mutasi, pengiriman, pemakaian, selisih & rusak, opname — ekspor gambar/PDF.
- Halaman Panduan (khusus owner), Pengaturan nomor WA, kelola staf & item.
- PWA: bisa dipasang di layar HP. Update data otomatis (realtime + tiap 60 detik).
- Skema database: `supabase/schema.sql` (sudah dijalankan di Supabase).

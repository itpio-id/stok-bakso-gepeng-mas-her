# Catatan Versi — Stok Bakso Gepeng Mas Her

## v0.1.0 — 23 Nov 2026 (versi pertama)
- Login Google, akses berdasarkan Gmail yang didaftarkan owner (Owner, Supervisor, Staf Dapur, Staf Outlet).
- 3 lokasi: Dapur Utama, Putroagung, Mealhub. 19 item + batas minimum dari dashboard lama.
- Alur order: outlet order → minta ACC via WA → ACC/ubah/tolak → dapur kirim → outlet terima (selisih ditandai merah).
- Produksi dapur, sisa harian outlet (pemakaian otomatis, ganti hari jam 04.00), rusak/retur/tester, stok opname.
- Laporan: stok, mutasi, pengiriman, pemakaian, selisih & rusak, opname — ekspor gambar/PDF.
- Halaman Panduan (khusus owner), Pengaturan nomor WA, kelola staf & item.
- PWA: bisa dipasang di layar HP. Update data otomatis (realtime + tiap 60 detik).
- Skema database: `supabase/schema.sql` (sudah dijalankan di Supabase).

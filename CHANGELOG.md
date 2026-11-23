# Catatan Versi — Stok Bakso Gepeng Mas Her

## v0.3.1 — 23 Nov 2026 — Form input lebih ringkas
- Semua form input (Produksi, Buat Order, Sisa Harian, Rusak/Retur/Tester, Stok Opname) memakai tata letak baru:
  - Laptop: daftar barang di kiri (2–3 kolom), panel kanan berisi lokasi/tanggal/catatan, ringkasan seperti struk, dan tombol simpan yang menempel.
  - HP: barang tersusun 2 kolom, tombol simpan menempel di bawah layar (tidak perlu scroll ke paling bawah), plus hitungan "x/19 diisi".
  - Tekan Enter untuk pindah ke kotak berikutnya; angka otomatis terpilih saat kotak disentuh.
- Info stok selalu menyebut lokasinya. Di Buat Order tampil stok outlet **dan** stok dapur, misalnya "Stok Putroagung 0 · Dapur 5". Sebelumnya hanya "Stok sistem" (stok outlet) sehingga terlihat 0 padahal stok dapur ada. Angka ikut berubah otomatis saat ada input baru.
- Stok Opname: kotak kuning + kolom alasan muncul otomatis untuk barang yang selisih; ringkasan koreksi per barang.
- Menu bawah "Menu" diganti nama menjadi **"Lainnya"** (halaman semua fitur & pengaturan).

## v0.3.0 — 23 Nov 2026 — Flowchart Panduan & laporan gaya dokumen
- Panduan: bagian baru **Alur kerja bergambar**: peta alur barang (Dapur → Putroagung/Mealhub) dengan titik bergerak, dan 5 flowchart beranimasi (Order, Harian Outlet, Dapur, Opname, Akses Staf). Langkah menyala bergantian, bisa dijeda/diketuk, warna per peran, efek ke stok (+/−), cabang "Ditolak". Animasi berhenti saat tidak terlihat dan mengikuti pengaturan "kurangi gerakan".
- Laporan: tampilan dokumen resmi seperti kartu stok cetak. Ada judul besar di tengah, kop usaha dengan garis ganda, info periode/lokasi/dicetak/oleh, tabel bergaris penuh dengan kolom No, baris JUMLAH, dan kolom tanda tangan (Dibuat/Diperiksa/Mengetahui).
- **Kartu Stok Barang** baru: pilih 1 lokasi + 1 barang di tab Mutasi untuk melihat saldo awal, masuk, keluar, saldo berjalan, dan saldo akhir.
- Simpan Gambar & Simpan PDF sekarang **hitam-putih**. Gambar dibuat selebar kertas A4 walau dari HP; PDF A4 dengan header tabel berulang tiap halaman.
- Laporan mengambil semua baris (tidak terpotong batas 1.000 baris Supabase) untuk kartu stok, pengiriman, pemakaian, selisih.
- Perbaikan: peringatan hydration karena ekstensi browser menambah atribut di `<body>` (mis. `data-atm-ext-installed`).

## v0.2.0 — 23 Nov 2026 — Tata letak baru (warna tetap)
- Susunan tampilan mengikuti pola aplikasi kasir modern (referensi struktur: kasirpintar.co.id), warna hitam/merah/kuning/krem tidak diubah.
- Beranda: kartu sapaan + ringkasan angka (order menunggu, siap kirim, dalam perjalanan, stok menipis, belum lapor), grid menu ikon 4 kolom dengan badge jumlah, kartu stok menipis.
- Layar lebar (laptop/tablet): menu horizontal di header, judul halaman, konten lebih lebar; menu bawah hanya di HP.
- Kartu fitur (ikon dalam kotak lembut, judul, deskripsi, "Buka →"), tombol berbentuk pil, daftar order jadi kartu grid.
- Perbaikan: elemen <p> bersarang di kolom tanggal (hydration error).
- Mode demo khusus development (`/?demo=owner|dapur|outlet`) untuk cek tampilan tanpa login; tidak aktif di versi online.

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

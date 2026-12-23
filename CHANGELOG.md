# Catatan Versi — Stok Bakso Gepeng Mas Her

## v0.7.1 — 23 Des 2026 — Kredit itpio.id terbaca mesin pencari & AI
- Link "apps made by itpio.id" langsung ke https://www.itpio.id/ (tanpa redirect, tanpa `noreferrer`) dan ikut tampil di layar muat, sehingga ada di HTML semua halaman aplikasi.
- Data terstruktur JSON-LD `WebApplication` dengan `creator` ITPIO (`https://www.itpio.id/#business`), meta author/creator, dan canonical tiap halaman.
- `robots.txt` dan `sitemap.xml` baru (halaman masuk & Kebijakan Privasi).

## v0.7.0 — 24 Nov 2026 — ACC langsung ke WA masing-masing owner
- Nomor WA tujuan ACC sekarang **per owner**. Dulu hanya satu nomor bersama (yang terisi nomor developer).
- Di detail order yang menunggu ACC muncul tombol **💬 WA {nama owner}** untuk setiap owner yang sudah mengisi nomor, plus tombol email kalau diisi.
- Popup wajib setelah login muncul untuk tiap owner sampai nomor WA-nya sendiri tersimpan. Akun developer (terkunci) tidak diminta.
- Nomor bersama lama (`owner_wa`) tidak dipakai lagi.

## v0.6.3 — 23 Nov 2026 — Skrip kosongkan data transaksi
- Skrip baru `supabase/tools/reset_data_transaksi.sql` untuk menghapus semua data uji coba (order, kiriman, produksi, sisa harian, opname, mutasi stok) dan mulai dari nol. Staf, lokasi, daftar barang, stok minimum, dan pengaturan WA tetap disimpan. Panduan di SETUP.md.

## v0.6.2 — 23 Nov 2026 — Panah dropdown lebih jelas
- Panah di dropdown (filter Order, pilihan tab Laporan, alur kerja di Panduan) diganti panah tebal yang lebih besar dalam lingkaran, supaya jelas terlihat bisa diketuk di HP.

## v0.6.1 — 23 Nov 2026 — Panduan tanpa hal teknis
- Panduan owner: bagian "Teknis" (hosting, database, subdomain, backup) dihapus dan diganti **Bantuan** berisi alamat aplikasi dan cara pasang di HP. Petunjuk backup data pindah ke SETUP.md (catatan pengembang).

## v0.6.0 — 23 Nov 2026 — Domain baru, popup pengaturan wajib, menu tanpa geser
- Alamat aplikasi: **https://stokbakgepmasher.itpio.id** (Panduan, Kebijakan Privasi, kaki laporan, dan SETUP ikut diperbarui).
- **Popup wajib untuk owner** setelah login, selama nomor WhatsApp owner belum tersimpan. Popup tidak bisa ditutup sebelum pengaturan disimpan, dan tidak muncul lagi setelah tersimpan. Nomor WA wajib, email opsional.
- Pilihan tab yang dulu digeser ke samping (Laporan, alur kerja di Panduan) sekarang otomatis menjadi **dropdown di layar HP**. Di laptop tetap berupa tombol yang turun ke baris berikutnya bila tidak muat.
- Nomor versi aplikasi tampil di bawah setiap halaman ("apps made by itpio.id · v0.6.0") agar mudah dicocokkan saat ada revisi.

## v0.5.0 — 23 Nov 2026 — Logo asli, header & form lebih rapi
- **Ikon aplikasi & logo** memakai logo asli Bakso Gepeng Mas Her (ikon layar HP, ikon iPhone, favicon, logo di header & halaman masuk).
- Form input (Buat Order, Produksi, Sisa Harian, Rusak/Retur, Stok Opname): **tanggal & jam** tampil sebaris dengan judul halaman. Owner mengetuk tanggal ✎ untuk mengganti (input terlewat); tanggal mundur ditandai kuning.
- Buat Order: jenis order (Minta/Kirim barang) digabung dalam satu kartu dengan pilihan **Dari → Ke**; kalimat penjelasan panjang dihapus.
- Daftar Order: filter status jadi **dropdown** (tidak perlu geser ke samping).
- Header: untuk owner, nama tampil sebagai **tombol bulat merah** menuju Akun Saya & Pengaturan. Untuk staf hanya nama & jabatan (tidak bisa diklik); tombol **Keluar dari akun** pindah ke bawah Beranda.
- Teks **"apps made by itpio.id"** di setiap halaman (termasuk Akun Saya, halaman masuk, dan Kebijakan Privasi).
- Bulatan "N" (indikator mode pengembangan Next.js) dimatikan. Bulatan ini memang tidak muncul di versi online.

## v0.4.0 — 23 Nov 2026 — Order Pengirim → Penerima, menu lebih ringkas
**Perlu migrasi database:** jalankan [`supabase/migrations/003_order_pengirim_penerima.sql`](supabase/migrations/003_order_pengirim_penerima.sql) di Supabase SQL Editor **sebelum** memakai versi ini.

- **Order punya rute jelas: Dari (pengirim) → Ke (penerima).** Ada dua jenis:
  - **Minta barang**: outlet meminta ke Dapur *atau ke outlet lain* (Putroagung ↔ Mealhub). Alurnya Menunggu ACC → Di-ACC → staf lokasi pengirim mengirim → penerima menekan Diterima.
  - **Kirim barang**: Dapur (atau outlet) langsung mengirim stok ke outlet tanpa menunggu permintaan. Stok pengirim berkurang saat disimpan, penerima tinggal konfirmasi.
- Buat Order: kartu rute hitam "Dari → Ke" dan penjelasan siapa melakukan apa. Tiap barang menampilkan stok **Dapur · Putroagung · Mealhub** supaya tahu mintanya ke mana. Kotak kuning muncul bila jumlah melebihi stok pengirim.
- Daftar & detail order menampilkan rute, jenis, dan keterangan "Anda mengirim / Anda menerima". Tombol menjadi "Kirim dari …" / "Diterima di …". Pesan WA berisi rute.
- Hak akses: pengiriman dilakukan staf lokasi pengirim (bukan selalu dapur); pengirim baru melihat permintaan setelah di-ACC.
- Navigasi owner/supervisor: **Beranda · Order · Produksi · Laporan**. Menu "Lainnya" dan "Stok" dihapus (posisi stok ada di Laporan).
- Beranda: grid Menu hanya berisi fitur yang **tidak ada** di menu atas/bawah (Buat Order, Sisa Harian, Rusak/Retur, Stok Opname, Staf & Akses, Item & Minimum). Ikon Panduan diganti Item & Minimum.
- **Akun Saya** (khusus owner): Pengaturan nomor WhatsApp **dan email** tujuan ACC, serta tautan Panduan. Halaman Pengaturan terpisah dihapus.
- Detail order: tombol "Minta ACC via Email" bila email owner diisi.
- Perbaikan: filter daftar order kadang menampilkan hasil filter sebelumnya (balapan permintaan data).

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

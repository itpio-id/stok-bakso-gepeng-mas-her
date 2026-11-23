-- =====================================================================
--  RESET DATA TRANSAKSI — Stok Bakso Gepeng Mas Her
--  Mengosongkan SEMUA catatan stok untuk mulai dari nol (misalnya setelah masa uji coba).
--
--  DIHAPUS:   order + rinciannya, kiriman, produksi, pemakaian, rusak/retur/tester,
--             sisa harian, opname, dan semua mutasi stok (stok semua barang jadi 0).
--             Nomor order mulai lagi dari #1.
--  DISIMPAN:  staf & owner (akun login), lokasi (Dapur Utama, Putroagung, Mealhub),
--             daftar barang + satuan, stok minimum per lokasi,
--             pengaturan (nomor WA & email owner).
--
--  TIDAK BISA DIBATALKAN. Backup dulu (lihat SETUP.md → "Backup data").
--  Cara pakai: Supabase → SQL Editor → New query → tempel SELURUH file ini → Run.
--  File ini sengaja TIDAK ada di folder migrations/ agar tidak ikut terjalankan.
-- =====================================================================

begin;

-- Semua tabel transaksi dikosongkan sekaligus. RESTART IDENTITY = nomor urut (order #, opname #) mulai dari 1.
truncate table
  transactions,
  order_lines,
  orders,
  opname_lines,
  opnames,
  daily_counts
restart identity;

commit;

-- Hasil: semua baris harus 0 untuk transaksi, dan data utama tetap ada.
select 'transaksi (mutasi stok)' as tabel, count(*) as jumlah from transactions
union all select 'order', count(*) from orders
union all select 'rincian order', count(*) from order_lines
union all select 'opname', count(*) from opnames
union all select 'sisa harian', count(*) from daily_counts
union all select '— DISIMPAN: staf', count(*) from staff
union all select '— DISIMPAN: lokasi', count(*) from locations
union all select '— DISIMPAN: barang', count(*) from items
union all select '— DISIMPAN: stok minimum', count(*) from item_minimums
union all select '— DISIMPAN: pengaturan', count(*) from settings;

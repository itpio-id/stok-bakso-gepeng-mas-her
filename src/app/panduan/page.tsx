"use client";

import { Page } from "@/components/Shell";

export default function PanduanPage() {
  return (
    <Page title="Panduan" roles={["owner"]} back="/menu/">
      <p className="text-sm text-muted">
        Halaman ini hanya bisa dilihat Owner. Pakai bagian 1 untuk melatih staf baru.
      </p>

      <H>1. Cara pakai per peran</H>

      <Sec title="🏪 Staf Outlet (Putroagung / Mealhub)">
        <Steps
          items={[
            <><b>Buat order</b>: Beranda → <i>Buat Order</i> → isi jumlah yang diminta → <i>Kirim Order</i>.</>,
            <>Tekan <b>💬 Minta ACC via WhatsApp</b>. WA terbuka berisi rincian order dan link. Kirim ke owner.</>,
            <>Tunggu status berubah jadi <i>Di-ACC</i> lalu <i>Dikirim</i>. Halaman update sendiri, tidak perlu refresh.</>,
            <>Saat barang datang: buka order → <b>📦 Diterima</b> → hitung barang, ketik jumlah sebenarnya → <i>Diterima</i>. Kalau beda dengan kiriman, baris jadi merah dan tercatat sebagai selisih.</>,
            <><b>Setiap tutup</b>: menu <i>Sisa</i> → hitung sisa fisik semua item (habis = 0) → <i>Simpan</i>. Batas jam 04.00 pagi. Kalau lupa, owner melihat tanda merah “belum lapor”.</>,
            <>Ada bakso basi / tester / retur? Menu <i>Rusak</i> → pilih jenis → isi jumlah & keterangan.</>,
          ]}
        />
      </Sec>

      <Sec title="🍲 Staf Dapur">
        <Steps
          items={[
            <>Setiap selesai masak: <b>Produksi</b> → isi jumlah per item → <i>Simpan</i>. Stok dapur bertambah.</>,
            <>Menu <b>Kirim</b> menampilkan order yang sudah di-ACC. Buka order → <b>🚚 Kirim Sekarang</b> → ketik jumlah yang benar-benar dimasukkan ke kiriman → <i>Kirim</i>. Stok dapur berkurang.</>,
            <>Order yang belum di-ACC tidak muncul dan tidak bisa dikirim.</>,
            <>Barang rusak di dapur: menu <i>Rusak</i>.</>,
          ]}
        />
      </Sec>

      <Sec title="👔 Supervisor (Herdy, Dini)">
        <Steps
          items={[
            <>Bisa semua yang dilakukan dapur & outlet, untuk lokasi mana pun.</>,
            <><b>ACC order</b>: buka link dari WA atau Beranda → <i>ACC Order</i> → periksa → <i>✅ ACC / Ubah</i> (boleh ubah jumlah) atau <i>Tolak</i> dengan alasan.</>,
            <><b>Stok Opname</b>: hitung fisik, ketik angkanya, isi alasan kalau selisih.</>,
            <>Melihat semua <b>Laporan</b>. Tidak bisa mengatur staf dan item.</>,
          ]}
        />
      </Sec>

      <H>2. Tugas Owner</H>

      <Sec title="👥 Menambah / menonaktifkan staf">
        <Steps
          items={[
            <>Menu → <b>Staf & Akses</b> → <i>+ Tambah Staf</i>.</>,
            <>Isi <b>Gmail</b> staf (harus sama persis dengan yang dipakai di HP-nya), nama, peran, dan outlet.</>,
            <>Staf membuka <b>baksogepeng.itpio.id</b> → <i>Masuk dengan Google</i> → pilih Gmail tersebut. Selesai, tanpa password.</>,
            <>Staf keluar kerja: buka namanya → hilangkan centang <b>Aktif</b>. Dia langsung tidak bisa masuk, riwayat inputnya tetap tersimpan.</>,
            <>Pindah outlet / naik jabatan: ubah peran/outlet di tempat yang sama.</>,
          ]}
        />
      </Sec>

      <Sec title="🥣 Item & batas minimum">
        <Steps
          items={[
            <>Menu → <b>Item & Minimum</b> → ketuk item.</>,
            <>Atur batas minimum per lokasi. Stok di bawah angka ini muncul <span className="text-brand font-bold">merah</span> di Beranda & Stok. 0 = tanpa peringatan.</>,
            <>Item baru: <i>+ Tambah Item</i>. Item yang tidak dipakai lagi: matikan <i>Aktif</i> (jangan dihapus agar riwayat aman).</>,
            <>Satuan dibuat tetap per item (Bihun = Bal, lainnya Pcs) supaya tidak tercampur.</>,
          ]}
        />
      </Sec>

      <Sec title="✅ ACC order & order mendesak">
        <Steps
          items={[
            <>Pesan WA dari outlet berisi link. Ketuk link → login Google (hanya sekali, tersimpan ±30 hari) → <i>ACC</i>.</>,
            <>Order mendesak: Owner bisa <i>Buat Order</i> sendiri dan centang <b>Langsung ACC</b>.</>,
            <>Atur nomor WA tujuan di Menu → <b>Pengaturan</b>.</>,
          ]}
        />
      </Sec>

      <Sec title="🔍 Stok opname & koreksi">
        <Steps
          items={[
            <>Angka stok <b>tidak bisa diketik langsung</b>. Semua koreksi lewat <i>Stok Opname</i>.</>,
            <><b>Hari pertama pakai aplikasi</b>: opname serentak di Dapur, Putroagung, Mealhub. Catatan: “opname awal”.</>,
            <>Sistem menghitung selisih (fisik − sistem) dan mencatat nama + alasan. Lihat di Laporan → Opname.</>,
            <>Disarankan opname rutin seminggu sekali.</>,
          ]}
        />
      </Sec>

      <Sec title="📅 Tanggal & input terlewat">
        <Steps
          items={[
            <>Hari berganti jam <b>04.00 pagi</b>, jadi input jam 01.00 tetap masuk hari sebelumnya.</>,
            <>Hanya Owner yang bisa mengganti tanggal (muncul kolom <i>Tanggal</i> di form). Pakai untuk mengisi sisa harian outlet yang lupa lapor.</>,
          ]}
        />
      </Sec>

      <Sec title="📊 Membaca laporan">
        <Steps
          items={[
            <><b>Stok</b>: posisi stok terkini 3 lokasi.</>,
            <><b>Mutasi</b>: semua pergerakan, bisa disaring lokasi, item, jenis, staf.</>,
            <><b>Pengiriman</b>: total kiriman dapur ke tiap outlet per hari/minggu/bulan.</>,
            <><b>Pemakaian</b>: barang terpakai/terjual tiap outlet (dari laporan sisa).</>,
            <><b>Selisih & Rusak</b>: kiriman yang jumlahnya beda + barang rusak/retur/tester.</>,
            <><b>Opname</b>: riwayat koreksi stok.</>,
            <>Tombol <i>Simpan Gambar</i> (bisa langsung dibagikan ke WA) dan <i>Simpan PDF</i>. Sengaja tidak ada Excel agar angka tidak bisa diubah.</>,
          ]}
        />
      </Sec>

      <H>3. Teknis</H>

      <Sec title="🌐 Alamat & hosting">
        <Steps
          items={[
            <>Aplikasi: <b>https://baksogepeng.itpio.id</b> (Cloudflare, gratis).</>,
            <>Database: <b>Supabase</b> (gratis). Login staf lewat Google.</>,
            <>Subdomain diatur di Cloudflare → domain itpio.id → <i>Workers & Pages</i> → proyek → <i>Custom domains</i>.</>,
            <>Pasang di HP: Chrome ⋮ → <i>Tambahkan ke layar utama</i> (iPhone: Safari → Bagikan → <i>Tambah ke Layar Utama</i>).</>,
          ]}
        />
      </Sec>

      <Sec title="💾 Backup data">
        <Steps
          items={[
            <>Paket gratis Supabase tidak menyimpan backup harian yang bisa diunduh, jadi lakukan backup manual <b>sebulan sekali</b>.</>,
            <>Buka supabase.com → proyek → <i>Table Editor</i> → pilih tabel (transactions, orders, order_lines, daily_counts, opnames, opname_lines, staff, items) → <i>Export → CSV</i>. Simpan di Google Drive.</>,
            <>Catatan: proyek Supabase gratis akan <b>dijeda</b> kalau tidak ada aktivitas 7 hari. Selama aplikasi dipakai setiap hari, aman.</>,
          ]}
        />
      </Sec>

      <Sec title="🆘 Kalau aplikasi error">
        <Steps
          items={[
            <>Cek internet HP. Tutup aplikasi lalu buka lagi.</>,
            <>Muncul “Akun belum terdaftar”: pastikan Gmail staf sudah ditambahkan & aktif di menu Staf.</>,
            <>Muncul “Sesi login habis”: Akun → Keluar → masuk lagi.</>,
            <>Data tidak muncul / halaman putih / masalah lain: <b>hubungi itpio.id</b> dan kirim screenshot layarnya beserta jam kejadian.</>,
          ]}
        />
      </Sec>
    </Page>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-black text-brand pt-2">{children}</h2>;
}

function Sec({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="rounded-2xl bg-white border border-line group">
      <summary className="px-4 py-3 font-bold cursor-pointer list-none flex justify-between items-center">
        {title}
        <span className="text-muted group-open:rotate-90 transition">›</span>
      </summary>
      <div className="px-4 pb-4 text-sm">{children}</div>
    </details>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="list-decimal pl-5 space-y-2">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ol>
  );
}

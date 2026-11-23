"use client";

import { useState } from "react";
import { Flowchart, StockMap, type FlowStep } from "@/components/Flowchart";
import { Page } from "@/components/Shell";

export default function PanduanPage() {
  return (
    <Page title="Panduan" roles={["owner"]} back="/menu/">
      <p className="text-sm text-muted">
        Halaman ini hanya bisa dilihat Owner. Pakai bagian 1 untuk melatih staf baru.
      </p>

      <H>Alur kerja bergambar</H>
      <StockMap />
      <Workflows />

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

/* ---------------- Alur kerja (flowchart) ---------------- */
const FLOWS: { id: string; label: string; title: string; sub: string; steps: FlowStep[] }[] = [
  {
    id: "order",
    label: "🧾 Order",
    title: "Alur order outlet → dapur",
    sub: "Dari permintaan barang sampai barang diterima di outlet",
    steps: [
      { lane: "outlet", icon: "🧾", title: "Buat order", desc: <>Beranda → <i>Buat Order</i> → isi jumlah per item → <i>Kirim Order</i>.</>, effect: { text: "Status: Menunggu ACC", tone: "info" } },
      { lane: "outlet", icon: "💬", title: "Minta ACC lewat WhatsApp", desc: <>Tekan <b>Minta ACC via WhatsApp</b>. Pesan berisi rincian + link order terkirim ke owner.</> },
      {
        lane: "boss",
        icon: "✅",
        title: "Periksa & ACC",
        desc: <>Buka link → periksa jumlah (boleh diubah) → <b>ACC</b>.</>,
        effect: { text: "Status: Di-ACC", tone: "info" },
        branch: { label: "Ditolak", text: "Isi alasan. Order selesai, outlet melihat alasannya. Stok tidak berubah." },
      },
      { lane: "dapur", icon: "🚚", title: "Kirim barang", desc: <>Menu <b>Kirim</b> → buka order → ketik jumlah yang benar-benar dimasukkan → <b>Kirim</b>.</>, effect: { text: "Stok dapur −", tone: "minus" } },
      { lane: "outlet", icon: "📦", title: "Terima & hitung", desc: <>Buka order → <b>Diterima</b> → ketik jumlah yang datang.</>, effect: { text: "Stok outlet +", tone: "plus" } },
      { lane: "sistem", icon: "⚖️", title: "Cek selisih otomatis", desc: <>Kalau jumlah terima ≠ kirim, baris jadi merah dan masuk <b>Laporan → Selisih</b>.</> },
    ],
  },
  {
    id: "harian",
    label: "🏪 Harian Outlet",
    title: "Satu hari di outlet",
    sub: "Rutinitas staf outlet dari buka sampai tutup",
    steps: [
      { lane: "outlet", icon: "🔓", title: "Buka outlet", desc: <>Cek Beranda: ada order <i>Dalam perjalanan</i>? Siapkan untuk diterima.</> },
      { lane: "outlet", icon: "📦", title: "Terima kiriman", desc: <>Hitung barang yang datang lalu konfirmasi <b>Diterima</b>.</>, effect: { text: "Stok outlet +", tone: "plus" } },
      { lane: "outlet", icon: "🗑️", title: "Catat rusak / tester / retur", desc: <>Kapan saja ada barang basi, dicoba, atau dikembalikan: menu <b>Rusak</b>.</>, effect: { text: "Stok outlet −", tone: "minus" } },
      { lane: "outlet", icon: "📝", title: "Tutup: isi Sisa Harian", desc: <>Hitung sisa fisik semua item (habis = 0) → <b>Simpan</b>. Paling lambat jam <b>04.00</b>.</> },
      { lane: "sistem", icon: "📊", title: "Pemakaian dihitung otomatis", desc: <>Stok sistem − sisa fisik = barang terpakai/terjual hari itu. Muncul di <b>Laporan → Pemakaian</b>.</>, effect: { text: "Stok = sisa fisik", tone: "info" } },
    ],
  },
  {
    id: "dapur",
    label: "🍲 Dapur",
    title: "Alur kerja dapur",
    sub: "Produksi dan pengiriman ke outlet",
    steps: [
      { lane: "dapur", icon: "🍲", title: "Catat produksi", desc: <>Setiap selesai masak: <b>Produksi</b> → isi jumlah → <b>Simpan</b>.</>, effect: { text: "Stok dapur +", tone: "plus" } },
      { lane: "sistem", icon: "🔔", title: "Pantau stok minimum", desc: <>Item di bawah batas minimum tampil <b className="text-brand">merah</b> di Beranda. Jadi patokan produksi berikutnya.</> },
      { lane: "boss", icon: "✅", title: "Tunggu order di-ACC", desc: <>Order yang belum di-ACC tidak muncul di menu Kirim.</> },
      { lane: "dapur", icon: "🚚", title: "Kirim ke outlet", desc: <>Ketik jumlah yang benar-benar dikirim → <b>Kirim</b>.</>, effect: { text: "Stok dapur −", tone: "minus" } },
      { lane: "dapur", icon: "🗑️", title: "Barang rusak di dapur", desc: <>Catat di menu <b>Rusak</b> supaya stok tetap cocok.</>, effect: { text: "Stok dapur −", tone: "minus" } },
    ],
  },
  {
    id: "opname",
    label: "🔍 Opname",
    title: "Koreksi stok (stok opname)",
    sub: "Angka stok tidak bisa diketik langsung, semua lewat opname",
    steps: [
      { lane: "boss", icon: "🔍", title: "Hitung fisik", desc: <>Hitung semua barang di satu lokasi (Dapur / Putroagung / Mealhub).</> },
      { lane: "boss", icon: "⌨️", title: "Isi Stok Opname", desc: <>Menu <b>Opname</b> → pilih lokasi → ketik jumlah fisik. Stok sistem tampil sebagai pembanding.</> },
      { lane: "boss", icon: "✍️", title: "Isi alasan selisih", desc: <>Wajib diisi bila fisik ≠ sistem, mis. “salah hitung kemarin”.</> },
      { lane: "sistem", icon: "⚖️", title: "Stok dikoreksi & dicatat", desc: <>Stok menjadi sama dengan fisik. Nama, jam, dan alasan tersimpan di <b>Laporan → Opname</b>.</>, effect: { text: "Stok = fisik", tone: "info" } },
    ],
  },
  {
    id: "akses",
    label: "👥 Akses Staf",
    title: "Staf baru sampai bisa masuk",
    sub: "Tanpa password, cukup Gmail",
    steps: [
      { lane: "boss", icon: "👥", title: "Owner daftarkan Gmail", desc: <>Menu → <b>Staf & Akses</b> → <i>+ Tambah Staf</i> → isi Gmail, nama, peran, outlet.</> },
      { lane: "outlet", icon: "📱", title: "Staf buka aplikasi", desc: <>Buka <b>baksogepeng.itpio.id</b> → <i>Masuk dengan Google</i> → pilih Gmail yang didaftarkan.</> },
      { lane: "sistem", icon: "🛡️", title: "Menu sesuai peran", desc: <>Outlet hanya melihat outletnya, dapur hanya dapur. Owner & supervisor melihat semua.</> },
      { lane: "boss", icon: "🚫", title: "Staf keluar kerja", desc: <>Hilangkan centang <b>Aktif</b>. Langsung tidak bisa masuk, riwayat input tetap aman.</> },
    ],
  },
];

function Workflows() {
  const [id, setId] = useState(FLOWS[0].id);
  const f = FLOWS.find((x) => x.id === id)!;
  return (
    <>
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1" role="tablist" aria-label="Pilih alur kerja">
        {FLOWS.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === id}
            onClick={() => setId(x.id)}
            className={`whitespace-nowrap min-h-11 px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
              x.id === id ? "bg-brand text-white border-brand" : "bg-white border-line hover:bg-cream"
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <Flowchart key={f.id} title={f.title} sub={f.sub} steps={f.steps} />
    </>
  );
}

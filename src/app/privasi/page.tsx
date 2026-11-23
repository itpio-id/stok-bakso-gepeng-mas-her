import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MadeBy } from "@/components/MadeBy";

export const metadata = { title: "Kebijakan Privasi – Stok Bakso Gepeng Mas Her" };

export default function PrivasiPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-4 text-sm leading-relaxed">
      <div className="flex items-center gap-3">
        <Logo size={48} />
        <h1 className="text-xl font-black">Kebijakan Privasi</h1>
      </div>
      <p>
        Aplikasi <b>Stok Bakso Gepeng Mas Her</b> (stokbakgepmasher.itpio.id) adalah aplikasi internal untuk mencatat stok bahan di Dapur Utama dan outlet
        Bakso Gepeng Mas Her, Surabaya. Aplikasi ini hanya bisa dipakai oleh staf yang didaftarkan oleh owner.
      </p>
      <h2 className="font-bold text-base">Data yang kami gunakan</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>Saat login dengan Google, kami hanya menerima <b>alamat email dan nama</b> akun Google Anda untuk mencocokkan dengan daftar staf.</li>
        <li>Kami tidak mengakses Gmail, kontak, Drive, atau data Google lainnya.</li>
        <li>Setiap input stok (produksi, order, kiriman, sisa, opname) dicatat bersama nama staf dan waktunya.</li>
      </ul>
      <h2 className="font-bold text-base">Penyimpanan & pembagian</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>Data disimpan di layanan database Supabase dan hanya dapat dilihat oleh staf sesuai hak aksesnya.</li>
        <li>Data tidak dijual atau dibagikan kepada pihak lain.</li>
        <li>Staf yang berhenti bekerja dinonaktifkan; riwayat inputnya tetap disimpan untuk keperluan pembukuan.</li>
      </ul>
      <h2 className="font-bold text-base">Kontak</h2>
      <p>Pertanyaan atau permintaan penghapusan data: hubungi pengelola aplikasi melalui itpio.id.</p>
      <p className="text-muted">Terakhir diperbarui: 23 November 2026</p>
      <Link href="/login/" className="underline">
        Kembali ke halaman masuk
      </Link>
      <MadeBy className="pt-6" />
    </div>
  );
}

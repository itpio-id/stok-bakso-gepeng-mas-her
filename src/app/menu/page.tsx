"use client";

import { Page } from "@/components/Shell";
import { Card, MenuGrid, MenuIcon, SectionTitle, Tile } from "@/components/ui";
import { useApp } from "@/lib/app-context";

export default function MenuPage() {
  return (
    <Page title="Menu Lainnya" roles={["owner", "supervisor"]} wide>
      <Grid />
    </Page>
  );
}

function Grid() {
  const { me } = useApp();
  const owner = me!.role === "owner";
  return (
    <>
      <p className="text-sm text-muted">
        Semua fitur aplikasi ada di sini, termasuk yang tidak muat di menu bawah: Produksi, Sisa Harian, Rusak, Opname
        {owner ? ", serta pengaturan staf, barang, nomor WA, dan Panduan" : ""}.
      </p>
      <SectionTitle title="Input" sub="Catat pergerakan barang" />
      <Card className="py-5">
        <MenuGrid>
          <MenuIcon href="/produksi/" icon="🍲" label="Produksi" />
          <MenuIcon href="/order/baru/" icon="🧾" label="Buat Order" />
          <MenuIcon href="/order/" icon="🚚" label="Order & Kirim" />
          <MenuIcon href="/sisa/" icon="📝" label="Sisa Harian" />
          <MenuIcon href="/rusak/" icon="🗑️" label="Rusak / Retur" />
          <MenuIcon href="/opname/" icon="🔍" label="Opname" />
          <MenuIcon href="/stok/" icon="📊" label="Stok" />
          <MenuIcon href="/laporan/" icon="📈" label="Laporan" />
        </MenuGrid>
      </Card>
      {owner && (
        <>
          <SectionTitle title="Khusus Owner" sub="Pengaturan akses dan data master" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile href="/admin/staf/" icon="👥" label="Staf & Akses" sub="Tambah atau nonaktifkan Gmail staf" />
            <Tile href="/admin/item/" icon="🥣" label="Item & Minimum" sub="Daftar bahan dan batas stok" />
            <Tile href="/admin/pengaturan/" icon="⚙️" label="Pengaturan" sub="Nomor WA untuk ACC order" />
            <Tile href="/panduan/" icon="📖" label="Panduan" sub="Tutorial pemakaian aplikasi" tone="red" />
          </div>
        </>
      )}
    </>
  );
}

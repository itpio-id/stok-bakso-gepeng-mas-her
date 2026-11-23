"use client";

import { Page } from "@/components/Shell";
import { Tile } from "@/components/ui";
import { useApp } from "@/lib/app-context";

export default function MenuPage() {
  return (
    <Page title="Menu" roles={["owner", "supervisor"]}>
      <Grid />
    </Page>
  );
}

function Grid() {
  const { me } = useApp();
  const owner = me!.role === "owner";
  return (
    <>
      <h2 className="font-bold">Input</h2>
      <div className="grid grid-cols-2 gap-3">
        <Tile href="/produksi/" icon="🍲" label="Produksi Dapur" />
        <Tile href="/order/baru/" icon="🧾" label="Buat Order" />
        <Tile href="/sisa/" icon="📝" label="Sisa Harian Outlet" />
        <Tile href="/rusak/" icon="🗑️" label="Rusak / Retur / Tester" />
        <Tile href="/opname/" icon="🔍" label="Stok Opname" />
      </div>
      {owner && (
        <>
          <h2 className="font-bold pt-2">Khusus Owner</h2>
          <div className="grid grid-cols-2 gap-3">
            <Tile href="/admin/staf/" icon="👥" label="Staf & Akses" sub="Tambah / nonaktifkan" />
            <Tile href="/admin/item/" icon="🥣" label="Item & Minimum" />
            <Tile href="/admin/pengaturan/" icon="⚙️" label="Pengaturan" sub="Nomor WA owner" />
            <Tile href="/panduan/" icon="📖" label="Panduan" sub="Tutorial aplikasi" tone="red" />
          </div>
        </>
      )}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { BizDate, ItemQtyList, LocationSelect, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Alert, Button, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtDate, fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc, supabase } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

export default function SisaPage() {
  return (
    <Page title="Sisa Harian" roles={["owner", "supervisor", "outlet"]}>
      <Form />
    </Page>
  );
}

function Form() {
  const { me, items, bump, version } = useApp();
  const { stock } = useStock();
  const boss = isBoss(me!.role);
  const [loc, setLoc] = useState(me!.location_id || "putroagung");
  const [date, setDate] = useState(me!.today);
  const [q, setQ] = useState<Qty>({});
  const [done, setDone] = useState<{ by: string; at: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // Laporan yang sudah ada untuk tanggal ini
  useEffect(() => {
    supabase
      .from("daily_counts")
      .select("item_id,sisa,created_by_name,created_at")
      .eq("location_id", loc)
      .eq("biz_date", date)
      .then(({ data }) => {
        const rows = (data || []) as { item_id: number; sisa: number; created_by_name: string; created_at: string }[];
        if (rows.length) {
          const init: Qty = {};
          rows.forEach((r) => (init[r.item_id] = String(Number(r.sisa))));
          setQ(init);
          setDone({ by: rows[0].created_by_name, at: rows[0].created_at });
        } else {
          setQ({});
          setDone(null);
        }
      });
  }, [loc, date, version]);

  const missing = items.filter((i) => q[i.id] === undefined || q[i.id] === "");

  async function save() {
    if (missing.length) return toast.err(new Error(`Masih kosong: ${missing.map((m) => m.name).join(", ")}. Isi 0 kalau habis.`));
    if (!confirm(`Simpan sisa stok ${fmtDate(date)}? Pemakaian akan dihitung otomatis.`)) return;
    setBusy(true);
    try {
      await rpc("rpc_sisa", {
        p_location: loc,
        p_lines: items.map((i) => ({ item_id: i.id, qty: Number(String(q[i.id]).replace(",", ".")) })),
        p_date: date,
      });
      bump();
      toast.ok("Sisa harian tersimpan. Terima kasih!");
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  // stok sistem sebelum pemakaian hari ini = stok sekarang + pemakaian yang sudah tercatat hari ini
  const sys = (id: number) => stock[`${loc}:${id}`] ?? 0;

  return (
    <>
      <p className="text-sm text-muted">
        Isi saat outlet <b>tutup</b>: hitung barang yang masih ada di rak/freezer. Sistem menghitung pemakaian = stok awal + diterima − sisa − rusak.
      </p>
      {boss && <LocationSelect value={loc} onChange={setLoc} kind="outlet" label="Outlet" />}
      <BizDate value={date} onChange={setDate} />
      {done && (
        <Alert tone="green">
          ✅ Sudah dilaporkan oleh <b>{done.by}</b>. Kalau ada yang salah hitung, ubah angkanya lalu simpan lagi (menggantikan laporan sebelumnya).
        </Alert>
      )}
      <ItemQtyList
        value={q}
        onChange={setQ}
        placeholder="?"
        hint="Ketik sisa fisik yang dihitung. Habis = 0. Semua item wajib diisi."
        info={(it) => (done ? `Sisa tercatat` : `Stok sistem: ${fmtNum(sys(it.id))} ${it.unit}`)}
        highlight={(it) => q[it.id] !== undefined && q[it.id] !== "" && !done && Number(q[it.id]) > sys(it.id)}
      />
      <p className="text-xs text-muted">Baris merah = sisa lebih banyak dari stok sistem. Cek lagi hitungannya, atau beri tahu owner.</p>
      <Button className="w-full" onClick={save} busy={busy}>
        {done ? "Simpan Ulang Sisa" : "Simpan Sisa Harian"}
      </Button>
      {toast.node}
    </>
  );
}

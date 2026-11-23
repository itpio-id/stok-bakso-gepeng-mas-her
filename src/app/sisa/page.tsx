"use client";

import { useEffect, useState } from "react";
import { FormLayout, ItemQtyList, LocationSelect, stockInfo, Summary, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Alert, Button, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtDate, fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc, supabase } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

export default function SisaPage() {
  const [date, setDate] = useState(""); // "" = hari ini
  return (
    <Page title="Sisa Harian" roles={["owner", "supervisor", "outlet"]} wide date={date} onDate={setDate}>
      <Form date={date} />
    </Page>
  );
}

function Form({ date: picked }: { date: string }) {
  const { me, items, bump, version, locName } = useApp();
  const { stock, loaded } = useStock();
  const boss = isBoss(me!.role);
  const [loc, setLoc] = useState(me!.location_id || "putroagung");
  const date = picked || me!.today;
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

  // stok sistem outlet saat ini (ikut berubah otomatis saat ada kiriman/rusak baru)
  const sys = (id: number) => stock[`${loc}:${id}`] ?? 0;
  const filled = items.filter((i) => q[i.id] !== undefined && q[i.id] !== "");
  const over = filled.filter((i) => !done && Number(q[i.id]) > sys(i.id));

  return (
    <>
      <FormLayout
        top={
          <>
            <p className="text-sm text-muted">
              Isi saat outlet <b>tutup</b>: hitung barang yang masih ada di rak/freezer. Pemakaian = stok sistem − sisa fisik.
            </p>
            {boss ? (
              <LocationSelect value={loc} onChange={setLoc} kind="outlet" label="Outlet" />
            ) : (
              <p className="text-sm rounded-2xl bg-white border border-line px-4 py-3">
                Outlet: <b>{locName(loc)}</b>
              </p>
            )}
            {done && (
              <Alert tone="green">
                ✅ Sudah dilaporkan oleh <b>{done.by}</b>. Kalau ada yang salah hitung, ubah angkanya lalu simpan lagi (menggantikan laporan sebelumnya).
              </Alert>
            )}
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            placeholder="?"
            hint="Ketik sisa fisik yang dihitung. Habis = 0. Semua barang wajib diisi."
            info={done ? () => "Sisa tercatat" : stockInfo(stock, [{ id: loc, label: "sistem" }], loaded)}
            tone={(it) => (over.includes(it) ? "red" : undefined)}
          />
        }
        summary={
          <Summary
            title="Pemakaian hari ini"
            empty="Isi sisa fisik untuk melihat perkiraan pemakaian."
            lines={filled.map((it) => {
              const p = sys(it.id) - Number(String(q[it.id]).replace(",", "."));
              return { label: it.name, value: done ? `sisa ${fmtNum(Number(q[it.id]))}` : `${fmtNum(p)} ${it.unit}`, tone: p < 0 ? ("red" as const) : undefined };
            })}
            footer={
              <>
                {filled.length}/{items.length} barang diisi
                {over.length > 0 && <span className="block text-brand font-semibold">{over.length} barang sisanya lebih banyak dari stok sistem. Cek lagi hitungannya.</span>}
              </>
            }
          />
        }
        status={
          <>
            <b className="text-ink">{filled.length}</b>/{items.length} diisi
            {over.length > 0 && <span className="block text-brand font-semibold">{over.length} perlu dicek</span>}
          </>
        }
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            {done ? "Simpan Ulang" : "Simpan Sisa"}
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

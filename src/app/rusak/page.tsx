"use client";

import { useState } from "react";
import { BizDate, ItemQtyList, LocationSelect, stockInfo, toLines, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Button, Field, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

const KINDS = [
  { id: "rusak", label: "Rusak / basi", hint: "Barang tidak layak dan dibuang." },
  { id: "retur", label: "Retur", hint: "Barang dikembalikan/ditarik, keluar dari stok lokasi ini." },
  { id: "tester", label: "Tester", hint: "Dipakai untuk icip/promo, tidak dijual." },
] as const;

export default function RusakPage() {
  return (
    <Page title="Rusak / Retur / Tester">
      <Form />
    </Page>
  );
}

function Form() {
  const { me, locName, bump } = useApp();
  const { stock } = useStock();
  const boss = isBoss(me!.role);
  const [loc, setLoc] = useState(me!.location_id || "dapur");
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("rusak");
  const [q, setQ] = useState<Qty>({});
  const [note, setNote] = useState("");
  const [date, setDate] = useState(me!.today);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function save() {
    const lines = toLines(q).filter((l) => l.qty > 0);
    if (!lines.length) return toast.err(new Error("Isi minimal 1 item"));
    if (!note.trim()) return toast.err(new Error("Keterangan wajib diisi"));
    setBusy(true);
    try {
      await rpc("rpc_keluar_lain", { p_location: loc, p_kind: kind, p_lines: lines, p_note: note, p_date: date });
      setQ({});
      setNote("");
      bump();
      toast.ok("Tersimpan. Stok sudah dikurangi.");
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {boss ? <LocationSelect value={loc} onChange={setLoc} /> : <p className="text-sm">Lokasi: <b>{locName(loc)}</b></p>}
      <BizDate value={date} onChange={setDate} />
      <div className="grid grid-cols-3 gap-2">
        {KINDS.map((k) => (
          <button
            key={k.id}
            onClick={() => setKind(k.id)}
            className={`min-h-12 rounded-xl border text-sm font-semibold ${kind === k.id ? "bg-ink text-white border-ink" : "bg-white border-line"}`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted -mt-2">{KINDS.find((k) => k.id === kind)?.hint}</p>
      <ItemQtyList value={q} onChange={setQ} info={stockInfo(stock, loc)} hint="Ketik jumlah yang keluar. Kosongkan item lain." />
      <Field label="Keterangan (wajib)" hint="Contoh: bakso basi karena freezer mati semalam.">
        <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button className="w-full" onClick={save} busy={busy}>
        Simpan
      </Button>
      {toast.node}
    </>
  );
}

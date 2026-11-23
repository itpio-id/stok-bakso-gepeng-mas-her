"use client";

import { useState } from "react";
import { FormLayout, ItemQtyList, LocationSelect, Segmented, stockInfo, Summary, summaryLines, toLines, type Qty } from "@/components/forms";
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
  const [date, setDate] = useState(""); // "" = hari ini
  return (
    <Page title="Rusak / Retur / Tester" wide date={date} onDate={setDate}>
      <Form date={date} />
    </Page>
  );
}

function Form({ date: picked }: { date: string }) {
  const { me, locName, bump, items } = useApp();
  const { stock, loaded } = useStock();
  const boss = isBoss(me!.role);
  const [loc, setLoc] = useState(me!.location_id || "dapur");
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("rusak");
  const [q, setQ] = useState<Qty>({});
  const [note, setNote] = useState("");
  const date = picked || me!.today;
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

  const lines = summaryLines(q, items);
  const kindLabel = KINDS.find((k) => k.id === kind)!.label;

  return (
    <>
      <FormLayout
        top={
          <>
            {boss ? (
              <LocationSelect value={loc} onChange={setLoc} />
            ) : (
              <p className="text-sm rounded-2xl bg-white border border-line px-4 py-3">
                Lokasi: <b>{locName(loc)}</b>
              </p>
            )}
            <Segmented label="Jenis" value={kind} onChange={setKind} options={KINDS.map((k) => ({ id: k.id, label: k.label, hint: k.hint }))} />
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            info={stockInfo(stock, [{ id: loc, label: locName(loc) }], loaded)}
            hint="Ketik jumlah yang keluar. Kosongkan barang lain."
          />
        }
        bottom={
          <Field label="Keterangan (wajib)" hint="Contoh: bakso basi karena freezer mati semalam.">
            <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        }
        summary={<Summary title={`${kindLabel} · keluar dari ${locName(loc)}`} lines={lines.map((l) => ({ ...l, value: `−${l.value}`, tone: "red" as const }))} />}
        status={<><b className="text-ink">{lines.length}</b> barang · {kindLabel}</>}
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            Simpan
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

"use client";

import { useState } from "react";
import { FormLayout, ItemQtyList, stockInfo, Summary, summaryLines, toLines, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Button, Field, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";

export default function ProduksiPage() {
  const [date, setDate] = useState(""); // "" = hari ini
  return (
    <Page title="Input Produksi" roles={["owner", "supervisor", "dapur"]} wide date={date} onDate={setDate}>
      <Form date={date} />
    </Page>
  );
}

function Form({ date: picked }: { date: string }) {
  const { me, bump, items } = useApp();
  const { stock, loaded } = useStock();
  const [q, setQ] = useState<Qty>({});
  const [note, setNote] = useState("");
  const date = picked || me!.today;
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function save() {
    const lines = toLines(q).filter((l) => l.qty > 0);
    if (!lines.length) return toast.err(new Error("Isi minimal 1 item"));
    setBusy(true);
    try {
      await rpc("rpc_produksi", { p_lines: lines, p_note: note || null, p_date: date });
      setQ({});
      setNote("");
      bump();
      toast.ok(`Produksi tersimpan (${lines.length} item). Stok dapur bertambah.`);
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  const lines = summaryLines(q, items);

  return (
    <>
      <FormLayout
        top={
          <>
            <p className="text-sm text-muted">Catat hasil masak/produksi di Dapur Utama. Stok dapur langsung bertambah.</p>
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            info={stockInfo(stock, [{ id: "dapur", label: "dapur" }], loaded)}
            hint="Ketik jumlah yang selesai diproduksi. Kosongkan barang yang tidak diproduksi."
          />
        }
        bottom={
          <Field label="Catatan (opsional)" hint="Contoh: produksi pagi, batch ke-2.">
            <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        }
        summary={<Summary title="Masuk ke stok dapur" lines={lines.map((l) => ({ ...l, value: `+${l.value}`, tone: "green" as const }))} />}
        status={<><b className="text-ink">{lines.length}</b> barang diisi</>}
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            Simpan Produksi
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

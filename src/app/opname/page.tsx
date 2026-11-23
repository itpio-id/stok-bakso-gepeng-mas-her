"use client";

import { useState } from "react";
import { FormLayout, ItemQtyList, LocationSelect, Summary } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Alert, Button, Field, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";

export default function OpnamePage() {
  const [date, setDate] = useState(""); // "" = hari ini
  return (
    <Page title="Stok Opname" roles={["owner", "supervisor"]} wide date={date} onDate={setDate}>
      <Form date={date} />
    </Page>
  );
}

function Form({ date: picked }: { date: string }) {
  const { me, items, bump, locName } = useApp();
  const { stock, loaded } = useStock();
  const [loc, setLoc] = useState("dapur");
  const date = picked || me!.today;
  const [q, setQ] = useState<Record<number, string>>({});
  const [reason, setReason] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const sys = (id: number) => stock[`${loc}:${id}`] ?? 0;
  const filled = items.filter((i) => q[i.id] !== undefined && q[i.id] !== "");
  const diffs = filled.filter((i) => Number(q[i.id]) !== sys(i.id));

  async function save() {
    if (!filled.length) return toast.err(new Error("Isi minimal 1 item yang dihitung"));
    if (diffs.some((i) => !reason[i.id]?.trim()) && !note.trim())
      return toast.err(new Error("Isi alasan untuk item yang selisih (atau catatan umum)"));
    if (!confirm(`Simpan opname? ${diffs.length} item akan dikoreksi.`)) return;
    setBusy(true);
    try {
      await rpc("rpc_opname", {
        p_location: loc,
        p_lines: filled.map((i) => ({ item_id: i.id, qty: Number(String(q[i.id]).replace(",", ".")), reason: reason[i.id] || null })),
        p_note: note || null,
        p_date: date,
      });
      setQ({});
      setReason({});
      setNote("");
      bump();
      toast.ok("Opname tersimpan. Stok sudah disesuaikan.");
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  const diff = (id: number) => Number(String(q[id]).replace(",", ".")) - sys(id);

  return (
    <>
      <FormLayout
        top={
          <>
            <p className="text-sm text-muted">
              Hitung fisik barang, ketik jumlah sebenarnya. Selisih dengan stok sistem otomatis jadi koreksi (tercatat nama & alasan). Barang yang tidak dihitung biarkan kosong.
            </p>
            <Alert tone="yellow">Hari pertama pakai aplikasi: lakukan opname di ketiga lokasi untuk mengisi stok awal.</Alert>
            <LocationSelect value={loc} onChange={(v) => { setLoc(v); setQ({}); setReason({}); }} />
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            placeholder="fisik"
            hint={`Ketik jumlah fisik di ${locName(loc)}. Kotak kuning = ada selisih, wajib isi alasan.`}
            info={(it) =>
              !loaded ? (
                "Memuat stok…"
              ) : (
                <>
                  Sistem <b className="text-ink">{fmtNum(sys(it.id))}</b>
                  {diffs.includes(it) && (
                    <b className={diff(it.id) < 0 ? "text-brand" : "text-green-700"}>
                      {" "}· selisih {diff(it.id) > 0 ? "+" : ""}
                      {fmtNum(diff(it.id))}
                    </b>
                  )}
                </>
              )
            }
            tone={(it) => (diffs.includes(it) ? "yellow" : undefined)}
            below={(it) =>
              diffs.includes(it) ? (
                <input
                  className="mt-2 w-full min-h-10 rounded-lg border border-line bg-white px-2 text-sm"
                  placeholder="Alasan selisih"
                  aria-label={`Alasan selisih ${it.name}`}
                  value={reason[it.id] ?? ""}
                  onChange={(e) => setReason({ ...reason, [it.id]: e.target.value })}
                />
              ) : null
            }
          />
        }
        bottom={
          <Field label="Catatan umum" hint="Contoh: opname awal mulai pakai aplikasi. Dipakai sebagai alasan kalau alasan per barang kosong.">
            <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        }
        summary={
          <Summary
            title={`Koreksi stok ${locName(loc)}`}
            empty="Belum ada selisih. Barang yang fisiknya sama dengan sistem tidak berubah."
            lines={diffs.map((it) => ({ label: it.name, value: `${diff(it.id) > 0 ? "+" : ""}${fmtNum(diff(it.id))} ${it.unit}`, tone: diff(it.id) < 0 ? ("red" as const) : ("green" as const) }))}
            footer={`${filled.length} barang dihitung · ${diffs.length} selisih`}
          />
        }
        status={<><b className="text-ink">{filled.length}</b> dihitung · {diffs.length} selisih</>}
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            Simpan Opname
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

"use client";

import { useState } from "react";
import { BizDate, LocationSelect } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Alert, Button, Field, Hint, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";

export default function OpnamePage() {
  return (
    <Page title="Stok Opname" roles={["owner", "supervisor"]}>
      <Form />
    </Page>
  );
}

function Form() {
  const { me, items, bump } = useApp();
  const { stock } = useStock();
  const [loc, setLoc] = useState("dapur");
  const [date, setDate] = useState(me!.today);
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

  return (
    <>
      <p className="text-sm text-muted">
        Hitung fisik barang, ketik jumlah sebenarnya. Selisih dengan stok sistem otomatis jadi koreksi (tercatat nama & alasan). Item yang tidak dihitung biarkan kosong.
      </p>
      <Alert tone="yellow">Hari pertama pakai aplikasi: lakukan opname di ketiga lokasi untuk mengisi stok awal.</Alert>
      <LocationSelect value={loc} onChange={(v) => { setLoc(v); setQ({}); setReason({}); }} />
      <BizDate value={date} onChange={setDate} />
      <div className="divide-y divide-line rounded-2xl bg-white border border-line">
        {items.map((it) => {
          const has = q[it.id] !== undefined && q[it.id] !== "";
          const d = has ? Number(q[it.id]) - sys(it.id) : 0;
          return (
            <div key={it.id} className={`px-4 py-2 ${has && d !== 0 ? "bg-yellow-50" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="font-semibold leading-tight">{it.name}</div>
                  <div className="text-xs text-muted">
                    Sistem: {fmtNum(sys(it.id))} {it.unit}
                    {has && d !== 0 && <b className={d < 0 ? "text-brand" : "text-green-700"}> · selisih {d > 0 ? "+" : ""}{fmtNum(d)}</b>}
                  </div>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  className="w-24 min-h-11 rounded-lg border border-line px-2 text-right text-lg"
                  placeholder="fisik"
                  value={q[it.id] ?? ""}
                  onChange={(e) => setQ({ ...q, [it.id]: e.target.value })}
                />
                <span className="w-8 text-xs text-muted">{it.unit}</span>
              </div>
              {has && d !== 0 && (
                <input
                  className="mt-2 w-full min-h-10 rounded-lg border border-line px-2 text-sm"
                  placeholder="Alasan selisih, mis. salah hitung kemarin"
                  value={reason[it.id] ?? ""}
                  onChange={(e) => setReason({ ...reason, [it.id]: e.target.value })}
                />
              )}
            </div>
          );
        })}
      </div>
      <Field label="Catatan umum" hint="Contoh: opname awal mulai pakai aplikasi. Dipakai sebagai alasan kalau alasan per item kosong.">
        <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Hint>{filled.length} item dihitung · {diffs.length} item selisih</Hint>
      <Button className="w-full" onClick={save} busy={busy}>
        Simpan Opname
      </Button>
      {toast.node}
    </>
  );
}

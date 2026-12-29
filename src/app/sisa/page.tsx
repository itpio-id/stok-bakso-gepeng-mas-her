"use client";

import { useEffect, useRef, useState } from "react";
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
  const { me } = useApp();
  const [loc, setLoc] = useState(me!.location_id || "putroagung");
  const date = picked || me!.today;
  return <DailyCountForm key={`${loc}:${date}`} loc={loc} date={date} onLocationChange={setLoc} />;
}

function DailyCountForm({ loc, date, onLocationChange }: { loc: string; date: string; onLocationChange: (loc: string) => void }) {
  const { me, items, bump, version, locName } = useApp();
  const { stock, loaded } = useStock();
  const boss = isBoss(me!.role);
  const [report, setReport] = useState<{ quantities: Qty; by: string | null } | null>(null);
  const [edits, setEdits] = useState<Qty>({});
  const [draftReady, setDraftReady] = useState(false);
  const draftKey = `sisa-draft:${me!.id}:${loc}:${date}`;
  const q = { ...report?.quantities, ...edits };
  const [busy, setBusy] = useState(false);
  const reportRequest = useRef<AbortController>(null);
  const toast = useToast();

  // Draf tetap tersedia jika browser memuat ulang halaman sebelum disimpan.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(draftKey);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setEdits(Object.fromEntries(Object.entries(parsed).filter(([id, value]) =>
            /^\d+$/.test(id) && typeof value === "string"
          )));
        }
      }
    } catch {
      // Penyimpanan browser bisa dinonaktifkan. Form tetap dapat digunakan.
    }
    setDraftReady(true);
  }, [draftKey]);

  useEffect(() => {
    if (!draftReady) return;
    try {
      if (Object.keys(edits).length) sessionStorage.setItem(draftKey, JSON.stringify(edits));
      else sessionStorage.removeItem(draftKey);
    } catch {
      // Penyimpanan browser tidak selalu tersedia.
    }
  }, [draftKey, draftReady, edits]);

  // Refresh memperbarui laporan tersimpan. Isian yang disentuh tetap memakai draf.
  useEffect(() => {
    const request = new AbortController();
    reportRequest.current = request;
    supabase
      .from("daily_counts")
      .select("item_id,sisa,created_by_name")
      .eq("location_id", loc)
      .eq("biz_date", date)
      .abortSignal(request.signal)
      .then(({ data, error }) => {
        if (request.signal.aborted || error) return;
        const rows = data as { item_id: number; sisa: number; created_by_name: string | null }[];
        setReport(rows.length ? {
          quantities: Object.fromEntries(rows.map((row) => [row.item_id, String(Number(row.sisa))])),
          by: rows[0].created_by_name,
        } : null);
      });
    return () => request.abort();
  }, [loc, date, version]);

  const missing = items.filter((i) => q[i.id] === undefined || q[i.id] === "");

  async function save() {
    if (missing.length) return toast.err(new Error(`Masih kosong: ${missing.map((m) => m.name).join(", ")}. Isi 0 kalau habis.`));
    if (!confirm(`Simpan sisa stok ${fmtDate(date)}? Pemakaian akan dihitung otomatis.`)) return;
    const lines = items.map((i) => ({ item_id: i.id, qty: Number(q[i.id].replace(",", ".")) }));
    setBusy(true);
    try {
      await rpc("rpc_sisa", { p_location: loc, p_lines: lines, p_date: date });
      reportRequest.current?.abort();
      setReport({
        quantities: Object.fromEntries(lines.map(({ item_id, qty }) => [item_id, String(qty)])),
        by: me!.name,
      });
      // Simpan edit baru yang masuk ketika permintaan simpan masih berlangsung.
      setEdits((current) => Object.fromEntries(Object.entries(current).filter(([id, value]) => value !== edits[Number(id)])));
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
  const over = filled.filter((i) => !report && Number(q[i.id]) > sys(i.id));

  return (
    <>
      <FormLayout
        top={
          <>
            <p className="text-sm text-muted">
              Isi saat outlet <b>tutup</b>: hitung barang yang masih ada di rak/freezer. Pemakaian = stok sistem − sisa fisik.
            </p>
            {boss ? (
              <LocationSelect value={loc} onChange={onLocationChange} kind="outlet" label="Outlet" />
            ) : (
              <p className="text-sm rounded-2xl bg-white border border-line px-4 py-3">
                Outlet: <b>{locName(loc)}</b>
              </p>
            )}
            {report && (
              <Alert tone="green">
                ✅ Sudah dilaporkan{report.by && <> oleh <b>{report.by}</b></>}. Kalau ada yang salah hitung, ubah angkanya lalu simpan lagi (menggantikan laporan sebelumnya).
              </Alert>
            )}
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={(next, itemId) => setEdits((current) => ({ ...current, [itemId]: next[itemId] }))}
            placeholder="?"
            hint="Ketik sisa fisik yang dihitung. Habis = 0. Semua barang wajib diisi."
            info={report ? () => "Sisa tercatat" : stockInfo(stock, [{ id: loc, label: "sistem" }], loaded)}
            tone={(it) => (over.includes(it) ? "red" : undefined)}
          />
        }
        summary={
          <Summary
            title="Pemakaian hari ini"
            empty="Isi sisa fisik untuk melihat perkiraan pemakaian."
            lines={filled.map((it) => {
              const p = sys(it.id) - Number(String(q[it.id]).replace(",", "."));
              return { label: it.name, value: report ? `sisa ${fmtNum(Number(q[it.id]))}` : `${fmtNum(p)} ${it.unit}`, tone: p < 0 ? ("red" as const) : undefined };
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
            {report ? "Simpan Ulang" : "Simpan Sisa"}
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

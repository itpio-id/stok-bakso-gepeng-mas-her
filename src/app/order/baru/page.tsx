"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormLayout, ItemQtyList, Summary, summaryLines, toLines, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Button, Field, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtNum } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";
import { isBoss, type Item, type OrderKind } from "@/lib/types";

export default function OrderBaruPage() {
  const [date, setDate] = useState(""); // "" = hari ini
  return (
    <Page title="Buat Order" back="/order/" wide date={date} onDate={setDate}>
      <Form date={date} />
    </Page>
  );
}

function Form({ date: picked }: { date: string }) {
  const { me, locations, locName, bump, items } = useApp();
  const router = useRouter();
  const { stock, loaded } = useStock();
  const boss = isBoss(me!.role);
  const myLoc = me!.location_id;
  const outlets = locations.filter((l) => l.kind === "outlet");

  // Siapa boleh apa: outlet → minta (ke dapur/outlet lain) atau kirim ke outlet lain; dapur → kirim; owner/supervisor → semua
  const kinds: OrderKind[] = me!.role === "dapur" ? ["kirim"] : ["minta", "kirim"];
  const [kind, setKind] = useState<OrderKind>(kinds[0]);
  const [from, setFrom] = useState("dapur");
  const [to, setTo] = useState(me!.role === "outlet" ? myLoc! : outlets[0]?.id || "putroagung");
  const [q, setQ] = useState<Qty>({});
  const [note, setNote] = useState("");
  const [approve, setApprove] = useState(false);
  const date = picked || me!.today;
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // lokasi yang terkunci ke lokasi staf
  const fromFixed = !boss && kind === "kirim";
  const toFixed = !boss && kind === "minta";
  const fromOptions = locations.filter((l) => l.id !== to);
  const toOptions = outlets.filter((l) => l.id !== from);

  function changeKind(k: OrderKind) {
    setKind(k);
    if (boss) return;
    if (k === "minta") {
      setTo(myLoc!);
      if (from === myLoc) setFrom("dapur");
    } else {
      setFrom(myLoc!);
      if (to === myLoc) setTo(outlets.find((o) => o.id !== myLoc)?.id || "");
    }
  }
  function changeFrom(v: string) {
    setFrom(v);
    if (v === to) setTo(outlets.find((o) => o.id !== v)?.id || "");
  }
  function changeTo(v: string) {
    setTo(v);
    if (v === from) setFrom(locations.find((l) => l.id !== v)?.id || "dapur");
  }

  const src = (it: Item) => stock[`${from}:${it.id}`] ?? 0;
  const qty = (it: Item) => Number(String(q[it.id] ?? "").replace(",", "."));
  const short = items.filter((it) => q[it.id] && qty(it) > src(it));
  const lines = summaryLines(q, items);

  async function save() {
    const l = toLines(q).filter((x) => x.qty > 0);
    if (!l.length) return toast.err(new Error("Isi minimal 1 barang"));
    if (!from || !to || from === to) return toast.err(new Error("Pilih pengirim dan penerima yang berbeda"));
    if (kind === "kirim" && !confirm(`Kirim ${l.length} barang dari ${locName(from)} ke ${locName(to)} sekarang?\nStok ${locName(from)} langsung berkurang.`)) return;
    setBusy(true);
    try {
      const id = await rpc<number>("rpc_order_create", {
        p_kind: kind,
        p_from: from,
        p_to: to,
        p_lines: l,
        p_note: note || null,
        p_approve: kind === "minta" && boss && approve,
        p_date: date,
      });
      bump();
      router.replace(`/order/detail/?id=${id}&baru=1`);
    } catch (e) {
      toast.err(e);
      setBusy(false);
    }
  }

  const locSlot = (label: string, role: string, value: string, fixed: boolean, options: { id: string; name: string }[], onChange: (v: string) => void) => (
    <div className="flex-1 min-w-0">
      <span className="block text-[11px] font-bold uppercase tracking-wide text-white/60">{label}</span>
      {fixed ? (
        <div className="min-h-11 flex flex-col justify-center">
          <span className="font-black text-lg leading-tight text-gold truncate">{locName(value)}</span>
          <span className="text-[11px] text-white/60">lokasi Anda</span>
        </div>
      ) : (
        <select
          className="w-full min-h-11 rounded-xl bg-white/10 border border-white/20 text-white font-bold px-2 focus:outline-none focus:ring-2 focus:ring-gold [&>option]:text-ink"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} (${role})`}
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      )}
      <span className="block text-[11px] text-white/60 mt-0.5">{role}</span>
    </div>
  );

  return (
    <>
      <FormLayout
        top={
          <>
            {/* Satu kartu: jenis order + rute barang (pengirim → penerima) */}
            <div className="rounded-2xl bg-ink text-white p-3 space-y-3">
              {kinds.length > 1 && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/10" role="radiogroup" aria-label="Jenis order">
                  {(
                    [
                      { id: "minta", label: "Minta barang" },
                      { id: "kirim", label: "Kirim barang" },
                    ] as const
                  ).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={kind === o.id}
                      onClick={() => changeKind(o.id)}
                      className={`min-h-10 rounded-lg text-sm font-bold cursor-pointer transition-colors ${kind === o.id ? "bg-gold text-ink" : "text-white/75 hover:text-white hover:bg-white/10"}`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-start gap-2 px-1">
                {locSlot("Dari", "Pengirim", from, fromFixed, fromOptions, changeFrom)}
                <span className="pt-6 text-gold text-xl font-black" aria-hidden>
                  →
                </span>
                {locSlot("Ke", "Penerima", to, toFixed, toOptions, changeTo)}
              </div>
            </div>
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            info={(it) =>
              !loaded ? (
                "Memuat stok…"
              ) : (
                <>
                  {locations.map((l, i) => (
                    <span key={l.id} className={l.id === from ? "text-ink" : undefined}>
                      {i > 0 && " · "}
                      {l.name.replace("Dapur Utama", "Dapur")} <b className={l.id === from ? "text-ink" : "text-muted"}>{fmtNum(stock[`${l.id}:${it.id}`] ?? 0)}</b>
                    </span>
                  ))}
                </>
              )
            }
            tone={(it) => (short.includes(it) ? "yellow" : undefined)}
            hint={kind === "minta" ? `Ketik jumlah yang diminta dari ${locName(from)}. Kosongkan barang yang tidak perlu.` : `Ketik jumlah yang dikirim ke ${locName(to)}.`}
          />
        }
        bottom={
          <>
            <Field label="Catatan (opsional)" hint={kind === "minta" ? "Contoh: untuk acara besok, tolong kirim sebelum jam 10." : "Contoh: dikirim lewat ojek, sampai ±30 menit."}>
              <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            {boss && kind === "minta" && (
              <label className="flex items-start gap-3 bg-white border border-line rounded-2xl p-3 cursor-pointer">
                <input type="checkbox" className="w-5 h-5 mt-0.5 accent-[#d62718]" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
                <span>
                  <b>Langsung ACC</b>
                  <span className="block text-xs text-muted">Untuk order mendesak. Pengirim bisa langsung mengirim.</span>
                </span>
              </label>
            )}
          </>
        }
        summary={
          <Summary
            title={`${locName(from)} → ${locName(to)}`}
            lines={lines}
            footer={
              <>
                {short.length > 0 && (
                  <span className="block text-brand font-semibold mb-1">
                    {short.length} barang melebihi stok {locName(from)} (kotak kuning).
                  </span>
                )}
                {kind === "minta" ? "Setelah order dibuat, tekan tombol WhatsApp untuk minta ACC owner." : `Stok ${locName(from)} berkurang saat disimpan.`}
              </>
            }
          />
        }
        status={
          <>
            <b className="text-ink">{lines.length}</b> barang · {locName(from)} → {locName(to)}
          </>
        }
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            {kind === "minta" ? "Kirim Permintaan" : "Kirim Barang"}
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Alert, Badge, Button, Card, Field, Hint, inputCls, Spinner, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtDate, fmtNum, fmtTime, getParam } from "@/lib/format";
import { useStock } from "@/lib/hooks";
import { rpc, supabase } from "@/lib/supabase";
import { loadOwnerContacts, waNumber, type OwnerContact } from "@/components/OwnerSettings";
import { KIND_LABEL, STATUS_LABEL, isBoss, statusTone, type Order, type OrderLine } from "@/lib/types";

export default function OrderDetailPage() {
  return (
    <Page title="Detail Order" back="/order/">
      <Detail />
    </Page>
  );
}

type Mode = null | "acc" | "kirim" | "terima";

function Detail() {
  const { me, version, locName, item, bump } = useApp();
  const { stock } = useStock();
  const [id, setId] = useState<number | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [o, setO] = useState<Order | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>(null);
  const [q, setQ] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [owners, setOwners] = useState<OwnerContact[] | null>(null);
  const toast = useToast();

  useEffect(() => {
    setId(Number(getParam("id")));
    setIsNew(getParam("baru") === "1");
    loadOwnerContacts()
      .then(setOwners)
      .catch(() => setOwners([]));
  }, []);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("orders")
      .select("*, order_lines(*)")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => setO(data as Order | null));
  }, [id, version]);

  if (o === undefined) return <Spinner />;
  if (o === null) return <p className="text-center py-10">Order tidak ditemukan atau Anda tidak punya akses.</p>;

  const lines = [...(o.order_lines || [])].sort((a, b) => (item(a.item_id)?.sort ?? 0) - (item(b.item_id)?.sort ?? 0));
  const boss = isBoss(me!.role);
  const canAcc = boss && o.status === "menunggu";
  const from = o.from_id ?? "dapur";
  const route = `${locName(from)} → ${locName(o.outlet_id)}`;
  const canShip = (boss || me!.location_id === from) && o.status === "disetujui";
  const canRecv = (boss || (me!.role === "outlet" && me!.location_id === o.outlet_id)) && o.status === "dikirim";
  const canCancel = o.status === "menunggu" && (boss || o.requested_by === me!.id);
  const hasDiff = lines.some((l) => l.qty_recv !== null && l.qty_sent !== null && Number(l.qty_recv) !== Number(l.qty_sent));

  function start(m: Mode) {
    const init: Record<number, string> = {};
    lines.forEach((l) => {
      const base = m === "acc" ? l.qty_req : m === "kirim" ? (l.qty_acc ?? l.qty_req) : (l.qty_sent ?? 0);
      init[l.item_id] = String(Number(base));
    });
    setQ(init);
    setNote("");
    setMode(m);
  }

  async function submit() {
    const payload = Object.entries(q).map(([k, v]) => ({ item_id: Number(k), qty: Number(String(v || "0").replace(",", ".")) }));
    if (payload.some((p) => Number.isNaN(p.qty) || p.qty < 0)) return toast.err(new Error("Jumlah tidak valid"));
    setBusy(true);
    try {
      if (mode === "acc") await rpc("rpc_order_approve", { p_order: o!.id, p_lines: payload });
      if (mode === "kirim") await rpc("rpc_order_ship", { p_order: o!.id, p_lines: payload });
      if (mode === "terima") await rpc("rpc_order_receive", { p_order: o!.id, p_lines: payload, p_note: note || null });
      toast.ok(mode === "acc" ? `Order di-ACC. ${locName(from)} bisa mengirim.` : mode === "kirim" ? `Kiriman tercatat. Stok ${locName(from)} berkurang.` : `Barang diterima. Stok ${locName(o!.outlet_id)} bertambah.`);
      setMode(null);
      bump();
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    const reason = prompt("Alasan order ditolak?");
    if (!reason) return;
    try {
      await rpc("rpc_order_reject", { p_order: o!.id, p_reason: reason });
      toast.ok("Order ditolak.");
      bump();
    } catch (e) {
      toast.err(e);
    }
  }

  async function cancel() {
    if (!confirm("Batalkan order ini?")) return;
    try {
      await rpc("rpc_order_cancel", { p_order: o!.id });
      toast.ok("Order dibatalkan.");
      bump();
    } catch (e) {
      toast.err(e);
    }
  }

  function message(bold: boolean) {
    const b = (t: string) => (bold ? `*${t}*` : t);
    const url = `${location.origin}/order/detail/?id=${o!.id}`;
    return [
      b(`PERMINTAAN BARANG #${o!.id}`),
      `Dari (pengirim): ${locName(from)}`,
      `Ke (penerima): ${locName(o!.outlet_id)}`,
      `Tanggal: ${fmtDate(o!.biz_date)}`,
      `Diminta oleh: ${o!.requested_by_name}`,
      "",
      ...lines.map((l) => `• ${item(l.item_id)?.name}: ${fmtNum(Number(l.qty_req))} ${item(l.item_id)?.unit}`),
      o!.note ? `\nCatatan: ${o!.note}` : "",
      "",
      `Mohon ACC di sini: ${url}`,
    ].join("\n");
  }
  function waLink(wa: string) {
    return `https://wa.me/${waNumber(wa)}?text=${encodeURIComponent(message(true))}`;
  }
  function mailLink(email: string) {
    return `mailto:${email}?subject=${encodeURIComponent(`Permintaan barang #${o!.id}: ${route}`)}&body=${encodeURIComponent(message(false))}`;
  }

  const col = (l: OrderLine) => {
    const u = item(l.item_id)?.unit;
    return { u, req: l.qty_req, acc: l.qty_acc, sent: l.qty_sent, recv: l.qty_recv };
  };

  return (
    <>
      <Card>
        <div className="flex justify-between items-start gap-2">
          <div>
            <div className="text-sm text-muted">
              #{o.id} · {KIND_LABEL[o.kind ?? "minta"]} · {fmtDate(o.biz_date)}
            </div>
          </div>
          <Badge tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Badge>
        </div>
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl bg-ink text-white px-4 py-3">
          <div className="min-w-0">
            <span className="block text-[11px] uppercase tracking-wide text-white/60 font-bold">Dari · pengirim</span>
            <span className="block font-black text-gold text-lg leading-tight truncate">{locName(from)}</span>
          </div>
          <span className="text-gold text-xl font-black" aria-hidden>
            →
          </span>
          <div className="min-w-0">
            <span className="block text-[11px] uppercase tracking-wide text-white/60 font-bold">Ke · penerima</span>
            <span className="block font-black text-gold text-lg leading-tight truncate">{locName(o.outlet_id)}</span>
          </div>
        </div>
        <ol className="mt-3 text-sm space-y-1">
          <li>🧾 {o.kind === "kirim" ? "Dibuat & dikirim" : "Diminta"}: <b>{o.requested_by_name}</b> · {fmtTime(o.requested_at)}</li>
          {o.approved_at && o.kind !== "kirim" && (
            <li>
              {o.status === "ditolak" ? "❌ Ditolak" : "✅ ACC"}: <b>{o.approved_by_name}</b> · {fmtTime(o.approved_at)}
            </li>
          )}
          {o.shipped_at && o.kind !== "kirim" && <li>🚚 Dikirim: <b>{o.shipped_by_name}</b> · {fmtTime(o.shipped_at)}</li>}
          {o.received_at && <li>📦 Diterima: <b>{o.received_by_name}</b> · {fmtTime(o.received_at)}</li>}
        </ol>
        {o.note && <p className="text-sm mt-2 bg-cream rounded-lg px-3 py-2">📝 {o.note}</p>}
        {o.reject_reason && <p className="text-sm mt-2 text-red-700">Alasan ditolak: {o.reject_reason}</p>}
        {o.receive_note && <p className="text-sm mt-2">Catatan terima: {o.receive_note}</p>}
      </Card>

      {isNew && o.status === "menunggu" && <Alert tone="green">Permintaan tersimpan. Sekarang kirim WA ke owner untuk minta ACC 👇</Alert>}
      {isNew && o.kind === "kirim" && (
        <Alert tone="green">
          Kiriman tercatat, stok {locName(from)} sudah berkurang. {locName(o.outlet_id)} tinggal menekan <b>Diterima</b> saat barang datang.
        </Alert>
      )}
      {hasDiff && <Alert tone="red">⚠️ Ada selisih antara jumlah dikirim dan diterima (baris merah).</Alert>}

      {/* Tabel item */}
      {mode === null ? (
        <div className="rounded-2xl bg-white border border-line overflow-x-auto">
          <table className="report">
            <thead>
              <tr>
                <th>Item</th>
                <th className="num">Minta</th>
                <th className="num">ACC</th>
                <th className="num">Kirim</th>
                <th className="num">Terima</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const c = col(l);
                const diff = c.recv !== null && c.sent !== null && Number(c.recv) !== Number(c.sent);
                return (
                  <tr key={l.item_id} className={diff ? "bg-red-50 text-red-800 font-semibold" : ""}>
                    <td>
                      {item(l.item_id)?.name} <span className="text-muted text-xs">{c.u}</span>
                    </td>
                    <td className="num">{fmtNum(Number(c.req))}</td>
                    <td className="num">{c.acc === null ? "–" : fmtNum(Number(c.acc))}</td>
                    <td className="num">{c.sent === null ? "–" : fmtNum(Number(c.sent))}</td>
                    <td className="num">{c.recv === null ? "–" : fmtNum(Number(c.recv))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Card>
          <h3 className="font-bold mb-1">
            {mode === "acc" ? "ACC order" : mode === "kirim" ? "Jumlah yang dikirim" : "Jumlah yang diterima"}
          </h3>
          <Hint>
            {mode === "acc"
              ? "Ubah angka jika ingin mengurangi/menambah. Isi 0 untuk mencoret item."
              : mode === "kirim"
                ? `Ketik jumlah yang benar-benar dimasukkan ke kiriman. Stok ${locName(from)} akan berkurang sesuai angka ini.`
                : "Hitung barang yang datang, ketik jumlah sebenarnya. Kalau beda dengan kiriman akan ditandai merah."}
          </Hint>
          <div className="divide-y divide-line mt-2">
            {lines.map((l) => {
              const ref = mode === "terima" ? Number(l.qty_sent ?? 0) : null;
              const cur = Number(String(q[l.item_id] ?? "").replace(",", "."));
              const diff = ref !== null && q[l.item_id] !== "" && cur !== ref;
              return (
                <div key={l.item_id} className={`flex items-center gap-3 py-2 ${diff ? "bg-red-50" : ""}`}>
                  <div className="flex-1">
                    <div className="font-semibold leading-tight">{item(l.item_id)?.name}</div>
                    <div className="text-xs text-muted">
                      {mode === "acc" && `Diminta ${fmtNum(Number(l.qty_req))} · stok ${locName(from)} ${fmtNum(stock[`${from}:${l.item_id}`] ?? 0)}`}
                      {mode === "kirim" && `ACC ${fmtNum(Number(l.qty_acc ?? 0))} · stok ${locName(from)} ${fmtNum(stock[`${from}:${l.item_id}`] ?? 0)}`}
                      {mode === "terima" && `Dikirim ${fmtNum(Number(l.qty_sent ?? 0))}`}
                    </div>
                  </div>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    className="w-24 min-h-11 rounded-lg border border-line px-2 text-right text-lg"
                    value={q[l.item_id] ?? ""}
                    onChange={(e) => setQ({ ...q, [l.item_id]: e.target.value })}
                  />
                  <span className="w-8 text-xs text-muted">{item(l.item_id)?.unit}</span>
                </div>
              );
            })}
          </div>
          {mode === "terima" && (
            <div className="mt-3">
              <Field label="Catatan (opsional)" hint="Isi kalau ada selisih, contoh: 5 bakso pecah di jalan.">
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button variant="secondary" onClick={() => setMode(null)}>
              Batal
            </Button>
            <Button onClick={submit} busy={busy}>
              {mode === "acc" ? "ACC" : mode === "kirim" ? "Kirim" : "Diterima"}
            </Button>
          </div>
        </Card>
      )}

      {/* Aksi */}
      {mode === null && (
        <div className="space-y-2">
          {o.status === "menunggu" && owners && owners.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-bold">Minta ACC ke owner:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {owners.map((c) => (
                  <a key={c.id} href={waLink(c.wa)} target="_blank" rel="noreferrer" className="block">
                    <Button variant="wa" className="w-full">
                      💬 WA {c.name}
                    </Button>
                  </a>
                ))}
              </div>
              {owners.some((c) => c.email) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {owners
                    .filter((c) => c.email)
                    .map((c) => (
                      <a key={c.id} href={mailLink(c.email)} className="block">
                        <Button variant="secondary" className="w-full">
                          ✉️ Email {c.name}
                        </Button>
                      </a>
                    ))}
                </div>
              )}
            </div>
          )}
          {o.status === "menunggu" && owners && owners.length === 0 && (
            <Hint>Belum ada owner yang mengisi nomor WA. Owner perlu mengisinya di Akun Saya agar tombol WA muncul di sini.</Hint>
          )}
          {canAcc && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="danger" onClick={reject}>
                Tolak
              </Button>
              <Button onClick={() => start("acc")}>✅ ACC / Ubah</Button>
            </div>
          )}
          {canShip && (
            <Button className="w-full" onClick={() => start("kirim")}>
              🚚 Kirim dari {locName(from)}
            </Button>
          )}
          {canRecv && (
            <Button className="w-full" onClick={() => start("terima")}>
              📦 Diterima di {locName(o.outlet_id)}
            </Button>
          )}
          {canCancel && (
            <Button variant="ghost" className="w-full" onClick={cancel}>
              Batalkan order
            </Button>
          )}
        </div>
      )}
      {toast.node}
    </>
  );
}

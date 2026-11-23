"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Badge, Empty, Spinner } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtTime, getParam } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { KIND_LABEL, STATUS_LABEL, statusTone, type Order } from "@/lib/types";

const FILTERS: { key: string; label: string }[] = [
  { key: "aktif", label: "Aktif" },
  { key: "menunggu", label: "Menunggu ACC" },
  { key: "disetujui", label: "Di-ACC, siap kirim" },
  { key: "dikirim", label: "Dalam perjalanan" },
  { key: "selesai", label: "Selesai" },
];

export default function OrderListPage() {
  return (
    <Page title="Order" wide>
      <List />
    </Page>
  );
}

function List() {
  const { me, version, locName } = useApp();
  const [f, setF] = useState<string | null>(null);
  const [rows, setRows] = useState<Order[] | null>(null);

  useEffect(() => {
    setF(getParam("f") || "aktif");
  }, []);

  useEffect(() => {
    if (!f) return;
    let stale = false; // abaikan hasil lama kalau filter sudah diganti
    let q = supabase.from("orders").select("*, order_lines(*)").order("id", { ascending: false }).limit(100);
    if (f === "aktif") q = q.in("status", ["menunggu", "disetujui", "dikirim"]);
    else if (f === "selesai") q = q.in("status", ["diterima", "ditolak", "dibatalkan"]);
    else q = q.eq("status", f);
    q.then(({ data }) => !stale && setRows((data as Order[]) || []));
    return () => {
      stale = true;
    };
  }, [f, version]);

  const mine = me!.location_id;

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <Link href="/order/baru/" className="block md:inline-block md:px-8 text-center bg-brand text-white font-bold rounded-full min-h-12 leading-[3rem]">
          + {me!.role === "dapur" ? "Kirim Barang ke Outlet" : "Buat Order"}
        </Link>
        <label className="block md:w-72">
          <span className="block text-sm font-semibold mb-1">Tampilkan order</span>
          <span className="relative block">
            <select
              className="w-full min-h-12 appearance-none rounded-2xl bg-white border border-line pl-4 pr-10 font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand"
              value={f ?? "aktif"}
              onChange={(e) => setF(e.target.value)}
            >
              {FILTERS.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
              ▾
            </span>
          </span>
        </label>
      </div>
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>Tidak ada order.</Empty>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((o) => (
            <li key={o.id}>
              <Link href={`/order/detail/?id=${o.id}`} className="flex gap-3 h-full rounded-2xl bg-white border border-line p-3 shadow-sm hover:shadow-md active:bg-cream transition">
                <span className="w-11 h-11 shrink-0 rounded-xl bg-cream grid place-items-center text-xl" aria-hidden>
                  {o.status === "menunggu" ? "⏳" : o.status === "disetujui" ? "✅" : o.status === "dikirim" ? "🚚" : o.status === "diterima" ? "📦" : "✖️"}
                </span>
                <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-bold text-sm text-muted">#{o.id} · {KIND_LABEL[o.kind ?? "minta"]}</span>
                  <Badge tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Badge>
                </div>
                <div className="font-black leading-tight mt-0.5">
                  <span className={o.from_id === mine ? "text-brand" : undefined}>{locName(o.from_id ?? "dapur")}</span>
                  <span className="text-brand mx-1" aria-label="ke">→</span>
                  <span className={o.outlet_id === mine ? "text-brand" : undefined}>{locName(o.outlet_id)}</span>
                </div>
                <div className="text-xs text-muted mt-1">
                  {o.order_lines?.length || 0} barang · dibuat {o.requested_by_name} · {fmtTime(o.requested_at)}
                  {mine && (o.from_id === mine ? " · Anda mengirim" : o.outlet_id === mine ? " · Anda menerima" : "")}
                </div>
                {o.order_lines?.some((l) => l.qty_recv !== null && l.qty_sent !== null && Number(l.qty_recv) !== Number(l.qty_sent)) && (
                  <div className="mt-1">
                    <Badge tone="red">Ada selisih kiriman</Badge>
                  </div>
                )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Badge, Empty, Spinner } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtTime, getParam } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { STATUS_LABEL, isBoss, statusTone, type Order } from "@/lib/types";

const FILTERS: { key: string; label: string }[] = [
  { key: "aktif", label: "Aktif" },
  { key: "menunggu", label: "Menunggu ACC" },
  { key: "disetujui", label: "Siap kirim" },
  { key: "dikirim", label: "Dikirim" },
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
  const [f, setF] = useState("aktif");
  const [rows, setRows] = useState<Order[] | null>(null);

  useEffect(() => {
    const p = getParam("f");
    if (p) setF(p);
  }, []);

  useEffect(() => {
    let q = supabase.from("orders").select("*, order_lines(*)").order("id", { ascending: false }).limit(100);
    if (f === "aktif") q = q.in("status", ["menunggu", "disetujui", "dikirim"]);
    else if (f === "selesai") q = q.in("status", ["diterima", "ditolak", "dibatalkan"]);
    else q = q.eq("status", f);
    q.then(({ data }) => setRows((data as Order[]) || []));
  }, [f, version]);

  const canCreate = me!.role === "outlet" || isBoss(me!.role);

  return (
    <>
      {canCreate && (
        <Link href="/order/baru/" className="block md:inline-block md:px-8 text-center bg-brand text-white font-bold rounded-full min-h-12 leading-[3rem]">
          + Buat Order Baru
        </Link>
      )}
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
        {FILTERS.map((x) => (
          <button
            key={x.key}
            onClick={() => setF(x.key)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-sm border ${f === x.key ? "bg-ink text-white border-ink" : "bg-white border-line"}`}
          >
            {x.label}
          </button>
        ))}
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
                  <span className="font-bold">
                    #{o.id} · {locName(o.outlet_id)}
                  </span>
                  <Badge tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Badge>
                </div>
                <div className="text-xs text-muted mt-1">
                  {o.order_lines?.length || 0} item · oleh {o.requested_by_name} · {fmtTime(o.requested_at)}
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

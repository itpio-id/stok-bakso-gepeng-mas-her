"use client";

import { useEffect, useState } from "react";
import { fetchStock, useApp } from "./app-context";

/** Peta stok "lokasi:item" → qty. Otomatis segar saat ada perubahan. */
export function useStock() {
  const { version, me } = useApp();
  const [stock, setStock] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!me) return;
    fetchStock()
      .then((rows) => {
        const m: Record<string, number> = {};
        rows.forEach((r) => (m[`${r.location_id}:${r.item_id}`] = Number(r.qty)));
        setStock(m);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [version, me]);
  return { stock, loaded };
}

/** Item yang di bawah batas minimum */
export function useLowStock(stock: Record<string, number>) {
  const { minimums, items, locName, me } = useApp();
  const boss = me?.role === "owner" || me?.role === "supervisor";
  return minimums
    .filter((m) => Number(m.min_qty) > 0 && (boss || m.location_id === me?.location_id))
    .map((m) => ({ ...m, qty: stock[`${m.location_id}:${m.item_id}`] ?? 0, item: items.find((i) => i.id === m.item_id) }))
    .filter((m) => m.item && m.qty < Number(m.min_qty))
    .map((m) => ({ ...m, loc: locName(m.location_id) }));
}

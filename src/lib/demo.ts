// Mode demo KHUSUS development (npm run dev) untuk mengecek tampilan tanpa login.
// Aktifkan: buka /?demo=owner | supervisor | dapur | outlet   ·   Matikan: /?demo=off
// Tidak aktif di build production.
import type { Session } from "@supabase/supabase-js";
import { bizToday } from "./format";
import type { Item, Location, Me, Minimum, Role } from "./types";

export function demoRole(): Role | null {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return null;
  try {
    const q = new URLSearchParams(location.search).get("demo");
    if (q === "off") localStorage.removeItem("demo");
    else if (q) localStorage.setItem("demo", q);
    const r = localStorage.getItem("demo");
    return r === "owner" || r === "supervisor" || r === "dapur" || r === "outlet" ? r : null;
  } catch {
    return null;
  }
}

export function demoData(role: Role) {
  const names: Record<Role, string> = { owner: "Herman", supervisor: "Dini", dapur: "Budi", outlet: "Fitri" };
  const me: Me = {
    id: "demo",
    name: names[role],
    role,
    location_id: role === "dapur" ? "dapur" : role === "outlet" ? "putroagung" : null,
    email: "demo@example.com",
    today: bizToday(),
  };
  const locations: Location[] = [
    { id: "dapur", name: "Dapur Utama", kind: "dapur", sort: 1 },
    { id: "putroagung", name: "Putroagung", kind: "outlet", sort: 2 },
    { id: "mealhub", name: "Mealhub", kind: "outlet", sort: 3 },
  ];
  const itemNames = [
    "Bakso Gepeng", "Bakso Kasar Kecil", "Bakso Urat Jumbo", "Bakso Keju", "Bakso Kotak", "Tahu Bakso",
    "Mie Samba Kuning", "Mie Samba Hijau", "Ayam Merah", "Ayam Coklat", "Ayam Putih", "Bumbu Kuah Bakso",
    "Bihun", "Tetelan", "Sumsum", "Isian Pangsit", "Gohyong", "Daging Asap", "Gorengan",
  ];
  const items: Item[] = itemNames.map((name, i) => ({ id: i + 1, name, unit: name === "Bihun" ? "Bal" : "Pcs", active: true, sort: i + 1 }));
  const mins = [500, 150, 100, 75, 100, 150, 30, 30, 5, 3, 5, 10, 2, 10, 10, 10, 0, 0, 0];
  const minimums: Minimum[] = mins.map((m, i) => ({ item_id: i + 1, location_id: "dapur", min_qty: m }));
  const session = { user: { id: "demo", email: me.email } } as unknown as Session;
  return { me, locations, items, minimums, session };
}

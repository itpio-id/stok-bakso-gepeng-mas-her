"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configured, rpc, supabase } from "./supabase";
import { demoData, demoRole } from "./demo";
import type { Item, Location, Me, Minimum } from "./types";

type Ctx = {
  ready: boolean;
  session: Session | null;
  me: Me | null;
  notRegistered: boolean;
  locations: Location[];
  items: Item[]; // hanya item aktif
  allItems: Item[];
  minimums: Minimum[];
  /** Naik setiap ada perubahan data (realtime / tiap 60 detik) → pakai sebagai dependency useEffect */
  version: number;
  bump: () => void;
  reloadMaster: () => Promise<void>;
  signOut: () => Promise<void>;
  locName: (id: string | null | undefined) => string;
  item: (id: number) => Item | undefined;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [notRegistered, setNotRegistered] = useState(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [minimums, setMinimums] = useState<Minimum[]>([]);
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const reloadMaster = useCallback(async () => {
    const [l, i, m] = await Promise.all([
      supabase.from("locations").select("*").order("sort"),
      supabase.from("items").select("*").order("sort"),
      supabase.from("item_minimums").select("*"),
    ]);
    setLocations((l.data as Location[]) || []);
    setAllItems((i.data as Item[]) || []);
    setMinimums((m.data as Minimum[]) || []);
  }, []);

  // Auth
  useEffect(() => {
    const dr = demoRole();
    if (dr) {
      const d = demoData(dr);
      setSession(d.session);
      setMe(d.me);
      setLocations(d.locations);
      setAllItems(d.items);
      setMinimums(d.minimums);
      setReady(true);
      return;
    }
    if (!configured) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Profil staf
  useEffect(() => {
    if (!configured || demoRole()) return;
    let cancelled = false;
    (async () => {
      if (!session) {
        setMe(null);
        setNotRegistered(false);
        // tunggu sebentar: getSession mungkin belum selesai
        const { data } = await supabase.auth.getSession();
        if (!data.session && !cancelled) setReady(true);
        return;
      }
      try {
        const m = await rpc<Me | null>("rpc_whoami");
        if (cancelled) return;
        setMe(m);
        setNotRegistered(!m);
        if (m) await reloadMaster();
      } catch {
        setMe(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, reloadMaster]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live update: realtime + polling 60 detik + saat aplikasi dibuka lagi
  useEffect(() => {
    if (!me) return;
    const ch = supabase
      .channel("live")
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "daily_counts" }, bump)
      .subscribe();
    const t = setInterval(bump, 60_000);
    const onVis = () => document.visibilityState === "visible" && bump();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      supabase.removeChannel(ch);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [me, bump]);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      session,
      me,
      notRegistered,
      locations,
      allItems,
      items: allItems.filter((i) => i.active),
      minimums,
      version,
      bump,
      reloadMaster,
      signOut: async () => {
        await supabase.auth.signOut();
        setMe(null);
      },
      locName: (id) => locations.find((l) => l.id === id)?.name || id || "–",
      item: (id) => allItems.find((i) => i.id === id),
    }),
    [ready, session, me, notRegistered, locations, allItems, minimums, version, bump, reloadMaster],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp di luar AppProvider");
  return c;
}

/** Ambil stok (sesuai hak akses) */
export async function fetchStock() {
  const { data, error } = await supabase.from("v_stock").select("*");
  if (error) throw error;
  return (data || []) as { location_id: string; item_id: number; qty: number }[];
}

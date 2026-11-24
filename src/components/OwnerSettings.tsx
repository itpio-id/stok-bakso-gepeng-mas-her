"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-context";
import { demoRole } from "@/lib/demo";
import { rpc, supabase } from "@/lib/supabase";
import { Button, Field, inputCls, useToast } from "./ui";

/**
 * Kontak ACC disimpan PER OWNER di tabel settings dengan key `owner_contact:<staff_id>`
 * dan value JSON {name, wa, email}. Tabel settings bisa dibaca semua staf, jadi outlet
 * bisa melihat daftar owner tujuan ACC tanpa akses ke tabel staff.
 */
const PREFIX = "owner_contact:";

export type OwnerContact = { id: string; name: string; wa: string; email: string };

/** Sudah ada nomor WA milik owner yang sedang login? Disimpan di memori agar tidak dicek ulang tiap pindah halaman. */
let waSaved: boolean | null = null;

function cleanWa(v: string) {
  return v.replace(/[^\d+]/g, "");
}
export function validWa(v: string) {
  const d = v.replace(/\D/g, "");
  return /^(0|62)8\d{7,12}$/.test(d);
}
export function waNumber(v: string) {
  return v.replace(/\D/g, "").replace(/^0/, "62");
}

function parse(key: string, value: string | null): OwnerContact | null {
  try {
    const v = JSON.parse(value || "{}");
    return { id: key.slice(PREFIX.length), name: String(v.name || "Owner"), wa: String(v.wa || ""), email: String(v.email || "") };
  } catch {
    return null;
  }
}

/** Semua owner yang sudah mengisi nomor WA, urut nama. */
export async function loadOwnerContacts(): Promise<OwnerContact[]> {
  const { data, error } = await supabase.from("settings").select("key,value").like("key", `${PREFIX}%`);
  if (error) throw error;
  return (data || [])
    .map((r: { key: string; value: string | null }) => parse(r.key, r.value))
    .filter((c): c is OwnerContact => !!c && validWa(c.wa))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function loadMine(id: string): Promise<OwnerContact | null> {
  const { data, error } = await supabase.from("settings").select("key,value").eq("key", PREFIX + id).maybeSingle();
  if (error) throw error;
  return data ? parse(data.key, data.value) : null;
}

/**
 * Form kontak ACC milik owner yang sedang login: nomor WhatsApp (wajib) & email (opsional).
 * Dipakai di Akun Saya dan di popup wajib setelah login.
 */
export function OwnerSettingsForm({ onSaved, autoFocus }: { onSaved?: () => void; autoFocus?: boolean }) {
  const { me } = useApp();
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const waRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!me) return;
    loadMine(me.id)
      .then((c) => {
        if (c) {
          setWa(c.wa);
          setEmail(c.email);
        }
      })
      .catch(() => {});
    if (autoFocus) waRef.current?.focus();
  }, [me, autoFocus]);

  async function save() {
    if (!me) return;
    const w = cleanWa(wa);
    const e = email.trim().toLowerCase();
    if (!validWa(w)) return toast.err(new Error("Nomor WhatsApp wajib diisi dengan benar, contoh: 0812xxxxxxx"));
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast.err(new Error("Format email belum benar, contoh: nama@gmail.com"));
    setBusy(true);
    try {
      await rpc("rpc_setting_save", { p_key: PREFIX + me.id, p_value: JSON.stringify({ name: me.name, wa: w, email: e }) });
      waSaved = true;
      toast.ok("Nomor WA Anda tersimpan");
      onSaved?.();
    } catch (err) {
      toast.err(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        save();
      }}
    >
      <Field label={`Nomor WhatsApp ${me?.name ?? "Anda"} (wajib)`} hint="Outlet bisa menekan tombol WA atas nama Anda untuk minta ACC. Contoh: 0812xxxxxxx">
        <input ref={waRef} className={inputCls} type="tel" inputMode="tel" autoComplete="tel" required value={wa} onChange={(e) => setWa(e.target.value)} placeholder="0812xxxxxxx" />
      </Field>
      <Field label="Email (opsional)" hint="Kalau diisi, muncul tombol email atas nama Anda sebagai cadangan WhatsApp.">
        <input className={inputCls} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gmail.com" />
      </Field>
      <Button type="submit" className="w-full" busy={busy}>
        Simpan
      </Button>
      {toast.node}
    </form>
  );
}

/**
 * Popup wajib untuk setiap owner setelah login: muncul selama owner itu belum menyimpan nomor WA-nya sendiri.
 * Tidak bisa ditutup sebelum tersimpan. Akun developer (terkunci) dilewati.
 */
export function OwnerSetupGate() {
  const { me } = useApp();
  const owner = me?.role === "owner" && !demoRole();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!owner || !me || waSaved) return;
    let stale = false;
    Promise.all([loadMine(me.id), supabase.from("staff").select("locked").eq("id", me.id).maybeSingle()])
      .then(([c, s]) => {
        const locked = !!(s.data as { locked?: boolean } | null)?.locked;
        waSaved = locked || (!!c && validWa(c.wa));
        if (!stale) setOpen(!waSaved);
      })
      .catch(() => {}); // gagal memuat (mis. offline): jangan kunci layar
    return () => {
      stale = true;
    };
  }, [owner, me]);

  // kunci scroll halaman di belakang popup
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="setup-title"
        className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl"
      >
        <div className="bg-ink text-white px-5 pt-5 pb-4 rounded-t-3xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wide bg-brand rounded-full px-2.5 py-1">Wajib diisi dulu</span>
          <h2 id="setup-title" className="text-xl font-black text-gold mt-2 leading-tight">
            Nomor WA Anda untuk ACC
          </h2>
          <p className="text-sm text-white/80 mt-1">
            Outlet mengirim permintaan barang ke WhatsApp owner. Isi nomor WA Anda dulu sebelum memakai aplikasi. Bisa diubah nanti di <b>Akun Saya</b>.
          </p>
        </div>
        <div className="p-5" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}>
          <OwnerSettingsForm autoFocus onSaved={() => setOpen(false)} />
        </div>
      </div>
    </div>
  );
}

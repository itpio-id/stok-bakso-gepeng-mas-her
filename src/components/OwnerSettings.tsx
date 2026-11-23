"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-context";
import { demoRole } from "@/lib/demo";
import { rpc, supabase } from "@/lib/supabase";
import { Button, Field, inputCls, useToast } from "./ui";

/** Sudah ada nomor WA owner tersimpan? Disimpan di memori agar tidak dicek ulang tiap pindah halaman. */
let waSaved: boolean | null = null;

function cleanWa(v: string) {
  return v.replace(/[^\d+]/g, "");
}
function validWa(v: string) {
  const d = v.replace(/\D/g, "");
  return /^(0|62)8\d{7,12}$/.test(d);
}

async function loadSettings() {
  const { data, error } = await supabase.from("settings").select("key,value").in("key", ["owner_wa", "owner_email"]);
  if (error) throw error;
  const m = Object.fromEntries((data || []).map((r: { key: string; value: string }) => [r.key, r.value || ""]));
  return { wa: (m.owner_wa as string) || "", email: (m.owner_email as string) || "" };
}

/**
 * Form pengaturan owner: nomor WhatsApp (wajib) & email (opsional) tujuan permintaan ACC.
 * Dipakai di Akun Saya dan di popup wajib setelah login.
 */
export function OwnerSettingsForm({ onSaved, autoFocus }: { onSaved?: () => void; autoFocus?: boolean }) {
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const waRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSettings()
      .then((s) => {
        setWa(s.wa);
        setEmail(s.email);
      })
      .catch(() => {});
    if (autoFocus) waRef.current?.focus();
  }, [autoFocus]);

  async function save() {
    const w = cleanWa(wa);
    const e = email.trim().toLowerCase();
    if (!validWa(w)) return toast.err(new Error("Nomor WhatsApp wajib diisi dengan benar, contoh: 0812xxxxxxx"));
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast.err(new Error("Format email belum benar, contoh: nama@gmail.com"));
    setBusy(true);
    try {
      await rpc("rpc_setting_save", { p_key: "owner_wa", p_value: w });
      await rpc("rpc_setting_save", { p_key: "owner_email", p_value: e });
      waSaved = true;
      toast.ok("Pengaturan tersimpan");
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
      <Field label="Nomor WhatsApp owner (wajib)" hint="Tombol 'Minta ACC via WhatsApp' membuka chat ke nomor ini. Contoh: 0812xxxxxxx">
        <input ref={waRef} className={inputCls} type="tel" inputMode="tel" autoComplete="tel" required value={wa} onChange={(e) => setWa(e.target.value)} placeholder="0812xxxxxxx" />
      </Field>
      <Field label="Email owner (opsional)" hint="Kalau diisi, muncul tombol 'Minta ACC via Email' sebagai cadangan WhatsApp.">
        <input className={inputCls} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gmail.com" />
      </Field>
      <Button type="submit" className="w-full" busy={busy}>
        Simpan Pengaturan
      </Button>
      {toast.node}
    </form>
  );
}

/**
 * Popup wajib untuk owner setelah login: muncul selama nomor WhatsApp owner belum tersimpan.
 * Tidak bisa ditutup sebelum pengaturan disimpan. Setelah tersimpan, tidak muncul lagi.
 */
export function OwnerSetupGate() {
  const { me } = useApp();
  const owner = me?.role === "owner" && !demoRole();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!owner || waSaved) return;
    let stale = false;
    loadSettings()
      .then((s) => {
        waSaved = validWa(s.wa);
        if (!stale) setOpen(!waSaved);
      })
      .catch(() => {}); // gagal memuat (mis. offline): jangan kunci layar
    return () => {
      stale = true;
    };
  }, [owner]);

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
            Atur tujuan permintaan ACC
          </h2>
          <p className="text-sm text-white/80 mt-1">
            Outlet mengirim permintaan barang ke WhatsApp owner. Isi nomor WA dulu sebelum memakai aplikasi. Bisa diubah nanti di <b>Akun Saya</b>.
          </p>
        </div>
        <div className="p-5" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}>
          <OwnerSettingsForm autoFocus onSaved={() => setOpen(false)} />
        </div>
      </div>
    </div>
  );
}

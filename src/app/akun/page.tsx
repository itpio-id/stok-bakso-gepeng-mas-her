"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Button, Card, Field, inputCls, SectionTitle, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { rpc, supabase } from "@/lib/supabase";
import { ROLE_LABEL } from "@/lib/types";

export default function AkunPage() {
  return (
    <Page title="Akun Saya" wide>
      <Info />
    </Page>
  );
}

function Info() {
  const { me, locName, signOut } = useApp();
  const router = useRouter();
  const owner = me!.role === "owner";
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
      <div className="space-y-4">
        <Card>
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-ink text-gold grid place-items-center text-xl font-black" aria-hidden>
              {me!.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="text-xl font-black leading-tight">{me!.name}</div>
              <div className="text-sm text-muted truncate">{me!.email}</div>
            </div>
          </div>
          <div className="mt-3 text-sm">
            Peran: <b>{ROLE_LABEL[me!.role]}</b>
            {me!.location_id && (
              <>
                {" "}· Lokasi: <b>{locName(me!.location_id)}</b>
              </>
            )}
          </div>
        </Card>
        <Card className="text-sm space-y-1">
          <b>Pasang di layar HP</b>
          <p>Android (Chrome): menu ⋮ → <i>Tambahkan ke layar utama</i>.</p>
          <p>iPhone (Safari): tombol Bagikan → <i>Tambah ke Layar Utama</i>.</p>
        </Card>
        <Button
          variant="danger"
          className="w-full"
          onClick={async () => {
            await signOut();
            router.replace("/login/");
          }}
        >
          Keluar
        </Button>
        <p className="text-xs text-center text-muted">Ada kendala aplikasi? Hubungi itpio.id</p>
      </div>

      {owner && (
        <div className="space-y-4">
          <OwnerSettings />
          <SectionTitle title="Panduan" sub="Cara pakai aplikasi & alur kerja bergambar" />
          <Link
            href="/panduan/"
            className="flex items-center gap-3 rounded-2xl bg-white border border-line p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-cream grid place-items-center text-xl" aria-hidden>
              📖
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">Buka Panduan</span>
              <span className="block text-xs text-muted">Untuk melatih staf baru. Hanya bisa dilihat owner.</span>
            </span>
            <span className="text-brand font-bold" aria-hidden>
              →
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

/** Pengaturan khusus owner: tujuan permintaan ACC (WhatsApp & email) */
function OwnerSettings() {
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  useEffect(() => {
    supabase
      .from("settings")
      .select("key,value")
      .in("key", ["owner_wa", "owner_email"])
      .then(({ data }) => {
        const m = Object.fromEntries((data || []).map((r: { key: string; value: string }) => [r.key, r.value || ""]));
        setWa(m.owner_wa || "");
        setEmail(m.owner_email || "");
      });
  }, []);

  async function save() {
    const e = email.trim().toLowerCase();
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast.err(new Error("Format email belum benar, contoh: nama@gmail.com"));
    setBusy(true);
    try {
      await rpc("rpc_setting_save", { p_key: "owner_wa", p_value: wa.replace(/[^\d+]/g, "") });
      await rpc("rpc_setting_save", { p_key: "owner_email", p_value: e });
      toast.ok("Pengaturan tersimpan");
    } catch (err) {
      toast.err(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SectionTitle title="Pengaturan" sub="Khusus owner. Tujuan pesan saat outlet minta ACC order." />
      <Card className="space-y-3">
        <Field label="Nomor WhatsApp" hint="Tombol 'Minta ACC via WhatsApp' membuka chat ke nomor ini. Contoh: 0812xxxxxxx">
          <input className={inputCls} type="tel" inputMode="tel" autoComplete="tel" value={wa} onChange={(e) => setWa(e.target.value)} />
        </Field>
        <Field label="Email" hint="Opsional. Kalau diisi, muncul tombol 'Minta ACC via Email' sebagai cadangan WhatsApp.">
          <input className={inputCls} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gmail.com" />
        </Field>
        <Button className="w-full" onClick={save} busy={busy}>
          Simpan Pengaturan
        </Button>
      </Card>
      {toast.node}
    </>
  );
}

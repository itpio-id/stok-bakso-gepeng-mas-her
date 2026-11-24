"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Page } from "@/components/Shell";
import { OwnerSettingsForm } from "@/components/OwnerSettings";
import { Button, Card, SectionTitle } from "@/components/ui";
import { useApp } from "@/lib/app-context";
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

function OwnerSettings() {
  return (
    <>
      <SectionTitle title="Pengaturan" sub="Khusus owner. Nomor WA Anda untuk menerima permintaan ACC dari outlet." />
      <Card>
        <OwnerSettingsForm />
      </Card>
    </>
  );
}

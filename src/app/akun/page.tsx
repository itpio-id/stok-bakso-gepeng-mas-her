"use client";

import { useRouter } from "next/navigation";
import { Page } from "@/components/Shell";
import { Button, Card } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { ROLE_LABEL } from "@/lib/types";

export default function AkunPage() {
  return (
    <Page title="Akun Saya">
      <Info />
    </Page>
  );
}

function Info() {
  const { me, locName, signOut } = useApp();
  const router = useRouter();
  return (
    <>
      <Card>
        <div className="text-xl font-black">{me!.name}</div>
        <div className="text-sm text-muted">{me!.email}</div>
        <div className="mt-2 text-sm">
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
    </>
  );
}

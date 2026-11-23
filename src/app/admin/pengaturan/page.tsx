"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Button, Card, Field, inputCls, useToast } from "@/components/ui";
import { rpc, supabase } from "@/lib/supabase";

export default function PengaturanPage() {
  return (
    <Page title="Pengaturan" roles={["owner"]} back="/menu/">
      <Settings />
    </Page>
  );
}

function Settings() {
  const [wa, setWa] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  useEffect(() => {
    supabase.from("settings").select("value").eq("key", "owner_wa").maybeSingle().then(({ data }) => setWa(data?.value || ""));
  }, []);

  async function save() {
    setBusy(true);
    try {
      await rpc("rpc_setting_save", { p_key: "owner_wa", p_value: wa.replace(/[^\d+]/g, "") });
      toast.ok("Tersimpan");
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3">
      <Field label="Nomor WhatsApp untuk ACC order" hint="Tombol 'Minta ACC via WhatsApp' akan membuka chat ke nomor ini. Contoh: 0812xxxxxxx">
        <input className={inputCls} type="tel" inputMode="tel" value={wa} onChange={(e) => setWa(e.target.value)} />
      </Field>
      <Button className="w-full" onClick={save} busy={busy}>Simpan</Button>
      {toast.node}
    </Card>
  );
}

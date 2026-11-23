"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Field, inputCls, Spinner, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { fmtTime } from "@/lib/format";
import { rpc, supabase } from "@/lib/supabase";
import { ROLE_LABEL, type Role, type Staff } from "@/lib/types";

export default function StafPage() {
  return (
    <Page title="Staf & Akses" roles={["owner"]} back="/menu/">
      <StaffAdmin />
    </Page>
  );
}

const empty = { id: null as string | null, email: "", name: "", role: "outlet" as Role, location_id: "putroagung", active: true };

function StaffAdmin() {
  const { locations, locName, me } = useApp();
  const [rows, setRows] = useState<Staff[] | null>(null);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = () =>
    supabase
      .from("staff")
      .select("*")
      .order("active", { ascending: false })
      .order("role")
      .order("name")
      .then(({ data }) => setRows((data as Staff[]) || []));
  useEffect(() => {
    load();
  }, []);

  async function save() {
    if (!form) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return toast.err(new Error("Email Gmail tidak valid"));
    if (!form.name.trim()) return toast.err(new Error("Nama wajib diisi"));
    setBusy(true);
    try {
      await rpc("rpc_staff_save", {
        p_id: form.id,
        p_email: form.email,
        p_name: form.name,
        p_role: form.role,
        p_location: form.role === "outlet" ? form.location_id : form.role === "dapur" ? "dapur" : null,
        p_active: form.active,
      });
      toast.ok("Tersimpan");
      setForm(null);
      load();
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  if (form)
    return (
      <Card className="space-y-3">
        <h2 className="font-bold text-lg">{form.id ? "Ubah staf" : "Tambah staf"}</h2>
        <Field label="Gmail" hint="Gmail yang dipakai staf untuk login. Harus sama persis.">
          <input className={inputCls} type="email" inputMode="email" autoCapitalize="none" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Nama" hint="Nama ini yang tercatat di setiap input.">
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Peran" hint="Owner: semua akses. Supervisor: semua kecuali staf & item. Dapur: produksi & kirim. Outlet: order, terima, sisa.">
          <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </Field>
        {form.role === "outlet" && (
          <Field label="Outlet">
            <select className={inputCls} value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })}>
              {locations.filter((l) => l.kind === "outlet").map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </Field>
        )}
        <label className="flex items-center gap-3">
          <input type="checkbox" className="w-5 h-5 accent-[#d62718]" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} disabled={form.id === me!.id} />
          <span>
            Aktif <span className="text-xs text-muted">(matikan untuk staf yang keluar, riwayatnya tetap tersimpan)</span>
          </span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setForm(null)}>Batal</Button>
          <Button onClick={save} busy={busy}>Simpan</Button>
        </div>
        {toast.node}
      </Card>
    );

  return (
    <>
      <Button className="w-full" onClick={() => setForm({ ...empty })}>+ Tambah Staf</Button>
      {!rows ? <Spinner /> : (
        <ul className="space-y-2">
          {rows.map((s) => (
            <li key={s.id}>
              <button
                className={`w-full text-left rounded-2xl bg-white border border-line p-3 ${s.active ? "" : "opacity-50"}`}
                onClick={() =>
                  s.locked
                    ? toast.err(new Error("Akun developer terkunci, tidak bisa diubah atau dinonaktifkan."))
                    : setForm({ id: s.id, email: s.email, name: s.name, role: s.role, location_id: s.location_id || "putroagung", active: s.active })
                }
              >
                <div className="flex justify-between gap-2">
                  <b>{s.name}</b>
                  <span className="flex gap-1">
                    <Badge tone={s.role === "owner" ? "red" : s.role === "supervisor" ? "yellow" : "gray"}>{ROLE_LABEL[s.role]}</Badge>
                    {!s.active && <Badge>Nonaktif</Badge>}
                    {s.locked && <Badge tone="blue">🔒 Terkunci</Badge>}
                  </span>
                </div>
                <div className="text-xs text-muted">
                  {s.email}
                  {s.location_id && ` · ${locName(s.location_id)}`}
                  {` · login terakhir ${s.last_login ? fmtTime(s.last_login) : "belum pernah"}`}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {toast.node}
    </>
  );
}

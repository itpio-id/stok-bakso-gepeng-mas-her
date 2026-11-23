"use client";

import { useState } from "react";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Field, Hint, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { rpc } from "@/lib/supabase";
import type { Item } from "@/lib/types";

export default function ItemAdminPage() {
  return (
    <Page title="Item & Minimum" roles={["owner"]} back="/menu/">
      <ItemAdmin />
    </Page>
  );
}

type Form = { id: number | null; name: string; unit: string; active: boolean; sort: string; mins: Record<string, string> };

function ItemAdmin() {
  const { allItems, locations, minimums, reloadMaster } = useApp();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const minOf = (item: number, loc: string) => Number(minimums.find((m) => m.item_id === item && m.location_id === loc)?.min_qty || 0);

  function edit(it?: Item) {
    const mins: Record<string, string> = {};
    locations.forEach((l) => (mins[l.id] = String(it ? minOf(it.id, l.id) : 0)));
    setForm(
      it
        ? { id: it.id, name: it.name, unit: it.unit, active: it.active, sort: String(it.sort), mins }
        : { id: null, name: "", unit: "Pcs", active: true, sort: String(allItems.length + 1), mins },
    );
  }

  async function save() {
    if (!form) return;
    if (!form.name.trim()) return toast.err(new Error("Nama item wajib diisi"));
    setBusy(true);
    try {
      const id = await rpc<number>("rpc_item_save", { p_id: form.id, p_name: form.name, p_unit: form.unit, p_active: form.active, p_sort: Number(form.sort) || null });
      for (const l of locations) {
        const v = Number(form.mins[l.id] || 0);
        if (form.id === null || v !== minOf(form.id, l.id)) await rpc("rpc_min_save", { p_item: id, p_location: l.id, p_min: v });
      }
      await reloadMaster();
      toast.ok("Item tersimpan");
      setForm(null);
    } catch (e) {
      toast.err(e);
    } finally {
      setBusy(false);
    }
  }

  if (form)
    return (
      <Card className="space-y-3">
        <h2 className="font-bold text-lg">{form.id ? "Ubah item" : "Tambah item"}</h2>
        <Field label="Nama item" hint="Pakai nama yang konsisten, mis. 'Bakso Gepeng'.">
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Satuan" hint="Satuan tetap, tidak bisa campur.">
            <select className={inputCls} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              {["Pcs", "Bal", "Bungkus", "Kg", "Liter", "Porsi"].map((u) => <option key={u}>{u}</option>)}
            </select>
          </Field>
          <Field label="Urutan" hint="Posisi di daftar.">
            <input className={inputCls} type="number" value={form.sort} onChange={(e) => setForm({ ...form, sort: e.target.value })} />
          </Field>
        </div>
        <div>
          <span className="block text-sm font-semibold mb-1">Batas minimum stok</span>
          <Hint>Kalau stok di bawah angka ini, muncul peringatan merah. 0 = tanpa peringatan.</Hint>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {locations.map((l) => (
              <label key={l.id} className="text-xs">
                {l.name}
                <input className={inputCls} type="number" inputMode="decimal" min={0} value={form.mins[l.id]} onChange={(e) => setForm({ ...form, mins: { ...form.mins, [l.id]: e.target.value } })} />
              </label>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="w-5 h-5 accent-[#d62718]" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          <span>Aktif <span className="text-xs text-muted">(matikan kalau item tidak dijual lagi, riwayat tetap ada)</span></span>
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
      <Button className="w-full" onClick={() => edit()}>+ Tambah Item</Button>
      <div className="rounded-2xl bg-white border border-line overflow-x-auto">
        <table className="report">
          <thead>
            <tr>
              <th>Item</th>
              {locations.map((l) => <th key={l.id} className="num">Min {l.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {allItems.map((it) => (
              <tr key={it.id} onClick={() => edit(it)} className={`cursor-pointer active:bg-cream ${it.active ? "" : "opacity-50"}`}>
                <td>
                  {it.name} <span className="text-xs text-muted">{it.unit}</span> {!it.active && <Badge>Nonaktif</Badge>}
                </td>
                {locations.map((l) => <td key={l.id} className="num">{minOf(it.id, l.id) || "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Hint>Ketuk item untuk mengubah nama, satuan, atau batas minimum.</Hint>
      {toast.node}
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BizDate, FormLayout, ItemQtyList, LocationSelect, stockInfo, Summary, summaryLines, toLines, type Qty } from "@/components/forms";
import { Page } from "@/components/Shell";
import { Button, Field, inputCls, useToast } from "@/components/ui";
import { useApp } from "@/lib/app-context";
import { useStock } from "@/lib/hooks";
import { rpc } from "@/lib/supabase";
import { isBoss } from "@/lib/types";

export default function OrderBaruPage() {
  return (
    <Page title="Buat Order" back="/order/" roles={["owner", "supervisor", "outlet"]} wide>
      <Form />
    </Page>
  );
}

function Form() {
  const { me, locName, bump, items } = useApp();
  const router = useRouter();
  const { stock, loaded } = useStock();
  const boss = isBoss(me!.role);
  const [outlet, setOutlet] = useState(me!.location_id || "putroagung");
  const [q, setQ] = useState<Qty>({});
  const [note, setNote] = useState("");
  const [approve, setApprove] = useState(false);
  const [date, setDate] = useState(me!.today);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function save() {
    const lines = toLines(q).filter((l) => l.qty > 0);
    if (!lines.length) return toast.err(new Error("Isi minimal 1 item"));
    setBusy(true);
    try {
      const id = await rpc<number>("rpc_order_create", {
        p_outlet: outlet,
        p_lines: lines,
        p_note: note || null,
        p_approve: boss && approve,
        p_date: date,
      });
      bump();
      router.replace(`/order/detail/?id=${id}&baru=1`);
    } catch (e) {
      toast.err(e);
      setBusy(false);
    }
  }

  const lines = summaryLines(q, items);

  return (
    <>
      <FormLayout
        top={
          <>
            {boss ? (
              <LocationSelect value={outlet} onChange={setOutlet} kind="outlet" label="Untuk outlet" hint="Pilih outlet yang meminta barang." />
            ) : (
              <p className="text-sm rounded-2xl bg-white border border-line px-4 py-3">
                Order untuk outlet <b>{locName(outlet)}</b>
              </p>
            )}
            <BizDate value={date} onChange={setDate} />
          </>
        }
        items={
          <ItemQtyList
            value={q}
            onChange={setQ}
            info={stockInfo(stock, [{ id: outlet, label: locName(outlet) }, { id: "dapur", label: "Dapur" }], loaded)}
            hint="Ketik jumlah yang diminta dari dapur. Kosongkan barang yang tidak perlu."
          />
        }
        bottom={
          <>
            <Field label="Catatan (opsional)" hint="Contoh: untuk acara besok, tolong kirim sebelum jam 10.">
              <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            {boss && (
              <label className="flex items-start gap-3 bg-white border border-line rounded-2xl p-3 cursor-pointer">
                <input type="checkbox" className="w-5 h-5 mt-0.5 accent-[#d62718]" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
                <span>
                  <b>Langsung ACC</b>
                  <span className="block text-xs text-muted">Untuk order mendesak. Dapur bisa langsung mengirim.</span>
                </span>
              </label>
            )}
          </>
        }
        summary={<Summary title={`Order ${locName(outlet)}`} lines={lines} footer="Setelah order dibuat, tekan tombol WhatsApp untuk minta ACC owner." />}
        status={<><b className="text-ink">{lines.length}</b> barang diminta</>}
        submit={
          <Button className="w-full" onClick={save} busy={busy}>
            Kirim Order
          </Button>
        }
      />
      {toast.node}
    </>
  );
}

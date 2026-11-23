"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-context";

const TZ = "Asia/Jakarta";

function dayLabel(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Jam sekarang (WIB), diperbarui tiap 15 detik. Kosong saat render pertama agar tidak beda dengan HTML statis. */
function useClock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TZ }));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Tanggal & jam input, sebaris dengan judul halaman.
 * Tanggal terisi otomatis (hari berganti jam 04.00). Hanya owner yang bisa mengganti, untuk input yang terlewat.
 * `tone="dark"` dipakai di header hitam (HP), `tone="light"` di samping judul (laptop).
 */
export function DateStamp({ value, onChange, tone }: { value: string; onChange: (v: string) => void; tone: "dark" | "light" }) {
  const { me } = useApp();
  const time = useClock();
  const ref = useRef<HTMLInputElement>(null);
  const today = me!.today;
  const d = value || today;
  const past = d !== today;
  const owner = me!.role === "owner";

  const text = (
    <>
      <span aria-hidden>📅</span>
      <span>{dayLabel(d)}</span>
      {time && <span className={tone === "dark" ? "text-white/60" : "text-muted"}>· {time}</span>}
      {owner && (
        <span aria-hidden className="opacity-70">
          ✎
        </span>
      )}
    </>
  );

  const base =
    tone === "dark"
      ? `inline-flex items-center gap-1 text-xs font-semibold leading-none ${past ? "text-gold" : "text-white/85"}`
      : `inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-sm font-semibold whitespace-nowrap border ${past ? "bg-gold/20 border-gold text-ink" : "bg-white border-line text-ink"}`;

  if (!owner)
    return (
      <span className={base} title="Tanggal terisi otomatis (hari berganti jam 04.00)">
        {text}
      </span>
    );

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        className={`${base} cursor-pointer ${tone === "light" ? "hover:border-ink" : "hover:text-white"}`}
        onClick={() => {
          const el = ref.current;
          if (!el) return;
          try {
            el.showPicker();
          } catch {
            el.focus();
            el.click();
          }
        }}
        aria-label={`Tanggal ${dayLabel(d)}. Ketuk untuk mengganti tanggal (khusus owner)`}
        title={past ? "Tanggal mundur (input yang terlewat). Ketuk untuk mengganti." : "Ketuk untuk mengganti tanggal (khusus owner)"}
      >
        {text}
        {past && tone === "light" && <span className="ml-1 text-[11px] font-bold uppercase tracking-wide text-brand">mundur</span>}
      </button>
      <input
        ref={ref}
        type="date"
        tabIndex={-1}
        aria-hidden
        className="absolute inset-0 opacity-0 pointer-events-none"
        value={d}
        max={today}
        onChange={(e) => onChange(e.target.value || today)}
      />
    </span>
  );
}

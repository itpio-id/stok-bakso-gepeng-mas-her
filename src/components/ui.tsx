"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function Card({ children, className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-2xl bg-white border border-line shadow-sm p-4 ${className}`} {...rest}>
      {children}
    </div>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "wa";
  busy?: boolean;
};

export function Button({ variant = "primary", busy, className = "", children, disabled, ...rest }: BtnProps) {
  const styles: Record<string, string> = {
    primary: "bg-brand text-white active:bg-brand-dark",
    secondary: "bg-white text-ink border border-line active:bg-cream",
    danger: "bg-white text-brand border border-brand active:bg-red-50",
    ghost: "bg-transparent text-ink underline",
    wa: "bg-[#25D366] text-white active:bg-[#1ebe5a]",
  };
  return (
    <button
      className={`min-h-12 px-5 rounded-full font-semibold text-base disabled:opacity-50 transition ${styles[variant]} ${className}`}
      disabled={disabled || busy}
      {...rest}
    >
      {busy ? "Menyimpan…" : children}
    </button>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted mt-1 leading-snug">{children}</p>;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold mb-1">{label}</span>
      {children}
      {hint && <Hint>{hint}</Hint>}
    </label>
  );
}

export const inputCls =
  "w-full min-h-12 rounded-xl border border-line bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-gold";

export function Badge({ tone = "gray", children }: { tone?: "gray" | "red" | "green" | "yellow" | "blue"; children: React.ReactNode }) {
  const t: Record<string, string> = {
    gray: "bg-gray-100 text-gray-700",
    red: "bg-red-100 text-red-700",
    green: "bg-green-100 text-green-800",
    yellow: "bg-yellow-100 text-yellow-800",
    blue: "bg-blue-100 text-blue-800",
  };
  return <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${t[tone]}`}>{children}</span>;
}

export function Alert({ tone = "red", children }: { tone?: "red" | "yellow" | "green"; children: React.ReactNode }) {
  const t: Record<string, string> = {
    red: "bg-red-50 border-red-300 text-red-800",
    yellow: "bg-yellow-50 border-yellow-300 text-yellow-900",
    green: "bg-green-50 border-green-300 text-green-800",
  };
  return <div className={`border rounded-xl px-3 py-2 text-sm ${t[tone]}`}>{children}</div>;
}

/** Kartu fitur: ikon dalam kotak lembut, judul tebal, deskripsi, tautan "Buka →" */
export function Tile({ href, icon, label, sub, tone }: { href: string; icon: string; label: string; sub?: string; tone?: "red" }) {
  return (
    <Link
      href={href}
      className={`group rounded-2xl p-4 bg-white border shadow-sm flex flex-col gap-2 hover:shadow-md active:scale-[0.98] transition ${
        tone === "red" ? "border-brand ring-1 ring-brand/20" : "border-line"
      }`}
    >
      <span className={`w-11 h-11 rounded-xl grid place-items-center text-xl ${tone === "red" ? "bg-brand text-white" : "bg-cream"}`} aria-hidden>
        {icon}
      </span>
      <span className="font-bold leading-tight">{label}</span>
      {sub && <span className="text-xs text-muted leading-snug">{sub}</span>}
      <span className="mt-auto pt-1 text-xs font-semibold text-brand group-hover:underline">Buka →</span>
    </Link>
  );
}

/** Ikon menu ala aplikasi kasir: kotak ikon + label kecil, dipakai dalam grid 4 kolom */
export function MenuIcon({ href, icon, label, badge }: { href: string; icon: string; label: string; badge?: number }) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1.5 text-center active:scale-95 transition">
      <span className="relative w-14 h-14 rounded-2xl bg-white border border-line shadow-sm grid place-items-center text-2xl" aria-hidden>
        {icon}
        {!!badge && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-brand text-white text-[11px] font-bold grid place-items-center">
            {badge}
          </span>
        )}
      </span>
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
    </Link>
  );
}

export function MenuGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-4 md:grid-cols-6 gap-x-2 gap-y-4">{children}</div>;
}

/** Angka ringkasan */
export function StatCard({ label, value, href, tone }: { label: string; value: React.ReactNode; href?: string; tone?: "red" }) {
  const body = (
    <div className="px-3 py-2">
      <div className={`text-xl md:text-2xl font-black ${tone === "red" ? "text-brand" : ""}`}>{value}</div>
      <div className="text-[11px] text-muted leading-tight">{label}</div>
    </div>
  );
  return href ? (
    <Link href={href} className="block hover:bg-cream/60 rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-2 pt-2">
      <div>
        <h2 className="text-lg font-black leading-tight">{title}</h2>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-center text-muted py-8 text-sm">{children}</p>;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <div className="w-8 h-8 rounded-full border-4 border-gold border-t-brand animate-spin" />
    </div>
  );
}

/** Pesan sukses/gagal singkat */
export function useToast() {
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div
      className={`fixed left-4 right-4 bottom-24 z-50 rounded-xl px-4 py-3 text-white font-semibold shadow-lg max-w-md mx-auto ${
        msg.ok ? "bg-green-700" : "bg-red-700"
      }`}
      role="status"
    >
      {msg.text}
    </div>
  ) : null;
  return {
    node,
    ok: (text: string) => setMsg({ text, ok: true }),
    err: (e: unknown) => setMsg({ text: e instanceof Error ? e.message : String(e), ok: false }),
  };
}

/** Panah dropdown besar & tebal (mudah terlihat di HP). Taruh di dalam pembungkus `relative` sebuah <select>. */
export function SelectArrow() {
  return (
    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-cream text-ink grid place-items-center" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

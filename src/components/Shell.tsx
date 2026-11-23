"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "@/lib/app-context";
import { configured } from "@/lib/supabase";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { Logo } from "./Logo";
import { Spinner } from "./ui";

type NavItem = { href: string; label: string; icon: string };

function navFor(role: Role): NavItem[] {
  if (role === "owner" || role === "supervisor")
    return [
      { href: "/", label: "Beranda", icon: "🏠" },
      { href: "/order/", label: "Order", icon: "🧾" },
      { href: "/stok/", label: "Stok", icon: "📦" },
      { href: "/laporan/", label: "Laporan", icon: "📊" },
      { href: "/menu/", label: "Menu", icon: "☰" },
    ];
  if (role === "dapur")
    return [
      { href: "/", label: "Beranda", icon: "🏠" },
      { href: "/produksi/", label: "Produksi", icon: "🍲" },
      { href: "/order/", label: "Kirim", icon: "🚚" },
      { href: "/stok/", label: "Stok", icon: "📦" },
      { href: "/rusak/", label: "Rusak", icon: "🗑️" },
    ];
  return [
    { href: "/", label: "Beranda", icon: "🏠" },
    { href: "/order/", label: "Order", icon: "🧾" },
    { href: "/sisa/", label: "Sisa", icon: "📝" },
    { href: "/stok/", label: "Stok", icon: "📦" },
    { href: "/rusak/", label: "Rusak", icon: "🗑️" },
  ];
}

export function Page({
  title,
  roles,
  back,
  children,
}: {
  title: string;
  roles?: Role[];
  back?: string;
  children: React.ReactNode;
}) {
  const { ready, me, session, notRegistered, signOut } = useApp();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (ready && configured && !session) {
      sessionStorage.setItem("next", location.pathname + location.search);
      router.replace("/login/");
    }
  }, [ready, session, router]);

  if (!configured)
    return (
      <Center>
        <p className="font-bold text-lg">Aplikasi belum dihubungkan ke Supabase.</p>
        <p className="text-sm text-muted mt-2">Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di file .env.local lalu build ulang.</p>
      </Center>
    );

  if (!ready || (session && !me && !notRegistered)) return <Spinner />;

  if (notRegistered)
    return (
      <Center>
        <Logo size={80} />
        <p className="font-bold text-lg mt-4">Akun belum terdaftar</p>
        <p className="text-sm text-muted mt-2">
          Gmail <b>{session?.user?.email}</b> belum didaftarkan atau sudah dinonaktifkan. Minta owner menambahkan Gmail ini di menu Staf.
        </p>
        <button onClick={signOut} className="mt-6 underline">
          Login dengan akun lain
        </button>
      </Center>
    );

  if (!me) return <Spinner />;

  const allowed = !roles || roles.includes(me.role);
  const nav = navFor(me.role);

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-30 bg-ink text-white no-print">
        <div className="max-w-2xl mx-auto flex items-center gap-3 px-4 h-14">
          {back ? (
            <button onClick={() => (history.length > 1 ? router.back() : router.push(back))} className="text-2xl -ml-1 px-1" aria-label="Kembali">
              ‹
            </button>
          ) : (
            <Logo size={34} />
          )}
          <h1 className="font-bold text-lg truncate flex-1">{title}</h1>
          <Link href="/akun/" className="text-right leading-tight">
            <span className="block text-sm font-semibold text-gold">{me.name}</span>
            <span className="block text-[11px] text-white/70">{ROLE_LABEL[me.role]}</span>
          </Link>
        </div>
        <div className="h-1 bg-brand" />
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        {allowed ? children : <p className="text-center py-10">Halaman ini tidak tersedia untuk peran Anda.</p>}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line no-print" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="max-w-2xl mx-auto grid grid-cols-5">
          {nav.map((n) => {
            const active = n.href === "/" ? path === "/" : path?.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`flex flex-col items-center py-2 text-xs ${active ? "text-brand font-bold" : "text-muted"}`}>
                <span className="text-xl" aria-hidden>
                  {n.icon}
                </span>
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh flex flex-col items-center justify-center text-center px-6 max-w-sm mx-auto">{children}</div>;
}

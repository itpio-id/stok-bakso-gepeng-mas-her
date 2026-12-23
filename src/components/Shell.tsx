"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "@/lib/app-context";
import { configured } from "@/lib/supabase";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { DateStamp } from "./DateStamp";
import { Logo } from "./Logo";
import { MadeBy } from "./MadeBy";
import { OwnerSetupGate } from "./OwnerSettings";
import { Spinner } from "./ui";

type NavItem = { href: string; label: string; icon: string };

/** Menu utama (atas di laptop, bawah di HP). Beranda hanya menampilkan menu yang TIDAK ada di sini. */
export function navFor(role: Role): NavItem[] {
  if (role === "owner" || role === "supervisor")
    return [
      { href: "/", label: "Beranda", icon: "🏠" },
      { href: "/order/", label: "Order", icon: "🧾" },
      { href: "/produksi/", label: "Produksi", icon: "🍲" },
      { href: "/laporan/", label: "Laporan", icon: "📊" },
    ];
  if (role === "dapur")
    return [
      { href: "/", label: "Beranda", icon: "🏠" },
      { href: "/produksi/", label: "Produksi", icon: "🍲" },
      { href: "/order/", label: "Order", icon: "🚚" },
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
  wide,
  date,
  onDate,
  children,
}: {
  title: string;
  roles?: Role[];
  back?: string;
  /** Lebar penuh (beranda, stok, laporan). Default: lebar form yang nyaman dibaca. */
  wide?: boolean;
  /** Tanggal input (form). Kalau diisi, tanggal & jam tampil sebaris dengan judul. "" = hari ini. */
  date?: string;
  onDate?: (v: string) => void;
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

  // Kredit ikut di layar muat: inilah HTML statis yang dibaca mesin pencari & AI tanpa menjalankan JavaScript
  if (!ready || (session && !me && !notRegistered))
    return (
      <>
        <Spinner />
        <MadeBy />
      </>
    );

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
        <MadeBy className="mt-10" />
      </Center>
    );

  if (!me) return <Spinner />;

  const allowed = !roles || roles.includes(me.role);
  const nav = navFor(me.role);
  const owner = me.role === "owner";
  const stamp = (tone: "dark" | "light") => (onDate ? <DateStamp value={date ?? ""} onChange={onDate} tone={tone} /> : null);

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <header className="sticky top-0 z-30 bg-ink text-white no-print">
        <div className="max-w-6xl mx-auto flex items-center gap-3 px-4 h-14 md:h-16">
          {back ? (
            <button onClick={() => (history.length > 1 ? router.back() : router.push(back))} className="text-2xl -ml-1 px-1 md:hidden" aria-label="Kembali">
              ‹
            </button>
          ) : (
            <Link href="/" className="md:hidden">
              <Logo size={34} />
            </Link>
          )}
          <Link href="/" className="hidden md:flex items-center gap-2 shrink-0">
            <Logo size={40} />
            <span className="font-black leading-tight text-gold">
              Stok
              <span className="block text-xs font-semibold text-white/80">Bakso Gepeng Mas Her</span>
            </span>
          </Link>
          <div className="flex-1 min-w-0 md:hidden">
            <h1 className="font-bold text-lg leading-tight truncate">{title}</h1>
            {onDate && <div className="mt-0.5">{stamp("dark")}</div>}
          </div>
          {/* Menu horizontal untuk layar lebar */}
          <nav className="hidden md:flex flex-1 justify-center gap-1">
            {nav.map((n) => {
              const active = n.href === "/" ? path === "/" : path?.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${active ? "bg-brand text-white" : "text-white/80 hover:text-white hover:bg-white/10"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          {owner ? (
            // Owner: tombol bulat merah → Akun Saya (pengaturan WA/email, panduan)
            <Link
              href="/akun/"
              aria-label="Akun Saya & Pengaturan"
              className={`shrink-0 flex items-center gap-2 rounded-full bg-brand pl-1 pr-3 py-1 shadow-[0_2px_0_rgba(0,0,0,0.35)] ring-2 ring-transparent hover:ring-gold focus-visible:ring-gold transition cursor-pointer ${path?.startsWith("/akun") ? "ring-gold" : ""}`}
            >
              <span className="w-8 h-8 rounded-full bg-white text-brand grid place-items-center font-black" aria-hidden>
                {me.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-left leading-tight">
                <span className="block text-sm font-bold text-white max-w-[7rem] truncate">{me.name}</span>
                <span className="block text-[11px] text-white/85">{ROLE_LABEL[me.role]} · ⚙</span>
              </span>
            </Link>
          ) : (
            // Staf: hanya nama & jabatan (tidak bisa diklik)
            <div className="shrink-0 text-right leading-tight">
              <span className="block text-sm font-semibold text-gold max-w-[8rem] truncate">{me.name}</span>
              <span className="block text-[11px] text-white/70">{ROLE_LABEL[me.role]}</span>
            </div>
          )}
        </div>
        <div className="h-1 bg-brand" />
      </header>

      <main className={`${wide ? "max-w-6xl" : "max-w-3xl"} mx-auto px-4 py-4 md:py-6 space-y-4`}>
        {/* Judul halaman (layar lebar) */}
        <div className="hidden md:flex items-center gap-3 no-print">
          {back && (
            <button onClick={() => (history.length > 1 ? router.back() : router.push(back))} className="w-9 h-9 rounded-full bg-white border border-line text-xl" aria-label="Kembali">
              ‹
            </button>
          )}
          <h1 className="text-2xl font-black">{title}</h1>
          {stamp("light")}
        </div>
        {allowed ? children : <p className="text-center py-10">Halaman ini tidak tersedia untuk peran Anda.</p>}
        <MadeBy className="pt-6" />
      </main>
      {owner && <OwnerSetupGate />}

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line no-print shadow-[0_-2px_10px_rgba(0,0,0,0.05)]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="max-w-2xl mx-auto grid" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
          {nav.map((n) => {
            const active = n.href === "/" ? path === "/" : path?.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`flex flex-col items-center py-2 text-xs ${active ? "text-brand font-bold" : "text-muted"}`}>
                <span className={`text-xl w-10 h-7 grid place-items-center rounded-full ${active ? "bg-cream" : ""}`} aria-hidden>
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

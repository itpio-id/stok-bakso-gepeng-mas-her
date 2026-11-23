"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { MadeBy } from "@/components/MadeBy";
import { useApp } from "@/lib/app-context";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const { session, ready } = useApp();
  const router = useRouter();
  const [err, setErr] = useState("");

  useEffect(() => {
    if (ready && session) {
      const next = sessionStorage.getItem("next") || "/";
      sessionStorage.removeItem("next");
      router.replace(next);
    }
  }, [ready, session, router]);

  async function login() {
    setErr("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/login/`, queryParams: { prompt: "select_account" } },
    });
    if (error) setErr(error.message);
  }

  return (
    <div className="min-h-dvh bg-ink text-white flex flex-col items-center justify-center px-6 text-center">
      <Logo size={140} />
      <h1 className="text-2xl font-black mt-6 text-gold">Stok Bakso Gepeng Mas Her</h1>
      <p className="text-white/70 mt-1 text-sm">Dapur Utama · Putroagung · Mealhub</p>
      <button
        onClick={login}
        className="mt-10 w-full max-w-xs min-h-14 rounded-2xl bg-white text-ink font-bold text-lg flex items-center justify-center gap-3 active:scale-[0.98]"
      >
        <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        Masuk dengan Google
      </button>
      <p className="text-xs text-white/60 mt-3 max-w-xs">Pakai Gmail yang sudah didaftarkan owner. Tidak perlu password lain.</p>
      {err && <p className="text-red-300 text-sm mt-4">{err}</p>}
      <a href="/privasi/" className="text-xs text-white/50 underline mt-10">
        Kebijakan Privasi
      </a>
      <MadeBy dark className="mt-3" />
    </div>
  );
}

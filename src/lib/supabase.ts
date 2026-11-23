import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder";

export const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

/** Panggil fungsi rpc_* dan lempar pesan error berbahasa Indonesia. */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(cleanError(error.message));
  return data as T;
}

export function cleanError(msg: string) {
  if (/Failed to fetch|NetworkError/i.test(msg)) return "Tidak ada koneksi internet. Coba lagi.";
  if (/staff_email_key/.test(msg)) return "Gmail ini sudah terdaftar.";
  if (/items_name_key/.test(msg)) return "Nama item sudah ada.";
  if (/JWT|expired/i.test(msg)) return "Sesi login habis. Silakan login ulang.";
  return msg;
}

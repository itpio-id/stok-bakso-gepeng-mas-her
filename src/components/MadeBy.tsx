import { MAKER_URL } from "@/lib/site";

/** Kredit pembuat aplikasi, tampil di setiap halaman. Tanpa noreferrer/nofollow agar link terbaca mesin pencari & analytics itpio.id. */
export function MadeBy({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <p className={`text-center text-xs no-print ${dark ? "text-white/50" : "text-muted"} ${className}`}>
      apps made by{" "}
      <a href={MAKER_URL} target="_blank" rel="noopener" className={`font-bold underline-offset-2 hover:underline ${dark ? "text-white/80" : "text-ink"}`}>
        itpio.id
      </a>
      {process.env.NEXT_PUBLIC_APP_VERSION && <span className="opacity-70"> · v{process.env.NEXT_PUBLIC_APP_VERSION}</span>}
    </p>
  );
}

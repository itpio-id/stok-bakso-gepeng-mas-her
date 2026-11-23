const TZ = "Asia/Jakarta";

export function fmtNum(n: number | null | undefined) {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);
}

export function fmtDate(d: string) {
  // d = 'YYYY-MM-DD'
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("id-ID", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function fmtTime(ts: string | null | undefined) {
  if (!ts) return "–";
  return new Date(ts).toLocaleString("id-ID", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ,
  });
}

/** Tanggal bisnis (ganti hari jam 04.00 WIB), format YYYY-MM-DD */
export function bizToday(now = new Date()) {
  const shifted = new Date(now.getTime() - 4 * 3600_000);
  return shifted.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function addDays(d: string, n: number) {
  const [y, m, day] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, day + n));
  return t.toISOString().slice(0, 10);
}

/** Senin dari minggu tanggal d */
export function weekStart(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, day));
  const dow = (t.getUTCDay() + 6) % 7;
  return addDays(d, -dow);
}

export function getParam(name: string) {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

/** 'YYYY-MM-DD' → '23/11/2026' (format dokumen laporan) */
export function fmtDateDoc(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

/** timestamp → '23/11/2026 14.05' (WIB) */
export function fmtStampDoc(ts: string | Date) {
  const t = typeof ts === "string" ? new Date(ts) : ts;
  const d = t.toLocaleDateString("en-CA", { timeZone: TZ });
  const h = t.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  return `${fmtDateDoc(d)} ${h}`;
}

/** 'YYYY-MM-DD' → '23 November 2026' */
export function fmtDateLong(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

"use client";

import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------
   Flowchart bergambar + animasi untuk halaman Panduan.
   - Langkah menyala bergantian (seperti barang berjalan di alur).
   - Ketuk langkah untuk berhenti di langkah itu; ketuk ▶ untuk lanjut.
   - Animasi hanya berjalan saat terlihat di layar & menghormati
     pengaturan "kurangi gerakan" di HP.
------------------------------------------------------------------- */

export type Lane = "outlet" | "boss" | "dapur" | "sistem";

export const LANE: Record<Lane, { label: string; dot: string; chip: string; ring: string }> = {
  outlet: { label: "Staf Outlet", dot: "bg-gold text-ink", chip: "bg-gold/25 text-ink", ring: "ring-gold" },
  boss: { label: "Owner / Supervisor", dot: "bg-ink text-gold", chip: "bg-ink text-white", ring: "ring-ink" },
  dapur: { label: "Staf Dapur", dot: "bg-brand text-white", chip: "bg-brand/10 text-brand-dark", ring: "ring-brand" },
  sistem: { label: "Otomatis (aplikasi)", dot: "bg-white text-ink border-2 border-dashed border-ink/40", chip: "bg-white text-muted border border-line", ring: "ring-muted" },
};

export type FlowStep = {
  lane: Lane;
  icon: string;
  title: string;
  desc: React.ReactNode;
  /** efek ke stok, mis. "Stok dapur −" */
  effect?: { text: string; tone: "plus" | "minus" | "info" };
  /** cabang keputusan (mis. ditolak) */
  branch?: { label: string; text: string };
};

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const f = () => setR(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, inView };
}

export function Flowchart({ steps, title, sub }: { steps: FlowStep[]; title: string; sub?: string }) {
  const reduced = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);

  useEffect(() => {
    if (!inView || !playing || reduced) return;
    const t = setInterval(() => setActive((a) => (a + 1) % (steps.length + 1)), 1600);
    return () => clearInterval(t);
  }, [inView, playing, reduced, steps.length]);

  // saat "kurangi gerakan": semua langkah tampil menyala, tanpa animasi berjalan
  const done = (i: number) => reduced || i < active;
  const lanes = [...new Set(steps.map((s) => s.lane))];

  return (
    <div ref={ref} className="rounded-3xl bg-white border border-line shadow-sm overflow-hidden">
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-line">
        <div>
          <h3 className="font-black leading-tight">{title}</h3>
          {sub && <p className="text-xs text-muted">{sub}</p>}
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => {
              if (!playing && active >= steps.length) setActive(0);
              setPlaying((p) => !p);
            }}
            className="shrink-0 min-h-11 min-w-11 px-3 rounded-full bg-cream border border-line text-sm font-semibold cursor-pointer hover:bg-line/60 transition-colors"
            aria-label={playing ? "Jeda animasi" : "Putar animasi"}
          >
            {playing ? "❚❚ Jeda" : "▶ Putar"}
          </button>
        )}
      </div>

      {/* keterangan warna peran */}
      <div className="px-4 py-2 flex flex-wrap gap-1.5 bg-cream/50">
        {lanes.map((l) => (
          <span key={l} className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${LANE[l].chip}`}>
            {LANE[l].label}
          </span>
        ))}
      </div>

      <ol className="px-4 py-4">
        {steps.map((s, i) => {
          const lane = LANE[s.lane];
          const isActive = !reduced && i === active;
          const last = i === steps.length - 1;
          return (
            <li
              key={i}
              className={`flow-in relative flex gap-3 ${seen ? "is-in" : ""}`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {/* kolom kiri: lingkaran ikon + garis penghubung */}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setPlaying(false);
                  }}
                  aria-label={`Langkah ${i + 1}: ${s.title}`}
                  className={`relative z-10 w-12 h-12 shrink-0 rounded-2xl grid place-items-center text-xl cursor-pointer transition-[box-shadow,transform,opacity] duration-300 ${lane.dot} ${
                    isActive ? `ring-4 ring-offset-2 ${lane.ring} scale-105` : done(i) ? "" : "opacity-60"
                  }`}
                >
                  <span aria-hidden>{s.icon}</span>
                  {isActive && <span className={`flow-ping absolute inset-0 rounded-2xl ring-2 ${lane.ring}`} aria-hidden />}
                  <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-white border border-line text-[10px] font-black text-ink grid place-items-center">
                    {i + 1}
                  </span>
                </button>
                {!last && (
                  <div className="relative w-1 flex-1 min-h-6 my-1 rounded-full bg-line overflow-hidden" aria-hidden>
                    <div
                      className={`absolute inset-x-0 top-0 bg-ink/70 transition-[height] duration-700 ease-out ${done(i + 1) || i < active ? "h-full" : "h-0"}`}
                    />
                    {isActive && <span className="flow-runner absolute left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-brand" />}
                  </div>
                )}
              </div>

              {/* kolom kanan: isi langkah */}
              <div className={`flex-1 min-w-0 ${last ? "" : "pb-5"}`}>
                <div
                  className={`rounded-2xl border p-3 transition-colors duration-300 ${
                    isActive ? "bg-cream border-gold" : "bg-white border-line"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wide rounded-full px-2 py-0.5 ${lane.chip}`}>{lane.label}</span>
                    {s.effect && (
                      <span
                        className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${
                          s.effect.tone === "plus"
                            ? "bg-green-100 text-green-800"
                            : s.effect.tone === "minus"
                              ? "bg-red-100 text-red-800"
                              : "bg-cream text-ink border border-line"
                        }`}
                      >
                        {s.effect.text}
                      </span>
                    )}
                  </div>
                  <div className="font-bold leading-snug mt-1">{s.title}</div>
                  <div className="text-sm text-ink/80 leading-relaxed">{s.desc}</div>
                  {s.branch && (
                    <div className="mt-2 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-900">
                      <span className="font-black whitespace-nowrap">↳ {s.branch.label}</span>
                      <span>{s.branch.text}</span>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="px-4 pb-4 -mt-1 text-[11px] text-muted">Ketuk nomor langkah untuk berhenti di langkah itu.</p>
    </div>
  );
}

/* ------------------------------------------------------------------
   Peta alur barang: Dapur → Putroagung & Mealhub (SVG beranimasi)
------------------------------------------------------------------- */
export function StockMap() {
  const box = "fill-white stroke-[#ead9bf]";
  return (
    <figure className="rounded-3xl bg-ink text-white overflow-hidden shadow-sm">
      <div className="px-4 pt-4">
        <h3 className="font-black text-gold leading-tight">Peta alur barang</h3>
        <p className="text-xs text-white/70">Barang dibuat di dapur, dikirim ke outlet (outlet juga bisa saling kirim), lalu terjual. Titik merah = barang yang sedang bergerak.</p>
      </div>
      <svg viewBox="0 0 360 250" className="w-full max-w-xl mx-auto h-auto block" role="img" aria-label="Diagram: produksi masuk ke Dapur Utama, lalu dikirim ke outlet Putroagung dan Mealhub, kemudian terjual.">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#ffc20e" />
          </marker>
        </defs>

        {/* produksi → dapur */}
        <text x="180" y="22" textAnchor="middle" className="fill-white/80" fontSize="11">🍲 Produksi (stok +)</text>
        <path id="p0" d="M180 30 L180 58" className="flow-dash" stroke="#ffc20e" strokeWidth="2" fill="none" markerEnd="url(#arr)" />

        {/* Dapur */}
        <rect x="110" y="62" width="140" height="48" rx="14" className={box} strokeWidth="2" />
        <text x="180" y="83" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141414">Dapur Utama</text>
        <text x="180" y="99" textAnchor="middle" fontSize="10" fill="#6b6257">stok dapur</text>

        {/* kirim ke outlet */}
        <path id="p1" d="M150 112 C 120 140, 80 140, 75 166" className="flow-dash" stroke="#ffc20e" strokeWidth="2" fill="none" markerEnd="url(#arr)" />
        <path id="p2" d="M210 112 C 240 140, 280 140, 285 166" className="flow-dash" stroke="#ffc20e" strokeWidth="2" fill="none" markerEnd="url(#arr)" />
        <text x="180" y="146" textAnchor="middle" className="fill-white/80" fontSize="10">🚚 Kirim (permintaan di-ACC / kirim langsung)</text>

        <circle r="5" fill="#d62718" className="flow-dot">
          <animateMotion dur="2.4s" repeatCount="indefinite" path="M150 112 C 120 140, 80 140, 75 166" />
        </circle>
        <circle r="5" fill="#d62718" className="flow-dot">
          <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite" path="M210 112 C 240 140, 280 140, 285 166" />
        </circle>
        <circle r="4" fill="#d62718" className="flow-dot">
          <animateMotion dur="1.6s" repeatCount="indefinite" path="M180 30 L180 58" />
        </circle>

        {/* Outlet */}
        <rect x="10" y="170" width="130" height="48" rx="14" className={box} strokeWidth="2" />
        <text x="75" y="191" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141414">Putroagung</text>
        <text x="75" y="207" textAnchor="middle" fontSize="10" fill="#6b6257">stok outlet</text>

        <rect x="220" y="170" width="130" height="48" rx="14" className={box} strokeWidth="2" />
        <text x="285" y="191" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141414">Mealhub</text>
        <text x="285" y="207" textAnchor="middle" fontSize="10" fill="#6b6257">stok outlet</text>

        {/* antar outlet */}
        <path d="M144 200 L216 200" className="flow-dash" stroke="#ffc20e" strokeWidth="2" fill="none" markerEnd="url(#arr)" markerStart="url(#arr)" />
        <text x="180" y="192" textAnchor="middle" className="fill-white/80" fontSize="9">antar outlet</text>

        <text x="180" y="240" textAnchor="middle" className="fill-white/80" fontSize="10">📝 Terjual / terpakai dihitung dari Sisa Harian (stok −)</text>
      </svg>
    </figure>
  );
}

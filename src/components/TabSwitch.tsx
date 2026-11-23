"use client";

/**
 * Pilihan tab yang tidak pernah scroll ke samping:
 * - layar sempit (HP): dropdown
 * - layar lebar (md ke atas): tombol bulat, turun ke baris berikutnya bila tidak muat
 */
export function TabSwitch<T extends string>({
  value,
  onChange,
  options,
  label,
  tone = "ink",
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly { id: T; label: string }[];
  /** Judul pilihan, juga dibaca pembaca layar */
  label: string;
  /** Warna tombol aktif */
  tone?: "ink" | "brand";
  className?: string;
}) {
  const active = tone === "brand" ? "bg-brand text-white border-brand" : "bg-ink text-white border-ink";
  return (
    <div className={`no-print ${className}`}>
      <label className="block md:hidden">
        <span className="block text-sm font-semibold mb-1">{label}</span>
        <span className="relative block">
          <select
            className="w-full min-h-12 appearance-none rounded-2xl bg-white border border-line pl-4 pr-10 font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand"
            value={value}
            onChange={(e) => onChange(e.target.value as T)}
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
            ▾
          </span>
        </span>
      </label>
      <div className="hidden md:flex flex-wrap gap-2" role="tablist" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={o.id === value}
            onClick={() => onChange(o.id)}
            className={`whitespace-nowrap min-h-11 px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
              o.id === value ? active : "bg-white border-line hover:bg-cream"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

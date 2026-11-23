/** Logo sementara (lingkaran hitam, cincin merah, tulisan kuning). Ganti dengan /public/logo.png bila sudah ada file asli. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="Bakso Gepeng Mas Her">
      <circle cx="50" cy="50" r="48" fill="#D62718" />
      <circle cx="50" cy="50" r="42" fill="#141414" />
      <text x="50" y="40" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="17" fill="#FFC20E" stroke="#D62718" strokeWidth="1">
        BAKSO
      </text>
      <text x="50" y="59" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="16" fill="#FFC20E" stroke="#D62718" strokeWidth="1">
        GEPENG
      </text>
      <text x="50" y="76" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="13" fill="#D62718" stroke="#fff" strokeWidth="0.6">
        Mas Her
      </text>
    </svg>
  );
}

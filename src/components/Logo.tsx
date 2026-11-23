/** Logo asli Bakso Gepeng Mas Her (public/logo.png, lingkaran transparan). */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={size > 64 ? "/icon-512.png" : "/logo.png"} width={size} height={size} alt="Bakso Gepeng Mas Her" className="rounded-full shrink-0" style={{ width: size, height: size }} />
  );
}

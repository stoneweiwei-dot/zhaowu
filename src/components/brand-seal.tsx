type BrandSealProps = {
  size?: "sm" | "lg";
  className?: string;
  decorative?: boolean;
};

const HEADER_MARK_144 = "/brand-ui/header-logo-g1-144.webp";
const HEADER_MARK_288 = "/brand-ui/header-logo-g1-288.webp";

/** Header uses the approved Style G mark artwork, downscaled. The 512 PNG stays for other uses. App/PWA icons use separate square outputs. */
export function BrandSeal({ size = "sm", className = "", decorative = false }: BrandSealProps) {
  const large = size === "lg";
  return (
    <span
      className={`zhaowu-brand-seal zhaowu-brand-seal--${size} ${className}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "昭梧"}
      aria-hidden={decorative || undefined}
    >
      <img
        className="zhaowu-brand-seal__image"
        src={large ? HEADER_MARK_288 : HEADER_MARK_144}
        srcSet={`${HEADER_MARK_144} 144w, ${HEADER_MARK_288} 288w`}
        sizes={large ? "92px" : "42px"}
        alt=""
        width={large ? 92 : 42}
        height={large ? 92 : 42}
        decoding="async"
      />
    </span>
  );
}

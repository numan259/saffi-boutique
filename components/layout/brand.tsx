import { site } from "@/lib/site";

// Silver double diamond from the logo, with a magenta drape inside.
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="brand-silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2f2f4" />
          <stop offset="1" stopColor="#8e8d93" />
        </linearGradient>
        <linearGradient id="brand-magenta" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d0f7a" />
          <stop offset="1" stopColor="#c42abf" />
        </linearGradient>
      </defs>
      <path
        d="M24 2 46 24 40 30 38 28 42 24 24 6 6 24 10 28 8 30 2 24Z"
        fill="url(#brand-silver)"
      />
      <path
        d="M24 9 39 24 36 27 24 15 12 27 9 24Z"
        fill="url(#brand-silver)"
        opacity="0.75"
      />
      <path
        d="M24 16c-2.6 0-3.6 2.3-2.3 4.3-3.3 4.8-6.2 12.6-6.7 22.7h18.5c3-1.6 6.3-5 8.5-9-4.8 2.2-9 2.1-12.3.5 2.4-.2 5.8-1.3 8.3-3.6-4 .8-7.3.3-9.4-1.2-.9-2.8-1.5-5.8-2.8-9.4 1.3-2 .3-4.3-1.8-4.3Z"
        fill="url(#brand-magenta)"
      />
    </svg>
  );
}

// Header: emblem plus text wordmark. Footer: the full stacked logo.
export function BrandLockup({
  emblemSrc,
  logoSrc,
}: {
  emblemSrc?: string | null;
  logoSrc?: string | null;
}) {
  if (logoSrc)
    // eslint-disable-next-line @next/next/no-img-element -- small static brand asset
    return <img className="brand-logo" src={logoSrc} alt={site.name} />;
  return (
    <>
      {emblemSrc ? (
        // eslint-disable-next-line @next/next/no-img-element -- small static brand asset
        <img className="brand-emblem" src={emblemSrc} alt="" />
      ) : (
        <BrandMark />
      )}
      <span className="brand-text">
        <span className="brand-name">
          <span className="brand-name-first">Saffi</span>{" "}
          <span className="brand-name-second">Boutique</span>
        </span>
        <span className="brand-tagline">{site.tagline}</span>
      </span>
    </>
  );
}

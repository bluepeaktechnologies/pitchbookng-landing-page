import { useState, type ReactNode } from "react";
import { Check, MapPin, Star } from "lucide-react";
import { trackEvent } from "../../lib/analytics";
import { useNow } from "../../lib/venue-hooks";
import { openStatus, staticHoursSummary, type HoursRow } from "../../lib/venues";

/** Green pitch-line artwork, shown when a venue or pitch has no photo. */
export function PitchArt({
  className = "",
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div className={`pb-pitch ${className}`}>
      <svg
        viewBox="0 0 320 190"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2">
          <rect x="16" y="16" width="288" height="158" />
          <line x1="160" y1="16" x2="160" y2="174" />
          <circle cx="160" cy="95" r="28" />
          <rect x="16" y="60" width="40" height="70" />
          <rect x="264" y="60" width="40" height="70" />
        </g>
      </svg>
      {label ? (
        <span className="absolute bottom-3 left-3 text-xs text-white/85">
          {label}
        </span>
      ) : null}
    </div>
  );
}

/** Photo with the pitch artwork as fallback. */
export function VenueImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <PitchArt className={className} />;
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`bg-pb-tint object-cover ${className}`}
    />
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-pb-tint px-3 py-1.5 text-[13px] font-semibold text-pb-green">
      {children}
    </span>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-pb-green">
      {children}
    </p>
  );
}

export function Rating({
  rating,
  count,
  long = false,
}: {
  rating: number;
  count: number;
  long?: boolean;
}) {
  if (!count || !rating) return null;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-pb-ink">
      <Star className="h-4 w-4 fill-pb-star text-pb-star" aria-hidden="true" />
      {rating.toFixed(1)}
      <span className="font-normal text-pb-subtle">
        ({count}
        {long ? (count === 1 ? " rating" : " ratings") : ""})
      </span>
    </span>
  );
}

export function AreaLine({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <MapPin className="h-4 w-4 shrink-0 text-pb-subtle" aria-hidden="true" />
      {text}
    </span>
  );
}

/**
 * Prerendered HTML shows the static hours summary; after hydration it swaps
 * to the live "Open now · Closes 11pm" status in the venue's timezone.
 */
export function OpenStatus({
  hours,
  timezone,
  className = "",
}: {
  hours: HoursRow[];
  timezone: string;
  className?: string;
}) {
  const now = useNow();
  const status = now ? openStatus(hours, timezone, now) : null;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className={`inline-block h-2 w-2 shrink-0 rounded-full ${
          status === null
            ? "bg-pb-closed"
            : status.open
              ? "bg-pb-open"
              : "bg-pb-closed"
        }`}
        aria-hidden="true"
      />
      {status === null ? (
        <span className="text-pb-body">{staticHoursSummary(hours)}</span>
      ) : (
        <>
          <span className="font-semibold text-pb-ink">
            {status.open ? "Open now" : "Closed"}
          </span>
          <span className="text-pb-subtle">· {status.label}</span>
        </>
      )}
    </span>
  );
}

export function CheckBadge({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-[30px] w-[30px] rounded-[9px]" : "h-9 w-9 rounded-[10px]";
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-pb-green ${box}`}
      aria-hidden="true"
    >
      <Check className="h-4 w-4 text-white" strokeWidth={2.6} />
    </span>
  );
}

/** Outbound link to the booking web app, tracked in analytics. */
export function BookLink({
  href,
  venue,
  pitch,
  className,
  children,
}: {
  href: string;
  venue: string;
  pitch?: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={() =>
        trackEvent("venue_book_click", { venue, ...(pitch ? { pitch } : {}) })
      }
    >
      {children}
    </a>
  );
}


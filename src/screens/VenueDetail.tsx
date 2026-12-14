import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, Share2 } from "lucide-react";
import StoreButtons from "../components/StoreButtons";
import {
  AreaLine,
  BookLink,
  CheckBadge,
  Chip,
  Eyebrow,
  OpenStatus,
  Rating,
  VenueImage,
} from "../components/venues/parts";
import { useNow, withUtm } from "../lib/venue-hooks";
import {
  bookPitchUrl,
  bookVenueUrl,
  formatPrice,
  getVenue,
  hoursLabel,
  nearbyVenues,
  nowIn,
  pitchFacts,
  venuePath,
  WEEK_ORDER,
  DAY_NAMES,
  type VenueDetail as Venue,
} from "../lib/venues";
import { NotFound } from "./NotFound";

const h2 = "text-[21px] font-bold tracking-[-0.4px] sm:text-2xl";

function aboutText(v: Venue): string {
  if (v.description?.trim()) return v.description.trim();
  const sports = v.sports.length ? v.sports.join(" and ").toLowerCase() : "football";
  const pitches = `${v.pitchesCount} ${v.pitchesCount === 1 ? "pitch" : "pitches"}`;
  const formats = v.formats.length ? ` (${v.formats.join(", ")})` : "";
  return `${v.name} is a ${sports} venue in ${v.area}, Abuja with ${pitches}${formats}.`;
}

function Gallery({ v }: { v: Venue }) {
  const [showAll, setShowAll] = useState(false);
  const imgs = v.images;
  const alt = (i: number) => `${v.name}, ${v.area}, photo ${i + 1}`;

  return (
    <>
      {/* Mobile: swipeable strip */}
      <div className="relative -mx-4 sm:hidden">
        <div className="pb-noscrollbar flex h-[260px] snap-x snap-mandatory overflow-x-auto">
          {(imgs.length ? imgs : [null]).map((src, i) => (
            <VenueImage
              key={src ?? i}
              src={src}
              alt={alt(i)}
              eager={i === 0}
              className="relative h-full w-full shrink-0 snap-center"
            />
          ))}
        </div>
        {imgs.length > 1 ? (
          <span className="absolute bottom-3 right-3 rounded-full bg-[#121212]/60 px-2.5 py-1 text-xs font-semibold text-white">
            {imgs.length} photos · swipe
          </span>
        ) : null}
      </div>

      {/* Desktop: 1 large + up to 4 */}
      <div className="hidden sm:block">
        {imgs.length <= 1 ? (
          <VenueImage
            src={imgs[0]}
            alt={alt(0)}
            eager
            className="relative h-[410px] w-full rounded-[18px]"
          />
        ) : (
          <div
            className={`grid gap-2.5 overflow-hidden rounded-[18px] ${
              imgs.length >= 5
                ? "grid-cols-[2fr_1fr_1fr] grid-rows-[200px_200px]"
                : imgs.length === 2
                  ? "grid-cols-[2fr_1fr] grid-rows-[410px]"
                  : "grid-cols-[2fr_1fr] grid-rows-[200px_200px]"
            }`}
          >
            {imgs.slice(0, 5).map((src, i) => (
              <div
                key={src}
                className={`relative ${
                  i === 0 && imgs.length > 2 ? "row-span-2" : ""
                } ${imgs.length < 5 && i > 2 ? "hidden" : ""}`}
              >
                <VenueImage
                  src={src}
                  alt={alt(i)}
                  eager={i === 0}
                  className="absolute inset-0 h-full w-full"
                />
                {i === 4 && imgs.length > 5 ? (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="absolute bottom-3 right-3 rounded-[10px] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-pb-ink"
                  >
                    See all {imgs.length} photos
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
        {showAll ? (
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {imgs.slice(5).map((src, i) => (
              <VenueImage
                key={src}
                src={src}
                alt={alt(i + 5)}
                className="relative h-[200px] w-full rounded-xl"
              />
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

function HoursTable({ v }: { v: Venue }) {
  const now = useNow();
  const today = now ? nowIn(v.timezone, now).weekday : null;
  const byDay = new Map(v.hours.map((h) => [h.weekday, h]));

  return (
    <div className="overflow-hidden rounded-2xl border border-pb-line">
      {WEEK_ORDER.map((d) => {
        const isToday = d === today;
        return (
          <div
            key={d}
            className={`flex justify-between border-b border-pb-line-soft px-[18px] py-3 text-[15px] last:border-b-0 ${
              isToday ? "bg-pb-tint font-bold text-pb-green" : "text-pb-body"
            }`}
          >
            <span>
              {DAY_NAMES[d]}
              {isToday ? " (today)" : ""}
            </span>
            <span>{hoursLabel(byDay.get(d))}</span>
          </div>
        );
      })}
    </div>
  );
}

function ShareButton({ v }: { v: Venue }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: v.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled */
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-pb-field bg-white px-4 text-sm font-semibold text-pb-body hover:border-pb-green"
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

export default function VenueDetail() {
  const { slug = "" } = useParams();
  const v = getVenue(slug);
  if (!v) return <NotFound />;

  const bookUrl = withUtm(bookVenueUrl(v.slug), v.slug);
  const price = v.minPrice ? formatPrice(v.minPrice, v.currency) : null;
  const nearby = nearbyVenues(v.slug, 3);
  const eyebrowSport = (v.sports[0] ?? "Football").toUpperCase();
  const areaHref = `/venues?area=${encodeURIComponent(v.area)}`;
  const chips = [
    ...v.sports,
    `${v.pitchesCount} ${v.pitchesCount === 1 ? "pitch" : "pitches"}`,
    ...(v.pitches.some((p) => p.lighting) ? ["Floodlit"] : []),
  ];

  return (
    <main className="w-full bg-white pb-24 font-venue text-pb-ink lg:pb-0">
      <div className="mx-auto max-w-[1280px] px-4 pt-4 sm:px-8 sm:pt-5">
        {/* Breadcrumb (desktop) / back link (mobile) */}
        <nav aria-label="Breadcrumb" className="hidden flex-wrap gap-2 text-sm text-pb-subtle sm:flex">
          <Link to="/" className="text-pb-green">Home</Link>
          <span aria-hidden="true">›</span>
          <Link to="/venues" className="text-pb-green">Venues</Link>
          <span aria-hidden="true">›</span>
          <Link to={areaHref} className="text-pb-green">{v.area}</Link>
          <span aria-hidden="true">›</span>
          <span className="text-pb-body">{v.name}</span>
        </nav>
        <Link
          to="/venues"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-pb-body sm:hidden"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          All venues
        </Link>

        {/* Title */}
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4 sm:mt-5">
          <div className="min-w-0">
            <Eyebrow>
              {eyebrowSport} {v.sports.length > 1 ? "VENUE" : "PITCH"} IN {v.area.toUpperCase()}, ABUJA
            </Eyebrow>
            <h1 className="mt-1.5 text-[32px] font-extrabold leading-[1.08] tracking-[-1px] sm:mt-2 sm:text-[46px] sm:leading-[1.05] sm:tracking-[-1.4px]">
              {v.name}
            </h1>
            <div className="mt-2.5 flex flex-col gap-1.5 text-sm text-pb-muted sm:mt-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-[18px] sm:gap-y-2 sm:text-[15px]">
              <Rating rating={v.rating} count={v.ratingsCount} long />
              <AreaLine text={v.formattedAddress ?? `${v.area}, Abuja`} />
              <OpenStatus hours={v.hours} timezone={v.timezone} />
            </div>
          </div>
          <div className="hidden sm:block">
            <ShareButton v={v} />
          </div>
        </div>

        <div className="mt-5 sm:mt-6">
          <Gallery v={v} />
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-start gap-10 px-4 pb-16 pt-6 sm:px-8 sm:pt-9">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-8 sm:gap-11">
          <section>
            <div className="mb-4 flex flex-wrap gap-2">
              {chips.map((c) => (
                <Chip key={c}>{c}</Chip>
              ))}
            </div>
            <h2 className={`${h2} mb-2.5`}>About {v.name}</h2>
            <p className="max-w-[720px] text-[15px] leading-[1.65] text-pb-muted sm:text-base">
              {aboutText(v)} Book any pitch below in the PitchBook app or on the
              web, pay upfront and show your QR ticket at the gate.
            </p>
          </section>

          <section>
            <h2 className={`${h2} mb-3 sm:mb-4`}>Pitches at this venue</h2>
            <div className="flex flex-col gap-3 sm:gap-3.5">
              {v.pitches.map((p) => (
                <article
                  key={p.slug ?? p.name}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-pb-line p-3.5 sm:gap-[18px]"
                >
                  <VenueImage
                    src={p.image}
                    alt={`${p.name} at ${v.name}`}
                    className="relative hidden h-[100px] w-[150px] shrink-0 rounded-xl sm:block"
                  />
                  <div className="min-w-0 flex-[1_1_260px]">
                    <h3 className="text-[17px] font-bold sm:text-lg">{p.name}</h3>
                    <p className="mb-2.5 mt-1 text-sm text-pb-muted">
                      {[p.sport, p.format].filter(Boolean).join(" · ")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {pitchFacts(p).map((f) => (
                        <span
                          key={f}
                          className="rounded-full border border-pb-line px-2.5 py-1 text-xs font-medium text-pb-body"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:shrink-0 sm:items-end">
                    {p.price ? (
                      <p className="text-sm text-pb-subtle">
                        <span className="text-xl font-bold text-pb-ink">
                          {formatPrice(p.price, p.currency)}
                        </span>
                        /hr
                      </p>
                    ) : null}
                    <BookLink
                      href={withUtm(bookPitchUrl(v.slug, p.slug), v.slug)}
                      venue={v.slug}
                      pitch={p.slug ?? p.name}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-pb-green px-4 text-sm font-semibold text-pb-green hover:bg-pb-tint sm:border-0 sm:bg-pb-green sm:text-white sm:hover:bg-pb-green-dark"
                    >
                      Book this pitch
                    </BookLink>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {v.amenities.length ? (
            <section>
              <h2 className={`${h2} mb-3 sm:mb-4`}>Amenities</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
                {v.amenities.map((a) => (
                  <div key={a} className="flex items-center gap-2.5 text-sm text-pb-body sm:gap-3 sm:text-[15px]">
                    <CheckBadge />
                    {a}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="flex flex-wrap gap-8">
            <div className="flex-[1_1_300px]">
              <h2 className={`${h2} mb-3 sm:mb-4`}>Opening hours</h2>
              <HoursTable v={v} />
            </div>
            <div className="flex-[1_1_300px]">
              <h2 className={`${h2} mb-3 sm:mb-4`}>Location</h2>
              <a
                href={v.mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name} ${v.area} Abuja`)}`}
                target="_blank"
                rel="noopener"
                className="pb-map relative block h-[170px] rounded-2xl border border-pb-line sm:h-[200px]"
                aria-label={`Open ${v.name} in Google Maps`}
              >
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 24 24"
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[80%]"
                  aria-hidden="true"
                >
                  <path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" fill="#0F6F3E" />
                  <circle cx="12" cy="10" r="2.6" fill="#fff" />
                </svg>
              </a>
              {v.formattedAddress ? (
                <p className="mb-2.5 mt-3 text-[15px] text-pb-muted">{v.formattedAddress}</p>
              ) : null}
              <a
                href={v.mapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name} ${v.area} Abuja`)}`}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-semibold text-pb-green"
              >
                Get directions <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </section>

          <section className="rounded-[18px] border border-pb-mint-line bg-pb-mint p-5 sm:rounded-[20px] sm:p-7">
            <div className="hidden sm:block">
              <Eyebrow>How booking works</Eyebrow>
            </div>
            <h2 className={`${h2} mb-3.5 sm:mb-5 sm:mt-1.5`}>Find. Book. Play.</h2>
            <ol className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] sm:gap-5">
              {[
                "Pick a pitch and a free slot in real time.",
                "Pay upfront by card or bank transfer.",
                "Show your QR ticket at the gate and play.",
              ].map((step, i) => (
                <li key={step} className="flex items-center gap-3 sm:block">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pb-green font-brand text-sm font-bold text-white sm:h-8 sm:w-8">
                    {i + 1}
                  </span>
                  <p className="text-[15px] leading-normal text-pb-body sm:mt-2.5">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          {nearby.length ? (
            <section>
              <h2 className={`${h2} mb-3 sm:mb-4`}>More pitches near {v.area}</h2>
              <div className="pb-noscrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-4 sm:overflow-visible sm:px-0">
                {nearby.map((n) => (
                  <Link
                    key={n.slug}
                    to={venuePath(n.slug)}
                    className="w-[220px] shrink-0 overflow-hidden rounded-[14px] border border-pb-line text-pb-ink hover:border-pb-green sm:w-auto"
                  >
                    <VenueImage
                      src={n.thumbnail}
                      alt={`${n.name}, ${n.area}`}
                      className="relative h-[100px] w-full sm:h-[110px]"
                    />
                    <div className="p-3">
                      <p className="text-[15px] font-bold">{n.name}</p>
                      <p className="mt-1 text-[13px] text-pb-subtle">
                        {n.area}
                        {n.minPrice ? ` · from ${formatPrice(n.minPrice, n.currency)}/hr` : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {/* Booking card (desktop) */}
        <aside className="sticky top-24 hidden flex-[1_1_320px] lg:block">
          <div className="rounded-[20px] border border-pb-line bg-white p-6 shadow-[0_12px_32px_rgba(11,58,23,0.08)]">
            {price ? (
              <p className="text-[15px] text-pb-subtle">
                From{" "}
                <span className="text-[30px] font-extrabold tracking-[-0.6px] text-pb-ink">
                  {price}
                </span>
                /hr
              </p>
            ) : null}
            <p className="mt-2.5 text-sm">
              <OpenStatus hours={v.hours} timezone={v.timezone} />
            </p>
            <BookLink
              href={bookUrl}
              venue={v.slug}
              className="mt-5 flex min-h-[52px] items-center justify-center rounded-xl bg-pb-green text-[17px] font-bold text-white hover:bg-pb-green-dark"
            >
              Book a slot
            </BookLink>
            <p className="mt-2.5 text-center text-[13px] leading-normal text-pb-subtle">
              Book on the web in a minute, no download needed. Prefer the app? Get it on iPhone below.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 border-t border-pb-line-soft pt-[18px] text-sm text-pb-body">
              {["See free slots in real time", "Secure upfront payment", "QR check-in at the gate"].map(
                (t) => (
                  <span key={t} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-pb-green" strokeWidth={2.4} aria-hidden="true" />
                    {t}
                  </span>
                ),
              )}
            </div>
            <div className="mt-[18px]">
              <StoreButtons iosOnly />
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky bottom bar (mobile / tablet) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-pb-line bg-white px-4 pb-5 pt-3 shadow-[0_-8px_24px_rgba(11,58,23,0.08)] lg:hidden">
        <div>
          {price ? (
            <>
              <p className="text-xs text-pb-subtle">From</p>
              <p className="text-lg font-extrabold">
                {price}
                <span className="text-[13px] font-medium text-pb-subtle">/hr</span>
              </p>
            </>
          ) : (
            <p className="text-sm font-semibold">{v.name}</p>
          )}
        </div>
        <BookLink
          href={bookUrl}
          venue={v.slug}
          className="flex min-h-[50px] max-w-[220px] flex-1 items-center justify-center rounded-xl bg-pb-green text-base font-bold text-white"
        >
          Book a slot
        </BookLink>
      </div>
    </main>
  );
}

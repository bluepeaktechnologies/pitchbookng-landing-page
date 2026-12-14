import { Link } from "react-router-dom";
import {
  formatPrice,
  formatsLabel,
  venuePath,
  type VenueSummary,
} from "../../lib/venues";
import { AreaLine, OpenStatus, Rating, VenueImage } from "./parts";

export default function VenueCard({ venue }: { venue: VenueSummary }) {
  const href = venuePath(venue.slug);
  const formats = formatsLabel(venue.formats);
  const tags = [...venue.sports, ...venue.amenities]
    .filter((t, i, all) => all.indexOf(t) === i)
    .slice(0, 3);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-pb-line bg-white transition-colors hover:border-pb-green">
      <Link
        to={href}
        className="relative block h-[168px] sm:h-[190px]"
        aria-label={`${venue.name} photos`}
        tabIndex={-1}
      >
        <VenueImage
          src={venue.thumbnail}
          alt={`${venue.name}, ${venue.area}`}
          className="absolute inset-0 h-full w-full"
        />
        {formats ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 font-brand text-xs font-semibold text-[#121212]">
            {formats}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-4 pt-3.5 sm:px-[18px] sm:pb-[18px] sm:pt-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold tracking-[-0.2px] sm:text-[19px]">
            <Link to={href} className="text-pb-ink hover:text-pb-green">
              {venue.name}
            </Link>
          </h3>
          <span className="text-sm">
            <Rating rating={venue.rating} count={venue.ratingsCount} />
          </span>
        </div>

        <p className="text-sm text-pb-muted">
          <AreaLine text={`${venue.area}, Abuja`} />
        </p>
        <p className="text-sm">
          <OpenStatus hours={venue.hours} timezone={venue.timezone} />
        </p>

        {tags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-pb-tint px-2.5 py-1 text-xs font-semibold text-pb-green"
              >
                {t}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-pb-line-soft pt-3">
          <p className="text-sm text-pb-subtle">
            {venue.minPrice ? (
              <>
                From{" "}
                <span className="text-lg font-bold text-pb-ink">
                  {formatPrice(venue.minPrice, venue.currency)}
                </span>
                /hr
              </>
            ) : (
              <>
                {venue.pitchesCount}{" "}
                {venue.pitchesCount === 1 ? "pitch" : "pitches"}
              </>
            )}
          </p>
          <Link
            to={href}
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-pb-green px-4 text-sm font-semibold text-white hover:bg-pb-green-dark"
          >
            View venue
          </Link>
        </div>
      </div>
    </article>
  );
}

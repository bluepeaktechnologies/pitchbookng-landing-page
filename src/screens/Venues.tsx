import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import VenueCard from "../components/venues/VenueCard";
import { Eyebrow } from "../components/venues/parts";
import { site } from "../content/site";
import { useHydrated, useNow } from "../lib/venue-hooks";
import { getAreas, getVenues, openStatus } from "../lib/venues";

const ALL_AREAS = "All areas";

function chipCls(active: boolean) {
  return active
    ? "h-10 shrink-0 rounded-full border border-pb-green bg-pb-green px-4 text-sm font-semibold text-white"
    : "h-10 shrink-0 rounded-full border border-pb-field bg-white px-4 text-sm font-medium text-pb-body hover:border-pb-green";
}

const selectCls =
  "h-10 rounded-full border border-pb-field bg-white px-3.5 text-sm text-pb-body";

export default function Venues() {
  const venues = getVenues();
  const areas = getAreas();
  const [params, setParams] = useSearchParams();

  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const hydrated = useHydrated();
  const now = useNow();
  const [openNow, setOpenNow] = useState(false);
  const [format, setFormat] = useState("");
  const [sport, setSport] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // "Browse by area" links and breadcrumbs use ?area=Jabi. Read after
  // hydration so the prerendered HTML (always "All areas") still matches.
  const areaParam = hydrated ? params.get("area") : null;
  const area =
    areaParam && areas.some((a) => a.name === areaParam) ? areaParam : ALL_AREAS;

  const formats = useMemo(
    () => [...new Set(venues.flatMap((v) => v.formats))].sort(),
    [venues],
  );
  const sports = useMemo(
    () => [...new Set(venues.flatMap((v) => v.sports))].sort(),
    [venues],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return venues.filter((v) => {
      if (area !== ALL_AREAS && v.area !== area) return false;
      if (format && !v.formats.includes(format)) return false;
      if (sport && !v.sports.includes(sport)) return false;
      if (openNow && now && !openStatus(v.hours, v.timezone, now).open) {
        return false;
      }
      if (q) {
        const hay = `${v.name} ${v.area} ${v.formattedAddress ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [venues, area, format, sport, openNow, now, query]);

  function pickArea(name: string) {
    const next = new URLSearchParams(params);
    if (name === ALL_AREAS) next.delete("area");
    else next.set("area", name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setQuery(draft);
  }

  const countLabel =
    filtered.length === 1
      ? "1 venue"
      : `${filtered.length} venues${area === ALL_AREAS ? " in Abuja" : ` in ${area}`}`;

  const filterControls = (
    <>
      <label className="flex min-h-[40px] items-center gap-2 text-sm text-pb-body">
        <input
          type="checkbox"
          checked={openNow}
          onChange={(e) => setOpenNow(e.target.checked)}
          className="h-[18px] w-[18px] accent-pb-green"
        />
        Open now
      </label>
      {formats.length > 1 ? (
        <>
          <label htmlFor="venue-format" className="sr-only">
            Pitch format
          </label>
          <select
            id="venue-format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className={selectCls}
          >
            <option value="">Any format</option>
            {formats.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </>
      ) : null}
      {sports.length > 1 ? (
        <>
          <label htmlFor="venue-sport" className="sr-only">
            Sport
          </label>
          <select
            id="venue-sport"
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className={selectCls}
          >
            <option value="">All sports</option>
            {sports.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </>
      ) : null}
    </>
  );

  return (
    <main className="w-full bg-white font-venue text-pb-ink">
      {/* Hero + search */}
      <section className="border-b border-pb-line-soft bg-gradient-to-b from-[#F3F8F5] to-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-end gap-10 px-4 pb-5 pt-7 sm:px-8 sm:pb-10 sm:pt-14">
          <div className="min-w-0 flex-[999_1_560px]">
            <Eyebrow>Football pitches in Abuja</Eyebrow>
            <h1 className="mt-2.5 max-w-[720px] text-[32px] font-extrabold leading-[1.08] tracking-[-1px] sm:mt-3 sm:text-[52px] sm:leading-[1.04] sm:tracking-[-1.6px]">
              Find a pitch near you. Book it in seconds.
            </h1>
            <p className="mt-3 max-w-[620px] text-base leading-normal text-pb-muted sm:mt-4 sm:text-lg sm:leading-[1.55]">
              Every venue on PitchBook, with its pitches, prices, opening hours
              and amenities. Pick one, then book a slot and pay online. No calls.
              No cash.
            </p>
            <form
              role="search"
              onSubmit={onSearch}
              className="mt-5 flex max-w-[720px] flex-wrap gap-2.5 sm:mt-7"
            >
              <label htmlFor="venue-q" className="sr-only">
                Search venues
              </label>
              <div className="flex h-[50px] flex-[1_1_320px] items-center gap-2.5 rounded-xl border border-pb-field bg-white px-4 sm:h-[52px]">
                <Search className="h-[18px] w-[18px] text-pb-subtle" aria-hidden="true" />
                <input
                  id="venue-q"
                  type="search"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (!e.target.value) setQuery("");
                  }}
                  placeholder="Search by venue or area, e.g. Jabi"
                  className="min-w-0 flex-1 bg-transparent text-base text-pb-ink outline-none"
                />
              </div>
              <button
                type="submit"
                className="hidden h-[52px] rounded-xl bg-pb-green px-7 text-base font-semibold text-white hover:bg-pb-green-dark sm:block"
              >
                Search
              </button>
            </form>
          </div>
          <div className="hidden h-[260px] flex-[0_1_320px] overflow-hidden rounded-3xl bg-[#117632] md:block">
            <img
              src="/images/abuja-city-gate.jpg"
              alt="Line drawing of the Abuja City Gate"
              className="h-full w-full object-cover"
              width={320}
              height={260}
            />
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="sticky top-16 z-20 border-b border-pb-line-soft bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center gap-2.5 px-4 py-3 sm:flex-wrap sm:px-8 sm:py-4">
          <div className="pb-noscrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
            {[ALL_AREAS, ...areas.map((a) => a.name)].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => pickArea(name)}
                className={chipCls(area === name)}
                aria-pressed={area === name}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="hidden items-center gap-2.5 sm:flex">{filterControls}</div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-pb-field bg-white px-3.5 text-sm text-pb-body sm:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </button>
        </div>
        {showFilters ? (
          <div className="flex flex-wrap items-center gap-2.5 border-t border-pb-line-soft px-4 py-3 sm:hidden">
            {filterControls}
          </div>
        ) : null}
      </section>

      {/* Results */}
      <section className="mx-auto max-w-[1280px] px-4 pb-16 pt-5 sm:px-8 sm:pt-8">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 sm:mb-5">
          <h2 className="text-lg font-bold tracking-[-0.4px] sm:text-2xl">
            {countLabel}
          </h2>
        </div>

        {filtered.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 sm:gap-6">
            {filtered.map((v) => (
              <VenueCard key={v.slug} venue={v} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-pb-field px-6 py-14 text-center">
            <p className="text-lg font-semibold">
              {venues.length ? "No venues match those filters." : "Venues are coming soon."}
            </p>
            <p className="mt-2 text-sm text-pb-muted">
              {venues.length
                ? "Try another area, or clear the filters."
                : "Open the PitchBook app to see every pitch you can book right now."}
            </p>
            {venues.length ? (
              <button
                type="button"
                onClick={() => {
                  pickArea(ALL_AREAS);
                  setOpenNow(false);
                  setFormat("");
                  setSport("");
                  setDraft("");
                  setQuery("");
                }}
                className="mt-5 inline-flex h-11 items-center rounded-xl border border-[#BFE5CF] bg-white px-6 text-sm font-semibold text-pb-green"
              >
                Clear filters
              </button>
            ) : (
              <a
                href={site.webApps.client}
                className="mt-5 inline-flex h-11 items-center rounded-xl bg-pb-green px-6 text-sm font-semibold text-white"
              >
                Open the web app
              </a>
            )}
          </div>
        )}
      </section>

      {/* Browse by area (crawlable links) */}
      {areas.length > 1 ? (
        <section className="border-t border-pb-line-soft bg-[#F7F8F7]">
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8">
            <Eyebrow>Browse by area</Eyebrow>
            <h2 className="mb-5 mt-2 text-2xl font-extrabold tracking-[-0.8px] sm:text-[30px]">
              Football pitches across Abuja
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-6 gap-y-2.5 text-[15px]">
              {areas.map((a) => (
                <Link
                  key={a.name}
                  to={`/venues?area=${encodeURIComponent(a.name)}`}
                  preventScrollReset
                  className="py-1 text-pb-green hover:text-pb-green-dark"
                >
                  Pitches in {a.name}{" "}
                  <span className="text-pb-subtle">({a.count})</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Owners band */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-8 sm:py-12">
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-[18px] border border-pb-mint-line bg-pb-mint p-[22px] sm:rounded-[20px] sm:p-8">
            <div className="flex-[1_1_480px]">
              <Eyebrow>For pitch owners</Eyebrow>
              <h2 className="mt-1.5 text-[22px] font-extrabold tracking-[-0.6px] sm:text-[26px]">
                Own a pitch? Get it on this page.
              </h2>
              <p className="mt-2 text-[15px] text-pb-muted sm:text-base">
                Free to list. Players pay upfront, so no chasing transfers.
              </p>
            </div>
            <Link
              to="/owners"
              className="inline-flex min-h-[48px] items-center rounded-xl bg-pb-green px-6 text-base font-semibold text-white hover:bg-pb-green-dark"
            >
              List your pitch
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

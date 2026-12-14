import data from "../content/venues.generated.json";
import { site } from "../content/site";

export type HoursRow =
  | { weekday: number; open: string; close: string; closed?: undefined }
  | { weekday: number; closed: true; open?: undefined; close?: undefined };

export type VenueSummary = {
  slug: string;
  name: string;
  area: string;
  city: string;
  state: string | null;
  formattedAddress: string | null;
  rating: number;
  ratingsCount: number;
  currency: string;
  minPrice: number | null;
  pitchesCount: number;
  formats: string[];
  sports: string[];
  amenities: string[];
  thumbnail: string | null;
  hours: HoursRow[];
  timezone: string;
  updatedAt: string | null;
};

export type VenuePitch = {
  slug: string | null;
  name: string;
  sport: string | null;
  format: string | null;
  surface: string | null;
  indoor: boolean;
  lighting: boolean;
  amenities: string[];
  image: string | null;
  price: number | null;
  currency: string;
};

export type VenueDetail = VenueSummary & {
  description: string | null;
  images: string[];
  location: { lat: number; lng: number } | null;
  mapsUrl: string | null;
  pitches: VenuePitch[];
};

type Dataset = {
  generatedAt: string | null;
  venues: VenueSummary[];
  details: Record<string, VenueDetail>;
};

const dataset = data as unknown as Dataset;

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Monday-first display order (weekday numbers are 0 = Sunday). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** When the venue data in this build was fetched (null for empty dev data). */
export function getGeneratedAt(): string | null {
  return dataset.generatedAt;
}

export function getVenues(): VenueSummary[] {
  return dataset.venues;
}

export function getVenue(slug: string): VenueDetail | null {
  return dataset.details[slug] ?? null;
}

export function venuePath(slug: string): string {
  return `/venues/${slug}`;
}

export function venueSlugs(): string[] {
  return dataset.venues.map((v) => v.slug);
}

/** Areas ordered by how many venues they have, then name. */
export function getAreas(): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const v of dataset.venues) {
    counts.set(v.area, (counts.get(v.area) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Other venues: same area first, then nearest. */
export function nearbyVenues(slug: string, limit = 3): VenueSummary[] {
  const self = getVenue(slug);
  if (!self) return [];
  const others = dataset.venues.filter((v) => v.slug !== slug);
  const score = (v: VenueSummary) => {
    const sameArea = v.area === self.area ? 0 : 1;
    const loc = dataset.details[v.slug]?.location;
    const dist =
      self.location && loc ? distanceKm(self.location, loc) : Number.MAX_VALUE;
    return [sameArea, dist] as const;
  };
  return others
    .map((v) => ({ v, s: score(v) }))
    .sort((a, b) => a.s[0] - b.s[0] || a.s[1] - b.s[1])
    .slice(0, limit)
    .map(({ v }) => v);
}

export function formatPrice(amount: number | null, currency = "NGN"): string {
  if (amount === null || amount === undefined) return "";
  const symbol = currency === "NGN" ? "₦" : `${currency} `;
  return `${symbol}${Math.round(amount).toLocaleString("en-NG")}`;
}

/** "23:00" -> "11pm", "05:30" -> "5:30am", "00:00" -> "12am" */
export function formatTime(hhmm: string): string {
  const [hStr, mStr = "00"] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h < 12 || h === 24 ? "am" : "pm";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, "0")}${suffix}` : `${h12}${suffix}`;
}

export function hoursLabel(row: HoursRow | undefined): string {
  if (!row || row.closed) return "Closed";
  return `${formatTime(row.open)} – ${formatTime(row.close)}`;
}

function toMinutes(hhmm: string): number {
  const [h, m = "0"] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

/** Current weekday (0 = Sunday) and minutes past midnight in a timezone. */
export function nowIn(timezone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    get("weekday"),
  );
  return {
    weekday: weekday < 0 ? date.getDay() : weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export type OpenStatus = { open: boolean; label: string };

/**
 * Live open/closed status. Windows that end at or before they start
 * (e.g. 06:00 – 02:00) run past midnight.
 */
export function openStatus(
  hours: HoursRow[],
  timezone = "Africa/Lagos",
  date = new Date(),
): OpenStatus {
  const { weekday, minutes } = nowIn(timezone, date);
  const byDay = new Map(hours.map((h) => [h.weekday, h]));

  // Still inside yesterday's overnight window?
  const yesterday = byDay.get((weekday + 6) % 7);
  if (yesterday && !yesterday.closed) {
    const o = toMinutes(yesterday.open);
    const c = toMinutes(yesterday.close);
    if (c <= o && minutes < c) {
      return { open: true, label: `Closes ${formatTime(yesterday.close)}` };
    }
  }

  const today = byDay.get(weekday);
  if (today && !today.closed) {
    const o = toMinutes(today.open);
    const c = toMinutes(today.close);
    const overnight = c <= o;
    if (minutes >= o && (overnight || minutes < c)) {
      return { open: true, label: `Closes ${formatTime(today.close)}` };
    }
    if (minutes < o) {
      return { open: false, label: `Opens ${formatTime(today.open)}` };
    }
  }

  for (let i = 1; i <= 7; i++) {
    const day = byDay.get((weekday + i) % 7);
    if (day && !day.closed) {
      const when = i === 1 ? "tomorrow" : DAY_NAMES[day.weekday];
      return { open: false, label: `Opens ${when} ${formatTime(day.open)}` };
    }
  }
  return { open: false, label: "Hours not listed" };
}

/** Static (prerender-safe) hours summary, e.g. "7am – 11pm daily". */
export function staticHoursSummary(hours: HoursRow[]): string {
  const open = hours.filter((h) => !h.closed);
  if (open.length === 0) return "Hours not listed";
  const first = hoursLabel(open[0]);
  const same = open.every((h) => hoursLabel(h) === first);
  if (same) return open.length === 7 ? `${first} daily` : first;
  return "Hours vary by day";
}

export function bookVenueUrl(slug: string): string {
  return `${site.webApps.client}/venue/${slug}`;
}

export function bookPitchUrl(venueSlug: string, pitchSlug: string | null): string {
  return pitchSlug
    ? `${site.webApps.client}/pitch/${pitchSlug}`
    : bookVenueUrl(venueSlug);
}

export function pitchFacts(p: VenuePitch): string[] {
  return [
    p.surface,
    p.indoor ? "Indoor" : "Outdoor",
    p.lighting ? "Floodlights" : null,
  ].filter((f): f is string => !!f);
}

export function formatsLabel(formats: string[]): string {
  return formats.slice(0, 2).join(" · ");
}

import { absoluteUrl, getSeo, site } from "../content/site";
import {
  DAY_NAMES,
  formatPrice,
  getVenue,
  getVenues,
  venuePath,
  type VenueDetail,
} from "./venues";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function organizationLd() {
  return {
    "@type": "Organization",
    "@id": `${site.brand.url}/#organization`,
    name: site.brand.name,
    url: `${site.brand.url}/`,
    logo: site.brand.logo,
    email: site.contact.infoEmail,
    telephone: site.contact.phone,
    sameAs: [
      site.social.instagram,
      site.social.x,
      site.social.facebook,
      site.social.tiktok,
      site.social.whatsapp,
      site.social.googleBusiness,
    ].filter((url) => url.length > 0),
    address: {
      "@type": "PostalAddress",
      addressLocality: site.contact.address.city,
      addressRegion: site.contact.address.region,
      addressCountry: site.contact.address.countryCode,
    },
  };
}

function localBusinessLd() {
  return {
    "@type": "LocalBusiness",
    "@id": `${site.brand.url}/#localbusiness`,
    name: site.brand.name,
    url: `${site.brand.url}/`,
    image: site.brand.ogImage,
    telephone: site.contact.phone,
    email: site.contact.infoEmail,
    areaServed: [
      { "@type": "City", name: "Abuja" },
      { "@type": "Country", name: "Nigeria" },
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address.locality,
      addressLocality: site.contact.address.city,
      addressRegion: site.contact.address.region,
      addressCountry: site.contact.address.countryCode,
    },
    parentOrganization: { "@id": `${site.brand.url}/#organization` },
  };
}

function websiteLd() {
  return {
    "@type": "WebSite",
    "@id": `${site.brand.url}/#website`,
    name: site.brand.name,
    url: `${site.brand.url}/`,
    publisher: { "@id": `${site.brand.url}/#organization` },
  };
}

function mobileAppLd() {
  return {
    "@type": "MobileApplication",
    name: site.stores.ios.name,
    operatingSystem: "iOS",
    applicationCategory: "SportsApplication",
    offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
    downloadUrl: site.stores.ios.url,
    installUrl: site.stores.ios.url,
  };
}

function faqLd() {
  return {
    "@type": "FAQPage",
    mainEntity: site.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function venueFromPath(pathname: string): VenueDetail | null {
  const m = pathname.match(/^\/venues\/([a-z0-9-]+)\/?$/);
  return m ? getVenue(m[1]) : null;
}

function venueListLd() {
  return {
    "@type": "ItemList",
    name: "Football pitches and sports venues in Abuja",
    itemListElement: getVenues().map((v, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(venuePath(v.slug)),
      name: v.name,
    })),
  };
}

function venueLd(v: VenueDetail) {
  const url = absoluteUrl(venuePath(v.slug));
  const ld: Record<string, unknown> = {
    "@type": "SportsActivityLocation",
    "@id": `${url}#venue`,
    name: v.name,
    url,
    description: v.description ?? undefined,
    image: v.images.length ? v.images.slice(0, 6) : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: v.formattedAddress ?? undefined,
      addressLocality: v.area,
      addressRegion: v.state ?? "Federal Capital Territory",
      addressCountry: "NG",
    },
    geo: v.location
      ? {
          "@type": "GeoCoordinates",
          latitude: v.location.lat,
          longitude: v.location.lng,
        }
      : undefined,
    hasMap: v.mapsUrl ?? undefined,
    amenityFeature: v.amenities.map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: a,
      value: true,
    })),
    openingHoursSpecification: v.hours
      .filter((h) => !h.closed)
      .map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${DAY_NAMES[h.weekday]}`,
        opens: h.open,
        closes: h.close,
      })),
    priceRange: v.minPrice
      ? `From ${formatPrice(v.minPrice, v.currency)}/hr`
      : undefined,
    currenciesAccepted: v.currency,
    potentialAction: {
      "@type": "ReserveAction",
      target: `${site.webApps.client}/venue/${v.slug}`,
    },
  };
  if (v.ratingsCount > 0 && v.rating > 0) {
    ld.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: v.rating,
      reviewCount: v.ratingsCount,
      bestRating: 5,
      worstRating: 1,
    };
  }
  return ld;
}

function venueBreadcrumbLd(v: VenueDetail) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${site.brand.url}/` },
      { "@type": "ListItem", position: 2, name: "Venues", item: absoluteUrl("/venues") },
      { "@type": "ListItem", position: 3, name: v.name, item: absoluteUrl(venuePath(v.slug)) },
    ],
  };
}

type PageSeo = {
  title: string;
  description: string;
  keywords: string;
  image: string;
  imageAlt: string;
  appArgument: string;
};

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, "")}…`;
}

export function pageSeo(pathname: string): PageSeo {
  const venue = venueFromPath(pathname);
  if (venue) {
    const sports = venue.sports.length ? venue.sports.join(", ") : "Football";
    const pitchWord = venue.pitchesCount === 1 ? "pitch" : "pitches";
    const price = venue.minPrice
      ? ` from ${formatPrice(venue.minPrice, venue.currency)}/hr`
      : "";
    const amenities = venue.amenities.slice(0, 3).join(", ");
    const primarySport = venue.sports[0] ?? "Football";
    return {
      title: `${venue.name}, ${venue.area} – ${primarySport} pitch in Abuja | ${site.brand.name}`,
      description: truncate(
        `Book ${venue.name} in ${venue.area}, Abuja: ${venue.pitchesCount} ${pitchWord} (${sports})${price}.` +
          (amenities ? ` ${amenities}.` : "") +
          " See opening hours and book a slot online.",
        160,
      ),
      keywords: [
        `${venue.name}`,
        `football pitch ${venue.area}`,
        `${venue.area} Abuja pitch booking`,
        ...venue.formats.map((f) => `${f} ${venue.area}`),
      ].join(", "),
      image: venue.images[0] ?? site.brand.ogImage,
      imageAlt: `${venue.name}, ${venue.area}`,
      appArgument: `${site.brand.url}/venue/${venue.slug}`,
    };
  }
  const seo = getSeo(pathname);
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    image: site.brand.ogImage,
    imageAlt: `${site.brand.name} app preview`,
    appArgument: absoluteUrl(pathname),
  };
}

function jsonLdFor(pathname: string): Record<string, unknown> {
  const graph: Record<string, unknown>[] = [
    organizationLd(),
    websiteLd(),
    mobileAppLd(),
  ];
  if (pathname === "/" || pathname === "/football-pitches-abuja") {
    graph.push(localBusinessLd());
  }
  if (pathname === "/faq") {
    graph.push(faqLd());
  }
  if (pathname === "/venues") {
    graph.push(venueListLd());
  }
  const venue = venueFromPath(pathname);
  if (venue) {
    graph.push(venueLd(venue), venueBreadcrumbLd(venue));
  }
  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function renderHead(pathname: string): string {
  if (pathname === "/404") {
    return [
      `<title>Page not found | ${escapeHtml(site.brand.name)}</title>`,
      `<meta name="robots" content="noindex, follow" />`,
      `<meta name="description" content="This page is not on the pitch. Head back to PitchBookng to book a football pitch in Abuja." />`,
    ].join("\n    ");
  }

  const seo = pageSeo(pathname);
  const url = absoluteUrl(pathname);
  const title = escapeHtml(seo.title);
  const description = escapeHtml(seo.description);
  const keywords = escapeHtml(seo.keywords);
  const image = escapeHtml(seo.image);
  const isBrandImage = seo.image === site.brand.ogImage;
  const verification = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION;

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="keywords" content="${keywords}" />`,
    `<meta name="author" content="${escapeHtml(site.brand.name)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<meta name="theme-color" content="#0F6F3E" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="${escapeHtml(site.brand.name)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:secure_url" content="${image}" />`,
    ...(isBrandImage
      ? [
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
        ]
      : []),
    `<meta property="og:image:alt" content="${escapeHtml(seo.imageAlt)}" />`,
    `<meta property="og:locale" content="en_NG" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="${escapeHtml(site.brand.twitterHandle)}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="apple-itunes-app" content="app-id=${site.stores.ios.appId}, app-argument=${escapeHtml(seo.appArgument)}" />`,
    `<meta name="application-name" content="${escapeHtml(site.brand.name)}" />`,
    `<meta name="apple-mobile-web-app-title" content="${escapeHtml(site.brand.name)}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLdFor(pathname)).replace(/</g, "\\u003c")}</script>`,
  ];

  if (verification) {
    tags.push(
      `<meta name="google-site-verification" content="${escapeHtml(verification)}" />`,
    );
  }

  return tags.join("\n    ");
}

export function applyClientSeo(pathname: string): void {
  if (typeof document === "undefined") return;
  const seo = pageSeo(pathname);
  document.title = seo.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", seo.description);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute("href", absoluteUrl(pathname));
}

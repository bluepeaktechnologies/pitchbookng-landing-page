import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { AppShell } from "./App";
import { ROUTES as STATIC_ROUTES } from "./content/site";
import { renderHead } from "./lib/seo";
import { getGeneratedAt, getVenues, venuePath } from "./lib/venues";

/** Published as /venues-meta.json; read by the trigger-landing-rebuild function. */
export const VENUES_META = {
  generatedAt: getGeneratedAt(),
  count: getVenues().length,
};

const VENUE_ROUTES = [
  "/venues",
  ...getVenues().map((v) => venuePath(v.slug)),
];

export const ROUTES: string[] = [...STATIC_ROUTES, ...VENUE_ROUTES];

/** lastmod per route for sitemap.xml (venue pages use the venue's updated_at). */
export const LASTMOD: Record<string, string> = Object.fromEntries(
  getVenues()
    .filter((v) => v.updatedAt)
    .map((v) => [venuePath(v.slug), (v.updatedAt as string).slice(0, 10)]),
);

export function render(url: string) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <AppShell />
      </StaticRouter>
    </StrictMode>,
  );

  const known = ROUTES.includes(url);
  return { html, head: renderHead(known ? url : "/404") };
}

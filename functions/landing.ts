import { DEFAULT_SITE_PAYLOAD, PublicSitePayload } from '../landing/fallbackData';
import { renderLandingHtml } from '../landing/render';

const WORKER_PUBLIC_SITE_URL = 'https://bdlegal-api.lawyers-e-chamber.workers.dev/api/public/site';
const CACHE_KEY_URL = 'https://lawyersechamber.app/__internal/last-good-site.json';

async function fetchSiteWithFallback(requestUrl: URL): Promise<PublicSitePayload> {
  const cache = (caches as unknown as { default?: Cache }).default;

  try {
    // Prefer same-origin or Worker public endpoint
    const targetUrl =
      requestUrl.hostname === 'localhost' || requestUrl.hostname === '127.0.0.1'
        ? `${requestUrl.origin}/api/public/site`
        : WORKER_PUBLIC_SITE_URL;

    const res = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 60, cacheEverything: true },
    } as RequestInit);

    if (res.ok) {
      const json = (await res.json()) as PublicSitePayload;
      if (json && Array.isArray(json.sections) && json.sections.length > 0) {
        if (cache) {
          await cache.put(
            CACHE_KEY_URL,
            new Response(JSON.stringify(json), {
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'public, max-age=86400',
              },
            })
          );
        }
        return json;
      }
    }
  } catch {
    // Fall through to cached last good copy or static fallback
  }

  if (cache) {
    try {
      const cached = await cache.match(CACHE_KEY_URL);
      if (cached) {
        const json = (await cached.json()) as PublicSitePayload;
        if (json && Array.isArray(json.sections) && json.sections.length > 0) {
          return json;
        }
      }
    } catch {
      // Ignore cache read errors
    }
  }

  return DEFAULT_SITE_PAYLOAD;
}

export const onRequestGet = async (context: { request: Request }) => {
  const url = new URL(context.request.url);
  const lang = url.searchParams.get('lang') === 'bn' ? 'bn' : 'en';
  const payload = await fetchSiteWithFallback(url);
  const html = renderLandingHtml(payload, { lang });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    },
  });
};

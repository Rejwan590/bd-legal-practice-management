const WORKER_ORIGIN = 'https://bdlegal-api.lawyers-e-chamber.workers.dev';

function rewriteSetCookieForSameOrigin(cookieHeader: string): string {
  // Strip any Domain=... attribute so the cookie is host-only on lawyersechamber.app
  // and switch SameSite=None to SameSite=Lax so Safari ITP treats it as 100% first-party.
  return cookieHeader
    .replace(/;\s*Domain=[^;]*/gi, '')
    .replace(/;\s*SameSite=None/gi, '; SameSite=Lax');
}

export async function proxyToWorker(request: Request): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const targetUrl = `${WORKER_ORIGIN}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');
  if (!headers.has('origin')) {
    headers.set('origin', incomingUrl.origin);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstreamRes = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstreamRes.headers);
  responseHeaders.delete('set-cookie');

  // Preserve multiple Set-Cookie headers (access_token + device_key) with first-party attributes
  const setCookies =
    typeof (upstreamRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
      ? (upstreamRes.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
      : [];

  if (setCookies.length > 0) {
    for (const cookie of setCookies) {
      responseHeaders.append('Set-Cookie', rewriteSetCookieForSameOrigin(cookie));
    }
  } else {
    const singleCookie = upstreamRes.headers.get('set-cookie');
    if (singleCookie) {
      responseHeaders.append('Set-Cookie', rewriteSetCookieForSameOrigin(singleCookie));
    }
  }

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: responseHeaders,
  });
}

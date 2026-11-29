function isFirstPartyLawyersEchamber(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    const host = new URL(originHeader).hostname;
    return host === 'lawyersechamber.app' || host.endsWith('.lawyersechamber.app');
  } catch {
    return false;
  }
}

export function getAuthCookieOptions(originHeader: string | undefined, maxAgeSeconds: number) {
  const isFirstPartyDomain = isFirstPartyLawyersEchamber(originHeader);
  return {
    httpOnly: true,
    secure: true,
    sameSite: isFirstPartyDomain ? ('Lax' as const) : ('None' as const),
    ...(isFirstPartyDomain ? { domain: '.lawyersechamber.app' } : {}),
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function getAuthDeleteCookieOptions(originHeader: string | undefined) {
  const isFirstPartyDomain = isFirstPartyLawyersEchamber(originHeader);
  return {
    path: '/',
    secure: true,
    sameSite: isFirstPartyDomain ? ('Lax' as const) : ('None' as const),
    ...(isFirstPartyDomain ? { domain: '.lawyersechamber.app' } : {}),
  };
}

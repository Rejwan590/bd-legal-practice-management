export function getAuthCookieOptions(_originHeader: string | undefined, maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'None' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function getAuthDeleteCookieOptions(_originHeader: string | undefined) {
  return {
    path: '/',
    secure: true,
    sameSite: 'None' as const,
  };
}

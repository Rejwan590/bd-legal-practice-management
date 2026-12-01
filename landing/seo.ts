import { sanitizeHttpsUrl } from './render';

export function renderSitemapXml(canonicalOrigin = 'https://lawyersechamber.app'): string {
  const base = sanitizeHttpsUrl(canonicalOrigin, 'https://lawyersechamber.app').replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function renderRobotsTxt(canonicalOrigin = 'https://lawyersechamber.app'): string {
  const base = sanitizeHttpsUrl(canonicalOrigin, 'https://lawyersechamber.app').replace(/\/+$/, '');
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /auth/

Sitemap: ${base}/sitemap.xml
`;
}

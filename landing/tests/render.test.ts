import assert from 'node:assert/strict';
import { DEFAULT_SITE_PAYLOAD, PublicSitePayload } from '../fallbackData';
import { escapeHtml, renderLandingHtml, sanitizeDigits, sanitizeHttpsUrl, sanitizeYoutubeId } from '../render';
import { renderRobotsTxt, renderSitemapXml } from '../seo';

function test(name: string, fn: () => void) {
  fn();
  console.log(`[PASS] ${name}`);
}

let passed = 0;

test('1. Escapes raw HTML and XSS payloads in all interpolated text', () => {
  const maliciousPayload: PublicSitePayload = structuredClone(DEFAULT_SITE_PAYLOAD);
  maliciousPayload.sections[0].contentEn.headline = '<script>alert("xss")</script> Safe Headline';
  maliciousPayload.sections[0].contentEn.eyebrow = '" onclick="alert(1)';
  maliciousPayload.updates[0].titleEn = '<img src=x onerror=alert(1)>';

  const html = renderLandingHtml(maliciousPayload);
  assert.ok(!html.includes('<script>alert("xss")</script>'), 'Must not contain raw <script>');
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'), 'Must not contain raw <img>');
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; Safe Headline'));
  assert.ok(html.includes('&quot; onclick=&quot;alert(1)'));
  assert.equal(escapeHtml("a & b < c > d 'e'"), 'a &amp; b &lt; c &gt; d &#39;e&#39;');
  passed++;
});

test('2. Renders fallback payload cleanly when API payload is null/empty', () => {
  const html = renderLandingHtml(null);
  assert.ok(html.includes('Run your whole chamber from one screen.'));
  assert.ok(html.includes('আপনার চেম্বারের সব কাজ, এক জায়গায়।'));
  assert.ok(html.includes("Today&#39;s cause list"));
  assert.ok(html.includes('Sample data'));
  assert.ok(html.includes('Illustration with made-up names and cases.'));
  passed++;
});

test('3. Embeds YouTube videos via youtube-nocookie.com with loading="lazy"', () => {
  const html = renderLandingHtml(DEFAULT_SITE_PAYLOAD);
  assert.ok(html.includes('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  assert.ok(html.includes('loading="lazy"'));
  assert.ok(!html.includes('https://www.youtube.com/embed/'), 'Must use youtube-nocookie.com');
  assert.equal(sanitizeYoutubeId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(sanitizeYoutubeId('bad-id'), null);
  passed++;
});

test('4. Sorts updates with pinned on top, then newest date first', () => {
  const payload: PublicSitePayload = structuredClone(DEFAULT_SITE_PAYLOAD);
  payload.updates = [
    {
      date: '2026-12-10',
      tag: 'UPDATE',
      titleEn: 'Newest Unpinned',
      titleBn: 'নতুন',
      bodyEn: 'Body',
      bodyBn: 'বিবরণ',
      pinned: false,
      publishedAt: '2026-12-10T00:00:00Z',
    },
    {
      date: '2026-10-01',
      tag: 'NEWS',
      titleEn: 'Older Pinned',
      titleBn: 'পুরানো পিন',
      bodyEn: 'Body',
      bodyBn: 'বিবরণ',
      pinned: true,
      publishedAt: '2026-10-01T00:00:00Z',
    },
  ];
  const html = renderLandingHtml(payload);
  const pinnedIdx = html.indexOf('Older Pinned');
  const unpinnedIdx = html.indexOf('Newest Unpinned');
  assert.ok(pinnedIdx > -1 && unpinnedIdx > -1 && pinnedIdx < unpinnedIdx, 'Pinned update must appear first');
  passed++;
});

test('5. Builds WhatsApp links from sanitized contact digits and renders dynamic pricing', () => {
  const payload: PublicSitePayload = structuredClone(DEFAULT_SITE_PAYLOAD);
  payload.settings.contact.whatsappNumber = '8801999888777';
  payload.pricing.plans[1].foundingPriceBdt = 888;
  payload.pricing.plans[1].regularPriceBdt = 1499;

  const html = renderLandingHtml(payload);
  assert.ok(html.includes('https://wa.me/8801999888777?text='));
  assert.ok(html.includes('৳888'));
  assert.ok(html.includes('Regular ৳1,499'));
  assert.equal(sanitizeDigits('+880-1712-635642'), '8801712635642');
  assert.equal(sanitizeHttpsUrl('http://evil.com', 'https://lawyersechamber.app'), 'https://lawyersechamber.app');
  passed++;
});

test('6. Renders custom sections and Bangla mode without trackers or analytics', () => {
  const payload: PublicSitePayload = structuredClone(DEFAULT_SITE_PAYLOAD);
  payload.sections.push({
    key: 'jashore-offer',
    type: 'custom',
    sortOrder: 5,
    contentEn: {
      title: 'Jashore Bar Special',
      paragraphs: ['Dedicated onboarding for chambers in Jashore.'],
      items: [{ title: 'On-site setup', description: 'Same day activation' }],
    },
    contentBn: {
      title: 'যশোর বার স্পেশাল',
      paragraphs: ['যশোরের চেম্বারগুলোর জন্য বিশেষ অনবোর্ডিং।'],
      items: [{ title: 'সরাসরি সেটআপ', description: 'একই দিনে চালু' }],
    },
  });

  const htmlBn = renderLandingHtml(payload, { lang: 'bn' });
  assert.ok(htmlBn.includes('<html lang="bn">'));
  assert.ok(htmlBn.includes('যশোর বার স্পেশাল'));
  assert.ok(!htmlBn.includes('cloudflareinsights'), 'Must contain zero analytics/trackers');
  assert.ok(!htmlBn.includes('googletagmanager'), 'Must contain zero analytics/trackers');
  passed++;
});

test('7. Generates valid SEO meta tags, sitemap.xml, and robots.txt', () => {
  const html = renderLandingHtml(DEFAULT_SITE_PAYLOAD);
  assert.ok(html.includes('<link rel="canonical" href="https://lawyersechamber.app/"') || html.includes('<link rel="canonical" href="https://lawyersechamber.app"'));
  assert.ok(html.includes('property="og:title"'));
  assert.ok(html.includes('property="og:description"'));

  const sitemap = renderSitemapXml('https://lawyersechamber.app');
  assert.ok(sitemap.includes('<loc>https://lawyersechamber.app/</loc>'));

  const robots = renderRobotsTxt('https://lawyersechamber.app');
  assert.ok(robots.includes('Disallow: /admin/'));
  assert.ok(robots.includes('Sitemap: https://lawyersechamber.app/sitemap.xml'));
  passed++;
});

console.log(`\nLANDING RENDER TESTS: ${passed} PASSED, 0 FAILED`);

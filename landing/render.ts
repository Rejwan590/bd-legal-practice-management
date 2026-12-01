import { DEFAULT_SITE_PAYLOAD, LandingSection, PublicSitePayload } from './fallbackData';

export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeDigits(input: unknown, fallback = '8801712635642'): string {
  const digits = String(input ?? '').replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15 ? digits : fallback;
}

export function sanitizeHttpsUrl(input: unknown, fallback: string): string {
  const val = String(input ?? '').trim();
  if (!val.startsWith('https://')) return fallback;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' ? u.toString() : fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeYoutubeId(input: unknown): string | null {
  const val = String(input ?? '').trim();
  return /^[A-Za-z0-9_-]{11}$/.test(val) ? val : null;
}

const LOGO_SVG = `<svg width="44" height="44" viewBox="0 0 100 100" aria-hidden="true" style="display:block;flex-shrink:0">
  <rect width="100" height="100" rx="22" fill="#1E293B" stroke="#334155" stroke-width="2" />
  <line x1="50" y1="12" x2="50" y2="40" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
  <circle cx="50" cy="11" r="2.8" fill="#FFFFFF" />
  <line x1="20" y1="20" x2="80" y2="20" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
  <path d="M26 20L17 35H35L26 20Z" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round" fill="none" />
  <path d="M17 35C17 38.5 21 41 26 41C31 41 35 38.5 35 35" stroke="#FFFFFF" stroke-width="3" fill="none" />
  <path d="M74 20L65 35H83L74 20Z" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round" fill="none" />
  <path d="M65 35C65 38.5 69 41 74 41C79 41 83 38.5 83 35" stroke="#FFFFFF" stroke-width="3" fill="none" />
  <path d="M22 65H48C48 54 41 47 33.5 47C24.5 47 19 54 19 65C19 76 25 84 35.5 84C42 84 46 80.5 48 77" stroke="#6366F1" stroke-width="7" stroke-linecap="round" fill="none" />
  <path d="M81 53C77 48.5 71 47 63 47C52 47 45 55 45 65C45 75 52 84 63 84C71 84 77 82 81 77" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none" />
</svg>`;

function renderIconSvg(name: string, size = 24): string {
  const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (name) {
    case 'calendar':
      return `<svg ${common}><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M8 3v4M16 3v4M3 10h18"></path></svg>`;
    case 'receipt':
      return `<svg ${common}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"></path><path d="M9 8h6M9 12h6"></path></svg>`;
    case 'folder':
      return `<svg ${common}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>`;
    case 'briefcase':
      return `<svg ${common}><rect x="3" y="7" width="18" height="13" rx="2"></rect><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path><path d="M3 13h18"></path></svg>`;
    case 'users':
      return `<svg ${common}><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"></path><circle cx="17.5" cy="9" r="2.5"></circle><path d="M17 14.2c2.7.2 4.5 2 4.5 5"></path></svg>`;
    case 'wallet':
      return `<svg ${common}><rect x="3" y="6" width="18" height="14" rx="2"></rect><path d="M3 10h18M16 15h2"></path></svg>`;
    case 'shield':
      return `<svg ${common}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path><path d="M9 12l2 2 4-4"></path></svg>`;
    default:
      return `<svg ${common}><ellipse cx="12" cy="6" rx="8" ry="3"></ellipse><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"></path></svg>`;
  }
}

export interface RenderOptions {
  lang?: 'en' | 'bn';
}

export function renderLandingHtml(
  rawPayload: PublicSitePayload | null | undefined,
  options: RenderOptions = {}
): string {
  const payload = rawPayload && rawPayload.sections?.length ? rawPayload : DEFAULT_SITE_PAYLOAD;
  const lang: 'en' | 'bn' = options.lang === 'bn' ? 'bn' : 'en';

  const contact = payload.settings?.contact || DEFAULT_SITE_PAYLOAD.settings.contact;
  const seo = payload.settings?.seo || DEFAULT_SITE_PAYLOAD.settings.seo;
  const pricingDisplay = payload.settings?.pricingDisplay || DEFAULT_SITE_PAYLOAD.settings.pricingDisplay;

  const waDigits = sanitizeDigits(contact.whatsappNumber, '8801712635642');
  const demoMsg = encodeURIComponent(String(contact.whatsappDemoMessageEn || 'Hello, I would like a demo of Lawyers eChamber'));
  const customPlanMsg = encodeURIComponent(String(contact.whatsappCustomPlanMessageEn || 'Hello, I would like a custom plan for Lawyers eChamber'));
  const demoWaHref = `https://wa.me/${waDigits}?text=${demoMsg}`;
  const customWaHref = `https://wa.me/${waDigits}?text=${customPlanMsg}`;

  const pageTitle = escapeHtml(lang === 'bn' ? seo.titleBn || seo.titleEn : seo.titleEn || 'Lawyers eChamber');
  const pageDesc = escapeHtml(lang === 'bn' ? seo.descriptionBn || seo.descriptionEn : seo.descriptionEn || '');
  const canonicalUrl = escapeHtml(sanitizeHttpsUrl(seo.canonicalUrl, 'https://lawyersechamber.app'));
  const ogImageUrl = escapeHtml(
    sanitizeHttpsUrl(seo.ogImageUrl, 'https://lawyersechamber.app/brand/lawyers-echamber-logo-full.png')
  );

  const pickCopy = (sec: LandingSection) => (lang === 'bn' ? sec.contentBn || sec.contentEn : sec.contentEn || sec.contentBn);

  const renderSection = (sec: LandingSection): string => {
    const c = pickCopy(sec) || {};
    switch (sec.type) {
      case 'hero': {
        const rows = Array.isArray(c.sampleRows) ? c.sampleRows : [];
        return `
  <div style="background: #0F172A">
    <div style="max-width: 1120px; margin: 0 auto; padding: 0 24px; box-sizing: border-box">
      <header style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 0">
        <a href="#top" aria-label="Lawyers eChamber home" style="display: flex; align-items: center; gap: 12px">
          ${LOGO_SVG}
          <span style="font-size: 22px; font-weight: 800; letter-spacing: 0.5px; color: #FFFFFF; white-space: nowrap">LAWYERS <span style="color: #818CF8">e</span>Chamber</span>
        </a>
        <nav aria-label="Primary" style="display: flex; align-items: center; gap: 28px">
          <div class="nav-links" style="display: flex; gap: 28px; font-size: 16px; font-weight: 700">
            <a href="#videos" style="color: #CBD5E1">Videos</a>
            <a href="#features" style="color: #CBD5E1">Features</a>
            <a href="#pricing" style="color: #CBD5E1">Pricing</a>
            <a href="#faq" style="color: #CBD5E1">FAQ</a>
            <a href="#updates" style="color: #CBD5E1">Updates</a>
          </div>
          <a href="${demoWaHref}" style="display: inline-flex; align-items: center; min-height: 44px; box-sizing: border-box; padding: 0 20px; border-radius: 10px; background: #FFFFFF; color: #0F172A; font-size: 16px; font-weight: 800">${escapeHtml(c.primaryCta || 'Get a free demo')}</a>
        </nav>
      </header>

      <div id="top" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(460px, 100%), 1fr)); gap: 48px; align-items: center; padding: 48px 0 80px">
        <div style="display: flex; flex-direction: column; gap: 20px">
          <div style="font-size: 14px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #818CF8">${escapeHtml(c.eyebrow || '')}</div>
          <h1 style="margin: 0; font-size: clamp(38px, 5vw, 60px); line-height: 1.04; font-weight: 800; letter-spacing: -1px; color: #FFFFFF; text-wrap: balance">${escapeHtml(c.headline || '')}</h1>
          ${c.subheadlineBn ? `<div style="font-family: 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif; font-size: 24px; line-height: 1.4; font-weight: 700; color: #FFFFFF">${escapeHtml(c.subheadlineBn)}</div>` : ''}
          <p style="margin: 0; max-width: 540px; font-size: 19px; line-height: 1.55; font-weight: 500; color: #CBD5E1; text-wrap: pretty">${escapeHtml(c.description || '')}</p>
          <div style="display: flex; flex-wrap: wrap; gap: 14px; margin-top: 4px">
            <a href="${demoWaHref}" style="display: inline-flex; align-items: center; min-height: 52px; box-sizing: border-box; padding: 0 28px; border-radius: 12px; background: #FFFFFF; color: #0F172A; font-size: 17px; font-weight: 800">${escapeHtml(c.primaryCta || 'Get a free demo')}</a>
            <a href="#pricing" style="display: inline-flex; align-items: center; min-height: 52px; box-sizing: border-box; padding: 0 28px; border-radius: 12px; border: 2px solid #FFFFFF; color: #FFFFFF; font-size: 17px; font-weight: 800">${escapeHtml(c.secondaryCta || 'See pricing')}</a>
          </div>
          ${c.trialNote ? `<div style="font-size: 16px; font-weight: 700; color: #CBD5E1">${escapeHtml(c.trialNote)}</div>` : ''}
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px">
          <div style="box-sizing: border-box; background: #1E293B; border: 1px solid #334155; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
              <div style="font-size: 17px; font-weight: 800; color: #FFFFFF">${escapeHtml(c.sampleTitle || "Today's cause list")}</div>
              <div style="font-size: 12px; font-weight: 700; color: #CBD5E1; border: 1px solid #475569; border-radius: 999px; padding: 3px 10px">${escapeHtml(c.sampleBadge || 'Sample data')}</div>
            </div>
            ${rows
              .map(
                (r: any) => `
            <div style="display: flex; align-items: center; gap: 14px; background: #0F172A; border-radius: 10px; padding: 12px 14px">
              <div style="font-size: 16px; font-weight: 800; color: #A5B4FC; min-width: 52px">${escapeHtml(r.time)}</div>
              <div style="flex-grow: 1; min-width: 0">
                <div style="font-size: 16px; font-weight: 700; color: #FFFFFF">${escapeHtml(r.title)}</div>
                <div style="font-size: 14px; font-weight: 500; color: #94A3B8">${escapeHtml(r.court)}</div>
              </div>
              <div style="font-size: 13px; font-weight: 700; color: #E0E7FF; background: #4338CA; border-radius: 999px; padding: 4px 10px">${escapeHtml(r.stage)}</div>
            </div>`
              )
              .join('')}
          </div>
          <div style="font-size: 13px; font-weight: 500; color: #94A3B8">${escapeHtml(c.sampleCaption || 'Illustration with made-up names and cases.')}</div>
        </div>
      </div>
    </div>
  </div>`;
      }

      case 'benefits': {
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section style="background: #FFFFFF">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 40px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; text-wrap: balance">${escapeHtml(c.heading || '')}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 24px">
        ${items
          .map(
            (item: any) => `
        <div style="display: flex; flex-direction: column; gap: 10px">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: #EEF2FF; display: flex; align-items: center; justify-content: center">${renderIconSvg(item.icon, 26)}</div>
          <h3 style="margin: 4px 0 0; font-size: 22px; font-weight: 800">${escapeHtml(item.title)}</h3>
          <p style="margin: 0; font-size: 17px; line-height: 1.55; font-weight: 500; color: #475569">${escapeHtml(item.description)}</p>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </section>`;
      }

      case 'features': {
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section id="features" style="background: #F8FAFC">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 40px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; text-wrap: balance">${escapeHtml(c.heading || '')}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 16px">
        ${items
          .map(
            (item: any) => `
        <div style="box-sizing: border-box; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 14px; padding: 22px; display: flex; flex-direction: column; gap: 6px">
          <div style="width: 40px; height: 40px; border-radius: 10px; background: #EEF2FF; display: flex; align-items: center; justify-content: center; margin-bottom: 6px">${renderIconSvg(item.icon, 22)}</div>
          <h3 style="margin: 0; font-size: 18px; font-weight: 800">${escapeHtml(item.title)}</h3>
          <p style="margin: 0; font-size: 16px; line-height: 1.5; font-weight: 500; color: #475569">${escapeHtml(item.description)}</p>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </section>`;
      }

      case 'steps': {
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section style="background: #FFFFFF">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 40px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; text-wrap: balance">${escapeHtml(c.heading || '')}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 24px">
        ${items
          .map(
            (item: any, idx: number) => `
        <div style="display: flex; gap: 16px">
          <div style="flex-shrink: 0; width: 44px; height: 44px; border-radius: 999px; background: #4F46E5; color: #FFFFFF; font-size: 20px; font-weight: 800; display: flex; align-items: center; justify-content: center">${escapeHtml(item.step || idx + 1)}</div>
          <div style="display: flex; flex-direction: column; gap: 6px">
            <h3 style="margin: 0; font-size: 20px; font-weight: 800">${escapeHtml(item.title)}</h3>
            <p style="margin: 0; font-size: 17px; line-height: 1.55; font-weight: 500; color: #475569">${escapeHtml(item.description)}</p>
          </div>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </section>`;
      }

      case 'security': {
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section style="background: #0F172A">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 40px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; color: #FFFFFF; text-wrap: balance">${escapeHtml(c.heading || '')}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 16px">
        ${items
          .map(
            (item: any) => `
        <div style="box-sizing: border-box; background: #1E293B; border: 1px solid #334155; border-radius: 14px; padding: 22px; display: flex; flex-direction: column; gap: 8px">
          <h3 style="margin: 0; font-size: 19px; font-weight: 800; color: #FFFFFF">${escapeHtml(item.title)}</h3>
          <p style="margin: 0; font-size: 16px; line-height: 1.5; font-weight: 500; color: #CBD5E1">${escapeHtml(item.description)}</p>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </section>`;
      }

      case 'faq': {
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section id="faq" style="background: #FFFFFF">
    <div style="max-width: 820px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px">${escapeHtml(c.heading || '')}</h2>
      <div style="display: flex; flex-direction: column">
        ${items
          .map(
            (item: any, idx: number) => `
        <details style="border-top: 1px solid #CBD5E1; ${idx === items.length - 1 ? 'border-bottom: 1px solid #CBD5E1; ' : ''}padding: 6px 0">
          <summary style="font-size: 18px; font-weight: 800; padding: 14px 0; min-height: 44px; box-sizing: border-box">${escapeHtml(item.q)}</summary>
          <p style="margin: 0 0 14px; font-size: 17px; line-height: 1.6; font-weight: 500; color: #475569">${escapeHtml(item.a)}</p>
        </details>`
          )
          .join('')}
      </div>
    </div>
  </section>`;
      }

      case 'cta':
        return `
  <section style="background: #4F46E5">
    <div style="max-width: 1120px; margin: 0 auto; padding: 64px 24px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 28px">
      <div style="display: flex; flex-direction: column; gap: 10px; max-width: 620px">
        <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; color: #FFFFFF; text-wrap: balance">${escapeHtml(c.heading || '')}</h2>
        <p style="margin: 0; font-size: 18px; line-height: 1.55; font-weight: 500; color: #FFFFFF">${escapeHtml(c.description || '')}</p>
        ${c.noteBn ? `<div style="font-family: 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif; font-size: 18px; line-height: 1.4; font-weight: 700; color: #FFFFFF">${escapeHtml(c.noteBn)}</div>` : ''}
      </div>
      <a href="${demoWaHref}" style="display: inline-flex; align-items: center; min-height: 56px; box-sizing: border-box; padding: 0 32px; border-radius: 12px; background: #FFFFFF; color: #0F172A; font-size: 18px; font-weight: 800">${escapeHtml(c.buttonText || 'Message on WhatsApp')}</a>
    </div>
  </section>`;

      case 'custom': {
        const paragraphs = Array.isArray(c.paragraphs) ? c.paragraphs : [];
        const items = Array.isArray(c.items) ? c.items : [];
        return `
  <section id="${escapeHtml(sec.key)}" style="background: #FFFFFF">
    <div style="max-width: 820px; margin: 0 auto; padding: 64px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 20px">
      <h2 style="margin: 0; font-size: 32px; line-height: 1.2; font-weight: 800">${escapeHtml(c.title || '')}</h2>
      ${paragraphs.map((p: any) => `<p style="margin: 0; font-size: 17px; line-height: 1.6; font-weight: 500; color: #475569">${escapeHtml(p)}</p>`).join('')}
      ${
        items.length > 0
          ? `<ul style="margin: 8px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px">${items
              .map(
                (it: any) =>
                  `<li style="font-size: 17px; line-height: 1.5; color: #0F172A"><strong>${escapeHtml(it.title)}</strong>${it.description ? ` — <span style="color: #475569">${escapeHtml(it.description)}</span>` : ''}</li>`
              )
              .join('')}</ul>`
          : ''
      }
    </div>
  </section>`;
      }
    }
  };

  // Videos block (rendered right after hero)
  const renderVideosBlock = () => {
    const videos = (payload.videos || []).filter((v) => sanitizeYoutubeId(v.youtubeId));
    if (videos.length === 0) return '';
    return `
  <section id="videos" style="background: #F8FAFC">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; text-wrap: balance">${lang === 'bn' ? 'সফটওয়্যারটি দেখুন' : 'See it in action'}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(480px, 100%), 1fr)); gap: 28px">
        ${videos
          .map((v) => {
            const ytId = sanitizeYoutubeId(v.youtubeId)!;
            const title = lang === 'bn' ? v.titleBn || v.titleEn : v.titleEn;
            const desc = lang === 'bn' ? v.descriptionBn || v.descriptionEn : v.descriptionEn;
            return `
        <div style="display: flex; flex-direction: column; gap: 14px; color: #0F172A">
          <div style="aspect-ratio: 16 / 9; border-radius: 16px; overflow: hidden; background: #0F172A">
            <iframe
              src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}"
              title="${escapeHtml(title)}"
              loading="lazy"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              style="width: 100%; height: 100%; border: 0; display: block"
            ></iframe>
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px">
            <h3 style="margin: 0; font-size: 22px; font-weight: 800">${escapeHtml(title)}</h3>
            <p style="margin: 0; font-size: 17px; line-height: 1.5; font-weight: 500; color: #475569">${escapeHtml(desc)}</p>
          </div>
        </div>`;
          })
          .join('')}
      </div>
    </div>
  </section>`;
  };

  // Pricing block (dynamically computed from plans table)
  const renderPricingBlock = () => {
    const plans = payload.pricing?.plans || [];
    const heading = lang === 'bn' ? pricingDisplay.headingBn || pricingDisplay.headingEn : pricingDisplay.headingEn || 'Simple monthly plans';
    const badge = lang === 'bn' ? pricingDisplay.foundingBadgeBn || pricingDisplay.foundingBadgeEn : pricingDisplay.foundingBadgeEn || '';
    const annualRule = lang === 'bn' ? pricingDisplay.annualRuleBn || pricingDisplay.annualRuleEn : pricingDisplay.annualRuleEn || '';
    const customPrompt = lang === 'bn' ? pricingDisplay.customPlanPromptBn || pricingDisplay.customPlanPromptEn : pricingDisplay.customPlanPromptEn || '';
    const customLink = lang === 'bn' ? pricingDisplay.customPlanLinkTextBn || pricingDisplay.customPlanLinkTextEn : pricingDisplay.customPlanLinkTextEn || 'Contact us';
    const customSuffix = lang === 'bn' ? pricingDisplay.customPlanSuffixBn || pricingDisplay.customPlanSuffixEn : pricingDisplay.customPlanSuffixEn || '';
    const highlightBadge = lang === 'bn' ? pricingDisplay.highlightBadgeBn || pricingDisplay.highlightBadgeEn : pricingDisplay.highlightBadgeEn || 'FOR TEAMS';

    return `
  <section id="pricing" style="background: #F8FAFC">
    <div style="max-width: 1120px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
      <div style="display: flex; flex-direction: column; gap: 12px">
        <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px; max-width: 640px; text-wrap: balance">${escapeHtml(heading)}</h2>
        ${badge ? `<div style="align-self: flex-start; background: #EEF2FF; color: #3730A3; font-size: 15px; font-weight: 800; padding: 7px 14px; border-radius: 999px">${escapeHtml(badge)}</div>` : ''}
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 20px; padding-top: 12px">
        ${plans
          .map((p) => {
            const displayPrice = p.foundingPriceBdt ?? p.regularPriceBdt;
            const hasFoundingDiscount = p.foundingPriceBdt !== null && p.foundingPriceBdt < p.regularPriceBdt;
            if (p.highlighted) {
              return `
        <div style="position: relative; box-sizing: border-box; background: #4F46E5; border-radius: 16px; padding: 26px; display: flex; flex-direction: column; gap: 6px">
          <div style="position: absolute; top: -12px; left: 22px; background: #0F172A; color: #FFFFFF; font-size: 12px; font-weight: 800; letter-spacing: 1.5px; padding: 5px 12px; border-radius: 999px">${escapeHtml(highlightBadge)}</div>
          <div style="font-size: 20px; font-weight: 800; color: #FFFFFF">${escapeHtml(p.name)}</div>
          <div style="display: flex; align-items: baseline; gap: 8px"><span style="font-size: 46px; font-weight: 800; line-height: 1.15; color: #FFFFFF">৳${displayPrice.toLocaleString('en-US')}</span><span style="font-size: 17px; font-weight: 700; color: #E0E7FF">/ month</span></div>
          <div style="font-size: 17px; font-weight: 500; color: #FFFFFF">${p.includedUsers} users · ${p.includedDevices} devices</div>
          <div style="font-size: 16px; font-weight: 800; color: #FFFFFF">Just ৳${p.perUserBdt} per user</div>
          ${hasFoundingDiscount ? `<div style="font-size: 15px; font-weight: 500; color: #E0E7FF">Regular ৳${p.regularPriceBdt.toLocaleString('en-US')}</div>` : ''}
        </div>`;
            }
            return `
        <div style="box-sizing: border-box; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 16px; padding: 26px; display: flex; flex-direction: column; gap: 6px">
          <div style="font-size: 20px; font-weight: 800">${escapeHtml(p.name)}</div>
          <div style="display: flex; align-items: baseline; gap: 8px"><span style="font-size: 46px; font-weight: 800; line-height: 1.15; color: #4F46E5">৳${displayPrice.toLocaleString('en-US')}</span><span style="font-size: 17px; font-weight: 700; color: #475569">/ month</span></div>
          <div style="font-size: 17px; font-weight: 500">${p.includedUsers} users · ${p.includedDevices} devices</div>
          ${hasFoundingDiscount ? `<div style="font-size: 15px; font-weight: 500; color: #475569">Regular ৳${p.regularPriceBdt.toLocaleString('en-US')}</div>` : ''}
        </div>`;
          })
          .join('')}
      </div>

      <p style="margin: 0; font-size: 17px; line-height: 1.6; font-weight: 500; color: #0F172A; max-width: 760px">${escapeHtml(annualRule)} ${escapeHtml(customPrompt)} <a href="${customWaHref}" style="color: #4F46E5; font-weight: 800; text-decoration: underline">${escapeHtml(customLink)}</a> ${escapeHtml(customSuffix)}</p>
    </div>
  </section>`;
  };

  // Updates block (pinned on top, then newest first)
  const renderUpdatesBlock = () => {
    const sortedUpdates = [...(payload.updates || [])].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.date).localeCompare(String(a.date));
    });
    if (sortedUpdates.length === 0) return '';
    return `
  <section id="updates" style="background: #F8FAFC">
    <div style="max-width: 820px; margin: 0 auto; padding: 72px 24px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
      <h2 style="margin: 0; font-size: 36px; line-height: 1.15; font-weight: 800; letter-spacing: -0.5px">${lang === 'bn' ? 'সংবাদ ও আপডেট' : 'News & updates'}</h2>
      <div style="display: flex; flex-direction: column">
        ${sortedUpdates
          .map((u, idx) => {
            const title = lang === 'bn' ? u.titleBn || u.titleEn : u.titleEn;
            const body = lang === 'bn' ? u.bodyBn || u.bodyEn : u.bodyEn;
            const isNews = u.tag === 'NEWS';
            return `
        <article style="display: flex; flex-wrap: wrap; gap: 8px 32px; border-top: 1px solid #CBD5E1; ${idx === sortedUpdates.length - 1 ? 'border-bottom: 1px solid #CBD5E1; ' : ''}padding: 22px 0">
          <div style="width: 140px; flex-shrink: 0; font-size: 16px; font-weight: 700; color: #475569">${escapeHtml(u.date)}</div>
          <div style="flex: 1 1 320px; display: flex; flex-direction: column; gap: 6px">
            <div style="display: flex; align-items: center; gap: 8px">
              <span style="background: ${isNews ? '#EEF2FF' : '#E2E8F0'}; color: ${isNews ? '#3730A3' : '#0F172A'}; font-size: 12px; font-weight: 800; letter-spacing: 1.5px; padding: 4px 10px; border-radius: 999px">${escapeHtml(u.tag)}</span>
              ${u.pinned ? `<span style="background: #FEF3C7; color: #92400E; font-size: 11px; font-weight: 800; letter-spacing: 1px; padding: 3px 8px; border-radius: 999px">PINNED</span>` : ''}
            </div>
            <h3 style="margin: 0; font-size: 20px; font-weight: 800">${escapeHtml(title)}</h3>
            <p style="margin: 0; font-size: 17px; line-height: 1.55; font-weight: 500; color: #475569">${escapeHtml(body)}</p>
          </div>
        </article>`;
          })
          .join('')}
      </div>
    </div>
  </section>`;
  };

  // Assemble sections in sortOrder, inserting Videos after hero, Pricing before faq/cta, and Updates after faq
  const orderedSections = [...payload.sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const bodyChunks: string[] = [];
  let videosInserted = false;
  let pricingInserted = false;
  let updatesInserted = false;

  for (const sec of orderedSections) {
    if (sec.type === 'faq' && !pricingInserted) {
      bodyChunks.push(renderPricingBlock());
      pricingInserted = true;
    }
    if (sec.type === 'cta' && !pricingInserted) {
      bodyChunks.push(renderPricingBlock());
      pricingInserted = true;
    }
    if (sec.type === 'cta' && !updatesInserted) {
      bodyChunks.push(renderUpdatesBlock());
      updatesInserted = true;
    }

    bodyChunks.push(renderSection(sec));

    if (sec.type === 'hero' && !videosInserted) {
      bodyChunks.push(renderVideosBlock());
      videosInserted = true;
    }
  }

  if (!videosInserted) bodyChunks.unshift(renderVideosBlock());
  if (!pricingInserted) bodyChunks.push(renderPricingBlock());
  if (!updatesInserted) bodyChunks.push(renderUpdatesBlock());

  const footer = `
  <footer style="background: #0F172A">
    <div style="max-width: 1120px; margin: 0 auto; padding: 40px 24px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px">
      <div style="display: flex; align-items: center; gap: 12px">
        ${LOGO_SVG}
        <div style="display: flex; flex-direction: column; gap: 2px">
          <span style="font-size: 18px; font-weight: 800; color: #FFFFFF; white-space: nowrap">LAWYERS <span style="color: #818CF8">e</span>Chamber</span>
          <span style="font-size: 13px; font-weight: 700; letter-spacing: 2px; color: #94A3B8">SMART PRACTICE MANAGEMENT</span>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 4px; font-size: 16px; font-weight: 500; color: #CBD5E1">
        <span>${escapeHtml(contact.ownerName || 'MD Rejwan Ahmed Riad')}</span>
        <span>${escapeHtml(contact.displayPhone || '01712635642')} · ${escapeHtml(contact.domainText || 'lawyersechamber.app')}</span>
      </div>
    </div>
  </footer>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${pageDesc}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:title" content="${pageTitle}" />
  <meta property="og:description" content="${pageDesc}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:image" content="${ogImageUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@500;700&amp;family=Plus+Jakarta+Sans:wght@500;700;800&amp;display=swap" />
  <style>
    body { margin: 0; font-family: 'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, sans-serif; color: #0F172A; background: #F8FAFC; }
    html { scroll-behavior: smooth; }
    a { text-decoration: none; }
    summary { cursor: pointer; }
    @media (max-width: 720px) { .nav-links { display: none !important; } }
  </style>
</head>
<body>
  <main>
    ${bodyChunks.join('\n')}
  </main>
  ${footer}
</body>
</html>`;
}

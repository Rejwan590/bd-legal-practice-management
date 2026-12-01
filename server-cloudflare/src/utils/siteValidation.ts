import { z } from 'zod';

const HTML_TAG_OR_ANGLE_BRACKET_RE = /<[^>]*>|[<>]/;
export const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
export const WHATSAPP_DIGITS_RE = /^[0-9]{7,15}$/;

export function hasRawHtml(value: string): boolean {
  return HTML_TAG_OR_ANGLE_BRACKET_RE.test(value);
}

export function plainTextSchema(minLen = 1, maxLen = 500) {
  return z
    .string()
    .trim()
    .min(minLen, `Must be at least ${minLen} character(s)`)
    .max(maxLen, `Must be at most ${maxLen} characters`)
    .refine((val) => !hasRawHtml(val), {
      message: 'Raw HTML tags or angle brackets (<, >) are not allowed; plain text only',
    });
}

export const httpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val.startsWith('https://')) return false;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must be a valid https:// URL' }
  );

export function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (YOUTUBE_ID_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0] || '';
      return YOUTUBE_ID_RE.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_RE.test(vParam)) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'v')) {
        return YOUTUBE_ID_RE.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const youtubeInputSchema = z
  .string()
  .trim()
  .min(1, 'YouTube ID or URL is required')
  .max(300)
  .transform((val, ctx) => {
    const id = extractYoutubeId(val);
    if (!id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Must be a valid 11-character YouTube video ID or YouTube URL',
      });
      return z.NEVER;
    }
    return id;
  });

export const sectionTypeSchema = z.enum([
  'hero',
  'benefits',
  'features',
  'steps',
  'security',
  'faq',
  'cta',
  'custom',
]);

// Validates all nested plain-text strings in a section JSON object (max depth 4, max 50 items)
function validateJsonPlainText(val: unknown, depth = 0): boolean {
  if (depth > 4) return false;
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    return val.length <= 2000 && !hasRawHtml(val);
  }
  if (typeof val === 'number' || typeof val === 'boolean') return true;
  if (Array.isArray(val)) {
    return val.length <= 50 && val.every((item) => validateJsonPlainText(item, depth + 1));
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    return (
      entries.length <= 40 &&
      entries.every(([k, v]) => k.length <= 64 && !hasRawHtml(k) && validateJsonPlainText(v, depth + 1))
    );
  }
  return false;
}

export const sectionContentSchema = z
  .record(z.string(), z.unknown())
  .refine((obj) => validateJsonPlainText(obj), {
    message: 'Section content must contain plain text only (no HTML) within length limits',
  });

export const customSectionContentSchema = z.object({
  title: plainTextSchema(1, 160),
  paragraphs: z.array(plainTextSchema(1, 2000)).min(1).max(20),
  items: z
    .array(
      z.object({
        title: plainTextSchema(1, 160),
        description: plainTextSchema(0, 1000).optional(),
      })
    )
    .max(30)
    .optional(),
});

export const createSectionSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, 'Key must be lowercase alphanumeric with hyphens'),
  type: sectionTypeSchema,
  sortOrder: z.number().int().min(0).max(1000).optional(),
  visible: z.boolean().optional(),
  contentEnJson: sectionContentSchema,
  contentBnJson: sectionContentSchema,
  status: z.enum(['draft', 'published']).optional(),
});

export const updateSectionSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  type: sectionTypeSchema.optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  visible: z.boolean().optional(),
  contentEnJson: sectionContentSchema.optional(),
  contentBnJson: sectionContentSchema.optional(),
  status: z.enum(['draft', 'published']).optional(),
});

export const reorderIdsSchema = z.object({
  orderedIds: z.array(z.string().trim().min(1).max(100)).min(1).max(100),
});

export const createUpdateSchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  tag: z.enum(['NEWS', 'UPDATE']),
  titleEn: plainTextSchema(1, 180),
  titleBn: plainTextSchema(1, 180),
  bodyEn: plainTextSchema(1, 2000),
  bodyBn: plainTextSchema(1, 2000),
  pinned: z.boolean().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

export const updateUpdateSchema = createUpdateSchema.partial();

export const createVideoSchema = z.object({
  kind: z.enum(['overview', 'tutorial', 'other']),
  titleEn: plainTextSchema(1, 160),
  titleBn: plainTextSchema(1, 160),
  descriptionEn: plainTextSchema(1, 1000),
  descriptionBn: plainTextSchema(1, 1000),
  youtubeId: youtubeInputSchema,
  sortOrder: z.number().int().min(0).max(1000).optional(),
  visible: z.boolean().optional(),
  status: z.enum(['draft', 'published']).optional(),
});

export const updateVideoSchema = createVideoSchema.partial();

export const contactSettingsSchema = z.object({
  whatsappNumber: z
    .string()
    .trim()
    .regex(WHATSAPP_DIGITS_RE, 'WhatsApp number must contain digits only (7–15 digits)'),
  whatsappDemoMessageEn: plainTextSchema(1, 300),
  whatsappCustomPlanMessageEn: plainTextSchema(1, 300),
  ownerName: plainTextSchema(1, 120),
  displayPhone: plainTextSchema(1, 40),
  domainText: plainTextSchema(1, 120),
  appUrl: httpsUrlSchema.optional(),
});

export const seoSettingsSchema = z.object({
  titleEn: plainTextSchema(1, 120),
  titleBn: plainTextSchema(1, 120),
  descriptionEn: plainTextSchema(1, 320),
  descriptionBn: plainTextSchema(1, 320),
  canonicalUrl: httpsUrlSchema,
  ogImageUrl: httpsUrlSchema.optional(),
});

export const pricingDisplaySettingsSchema = z.object({
  headingEn: plainTextSchema(1, 160),
  headingBn: plainTextSchema(1, 160),
  foundingBadgeEn: plainTextSchema(1, 200),
  foundingBadgeBn: plainTextSchema(1, 200),
  annualRuleEn: plainTextSchema(1, 300),
  annualRuleBn: plainTextSchema(1, 300),
  customPlanPromptEn: plainTextSchema(1, 200),
  customPlanPromptBn: plainTextSchema(1, 200),
  customPlanLinkTextEn: plainTextSchema(1, 100),
  customPlanLinkTextBn: plainTextSchema(1, 100),
  customPlanSuffixEn: plainTextSchema(0, 100).optional(),
  customPlanSuffixBn: plainTextSchema(0, 100).optional(),
  highlightedPlanId: z.string().trim().min(1).max(64).optional(),
  highlightBadgeEn: plainTextSchema(1, 60).optional(),
  highlightBadgeBn: plainTextSchema(1, 60).optional(),
  foundingPricesBdt: z.record(z.string(), z.number().int().min(0).max(1000000)).optional(),
});

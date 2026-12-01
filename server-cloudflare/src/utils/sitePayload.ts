import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import * as schema from '../db/schema';
import { ChamberDatabase } from '../db/client';
import { calculatePricing } from './pricing';

export interface PublicPlanItem {
  id: string;
  name: string;
  regularPriceBdt: number;
  foundingPriceBdt: number | null;
  includedUsers: number;
  includedDevices: number;
  extraUserPriceBdt: number;
  extraDevicePriceBdt: number;
  durationMonths: number;
  annualTotalBdt: number;
  perUserBdt: number;
  highlighted: boolean;
}

export async function buildSitePayload(db: ChamberDatabase, includeDrafts: boolean) {
  const [settingsRows, sectionRows, videoRows, updateRows, planRows] = await Promise.all([
    db.select().from(schema.siteSettings),
    db
      .select()
      .from(schema.siteSections)
      .where(
        includeDrafts
          ? isNull(schema.siteSections.deletedAt)
          : and(
              isNull(schema.siteSections.deletedAt),
              eq(schema.siteSections.status, 'published'),
              eq(schema.siteSections.visible, true)
            )
      )
      .orderBy(asc(schema.siteSections.sortOrder)),
    db
      .select()
      .from(schema.siteVideos)
      .where(
        includeDrafts
          ? isNull(schema.siteVideos.deletedAt)
          : and(
              isNull(schema.siteVideos.deletedAt),
              eq(schema.siteVideos.status, 'published'),
              eq(schema.siteVideos.visible, true)
            )
      )
      .orderBy(asc(schema.siteVideos.sortOrder)),
    db
      .select()
      .from(schema.siteUpdates)
      .where(
        includeDrafts
          ? isNull(schema.siteUpdates.deletedAt)
          : and(
              isNull(schema.siteUpdates.deletedAt),
              eq(schema.siteUpdates.status, 'published')
            )
      )
      .orderBy(desc(schema.siteUpdates.pinned), desc(schema.siteUpdates.date), desc(schema.siteUpdates.publishedAt)),
    db
      .select()
      .from(schema.plans)
      .where(and(eq(schema.plans.status, 'active'), isNull(schema.plans.deletedAt)))
      .orderBy(asc(schema.plans.priceBdt)),
  ]);

  const settingsMap: Record<string, Record<string, unknown>> = {};
  for (const row of settingsRows) {
    settingsMap[row.key] = (row.valueJson as Record<string, unknown>) || {};
  }

  const pricingDisplay = (settingsMap.pricing_display || {}) as {
    headingEn?: string;
    headingBn?: string;
    foundingBadgeEn?: string;
    foundingBadgeBn?: string;
    annualRuleEn?: string;
    annualRuleBn?: string;
    customPlanPromptEn?: string;
    customPlanPromptBn?: string;
    customPlanLinkTextEn?: string;
    customPlanLinkTextBn?: string;
    customPlanSuffixEn?: string;
    customPlanSuffixBn?: string;
    highlightedPlanId?: string;
    highlightBadgeEn?: string;
    highlightBadgeBn?: string;
    foundingPricesBdt?: Record<string, number>;
  };

  const foundingMap = pricingDisplay.foundingPricesBdt || {};
  const highlightedPlanId = pricingDisplay.highlightedPlanId || 'chamber';

  const computedPlans: PublicPlanItem[] = planRows.map((p) => {
    const breakdown = calculatePricing({
      id: p.id,
      name: p.name,
      priceBdt: p.priceBdt,
      seats: p.seats,
      includedUsers: p.includedUsers,
      includedDevices: p.includedDevices,
      extraUserPriceBdt: p.extraUserPriceBdt,
      extraDevicePriceBdt: p.extraDevicePriceBdt,
      durationMonths: p.durationMonths,
    });
    const foundingPrice =
      typeof foundingMap[p.id] === 'number' && Number.isFinite(foundingMap[p.id])
        ? foundingMap[p.id]
        : null;
    const displayPrice = foundingPrice ?? breakdown.planBasePriceBdt;
    const users = Math.max(1, breakdown.includedUsers);

    return {
      id: p.id,
      name: p.name,
      regularPriceBdt: breakdown.planBasePriceBdt,
      foundingPriceBdt: foundingPrice,
      includedUsers: breakdown.includedUsers,
      includedDevices: breakdown.includedDevices,
      extraUserPriceBdt: breakdown.planExtraUserPriceBdt,
      extraDevicePriceBdt: breakdown.planExtraDevicePriceBdt,
      durationMonths: p.durationMonths,
      annualTotalBdt: breakdown.annualTotal,
      perUserBdt: Math.round(displayPrice / users),
      highlighted: p.id === highlightedPlanId,
    };
  });

  const sections = sectionRows.map((s) => ({
    ...(includeDrafts ? { id: s.id, status: s.status, visible: s.visible } : {}),
    key: s.key,
    type: s.type,
    sortOrder: s.sortOrder,
    contentEn: s.contentEnJson,
    contentBn: s.contentBnJson,
  }));

  const videos = videoRows.map((v) => ({
    ...(includeDrafts ? { id: v.id, status: v.status, visible: v.visible } : {}),
    kind: v.kind,
    titleEn: v.titleEn,
    titleBn: v.titleBn,
    descriptionEn: v.descriptionEn,
    descriptionBn: v.descriptionBn,
    youtubeId: v.youtubeId,
    sortOrder: v.sortOrder,
  }));

  const updates = updateRows
    .filter((u) => includeDrafts || u.status === 'published')
    .map((u) => ({
      ...(includeDrafts ? { id: u.id, status: u.status } : {}),
      date: u.date,
      tag: u.tag,
      titleEn: u.titleEn,
      titleBn: u.titleBn,
      bodyEn: u.bodyEn,
      bodyBn: u.bodyBn,
      pinned: Boolean(u.pinned),
      publishedAt: u.publishedAt,
    }));

  return {
    settings: {
      contact: settingsMap.contact || {},
      seo: settingsMap.seo || {},
      pricingDisplay,
      lastPublishedAt: (settingsMap.general?.lastPublishedAt as string | undefined) || null,
    },
    sections,
    videos,
    updates,
    pricing: {
      plans: computedPlans,
      extraUserPriceBdt: computedPlans[0]?.extraUserPriceBdt ?? 100,
      extraDevicePriceBdt: computedPlans[0]?.extraDevicePriceBdt ?? 100,
    },
  };
}

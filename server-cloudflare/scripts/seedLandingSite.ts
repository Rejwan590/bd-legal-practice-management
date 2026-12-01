import fs from 'node:fs';
import { eq } from 'drizzle-orm';
import { ChamberDatabase } from '../src/db/client';
import * as schema from '../src/db/schema';
import { DEFAULT_SITE_PAYLOAD } from '../../landing/fallbackData';

export async function seedLandingSite(db: ChamberDatabase, adminId: string | null = null) {
  const nowIso = new Date().toISOString();

  // 1. Seed site_settings (contact, seo, pricing_display, general)
  const settingsEntries: Array<{ key: string; value: Record<string, unknown> }> = [
    { key: 'contact', value: DEFAULT_SITE_PAYLOAD.settings.contact as Record<string, unknown> },
    { key: 'seo', value: DEFAULT_SITE_PAYLOAD.settings.seo as Record<string, unknown> },
    { key: 'pricing_display', value: DEFAULT_SITE_PAYLOAD.settings.pricingDisplay as Record<string, unknown> },
    { key: 'general', value: { lastPublishedAt: nowIso, lastPublishedBy: adminId } },
  ];

  for (const entry of settingsEntries) {
    const existing = await db
      .select()
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, entry.key))
      .limit(1);

    if (existing[0]) {
      await db
        .update(schema.siteSettings)
        .set({ valueJson: entry.value, updatedAt: nowIso, updatedBy: adminId })
        .where(eq(schema.siteSettings.key, entry.key));
    } else {
      await db.insert(schema.siteSettings).values({
        key: entry.key,
        valueJson: entry.value,
        updatedAt: nowIso,
        updatedBy: adminId,
      });
    }
  }

  // 2. Seed site_sections from Main.dc.html copy
  for (const sec of DEFAULT_SITE_PAYLOAD.sections) {
    const existing = await db
      .select()
      .from(schema.siteSections)
      .where(eq(schema.siteSections.key, sec.key))
      .limit(1);

    if (existing[0]) {
      await db
        .update(schema.siteSections)
        .set({
          type: sec.type,
          sortOrder: sec.sortOrder,
          visible: true,
          contentEnJson: sec.contentEn,
          contentBnJson: sec.contentBn,
          status: 'published',
          deletedAt: null,
          updatedAt: nowIso,
          updatedBy: adminId,
        })
        .where(eq(schema.siteSections.key, sec.key));
    } else {
      await db.insert(schema.siteSections).values({
        id: `sec-${sec.key}`,
        key: sec.key,
        type: sec.type,
        sortOrder: sec.sortOrder,
        visible: true,
        contentEnJson: sec.contentEn,
        contentBnJson: sec.contentBn,
        status: 'published',
        deletedAt: null,
        updatedAt: nowIso,
        updatedBy: adminId,
      });
    }
  }

  // 3. Seed site_videos
  for (const vid of DEFAULT_SITE_PAYLOAD.videos) {
    const vidId = `vid-${vid.kind}-${vid.sortOrder}`;
    const existing = await db
      .select()
      .from(schema.siteVideos)
      .where(eq(schema.siteVideos.id, vidId))
      .limit(1);

    if (!existing[0]) {
      await db.insert(schema.siteVideos).values({
        id: vidId,
        kind: vid.kind,
        titleEn: vid.titleEn,
        titleBn: vid.titleBn,
        descriptionEn: vid.descriptionEn,
        descriptionBn: vid.descriptionBn,
        youtubeId: vid.youtubeId,
        sortOrder: vid.sortOrder,
        visible: true,
        status: 'published',
        deletedAt: null,
        updatedAt: nowIso,
        updatedBy: adminId,
      });
    }
  }

  // 4. Seed site_updates
  for (let i = 0; i < DEFAULT_SITE_PAYLOAD.updates.length; i++) {
    const upd = DEFAULT_SITE_PAYLOAD.updates[i];
    const updId = `upd-seed-${i + 1}`;
    const existing = await db
      .select()
      .from(schema.siteUpdates)
      .where(eq(schema.siteUpdates.id, updId))
      .limit(1);

    if (!existing[0]) {
      await db.insert(schema.siteUpdates).values({
        id: updId,
        date: upd.date,
        tag: upd.tag,
        titleEn: upd.titleEn,
        titleBn: upd.titleBn,
        bodyEn: upd.bodyEn,
        bodyBn: upd.bodyBn,
        pinned: upd.pinned,
        status: 'published',
        publishedAt: upd.publishedAt || nowIso,
        deletedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        updatedBy: adminId,
      });
    }
  }
}

// CLI execution: emits idempotent SQL for local D1 (`--sql`) or verifies against in-memory D1 (`--verify`)
function sqlEscape(val: string): string {
  return `'${val.replace(/'/g, "''")}'`;
}

if (typeof process !== 'undefined' && (process.argv.includes('--sql') || process.argv.includes('--sql-ignore'))) {
  const insertVerb = process.argv.includes('--sql-ignore') ? 'INSERT OR IGNORE' : 'INSERT OR REPLACE';
  const nowIso = new Date().toISOString();
  const stmts: string[] = [];

  const settingsEntries: Array<{ key: string; value: Record<string, unknown> }> = [
    { key: 'contact', value: DEFAULT_SITE_PAYLOAD.settings.contact as Record<string, unknown> },
    { key: 'seo', value: DEFAULT_SITE_PAYLOAD.settings.seo as Record<string, unknown> },
    { key: 'pricing_display', value: DEFAULT_SITE_PAYLOAD.settings.pricingDisplay as Record<string, unknown> },
    { key: 'general', value: { lastPublishedAt: nowIso, lastPublishedBy: null } },
  ];

  for (const s of settingsEntries) {
    stmts.push(
      `${insertVerb} INTO site_settings (key, value_json, updated_at, updated_by) VALUES (${sqlEscape(s.key)}, ${sqlEscape(JSON.stringify(s.value))}, ${sqlEscape(nowIso)}, NULL);`
    );
  }
  for (const sec of DEFAULT_SITE_PAYLOAD.sections) {
    stmts.push(
      `${insertVerb} INTO site_sections (id, key, type, sort_order, visible, content_en_json, content_bn_json, status, deleted_at, updated_at, updated_by) VALUES (${sqlEscape(`sec-${sec.key}`)}, ${sqlEscape(sec.key)}, ${sqlEscape(sec.type)}, ${sec.sortOrder}, 1, ${sqlEscape(JSON.stringify(sec.contentEn))}, ${sqlEscape(JSON.stringify(sec.contentBn))}, 'published', NULL, ${sqlEscape(nowIso)}, NULL);`
    );
  }
  for (const vid of DEFAULT_SITE_PAYLOAD.videos) {
    stmts.push(
      `${insertVerb} INTO site_videos (id, kind, title_en, title_bn, description_en, description_bn, youtube_id, sort_order, visible, status, deleted_at, updated_at, updated_by) VALUES (${sqlEscape(`vid-${vid.kind}-${vid.sortOrder}`)}, ${sqlEscape(vid.kind)}, ${sqlEscape(vid.titleEn)}, ${sqlEscape(vid.titleBn)}, ${sqlEscape(vid.descriptionEn)}, ${sqlEscape(vid.descriptionBn)}, ${sqlEscape(vid.youtubeId)}, ${vid.sortOrder}, 1, 'published', NULL, ${sqlEscape(nowIso)}, NULL);`
    );
  }
  for (let i = 0; i < DEFAULT_SITE_PAYLOAD.updates.length; i++) {
    const u = DEFAULT_SITE_PAYLOAD.updates[i];
    stmts.push(
      `${insertVerb} INTO site_updates (id, date, tag, title_en, title_bn, body_en, body_bn, pinned, status, published_at, deleted_at, created_at, updated_at, updated_by) VALUES (${sqlEscape(`upd-seed-${i + 1}`)}, ${sqlEscape(u.date)}, ${sqlEscape(u.tag)}, ${sqlEscape(u.titleEn)}, ${sqlEscape(u.titleBn)}, ${sqlEscape(u.bodyEn)}, ${sqlEscape(u.bodyBn)}, ${u.pinned ? 1 : 0}, 'published', ${sqlEscape(u.publishedAt || nowIso)}, NULL, ${sqlEscape(nowIso)}, ${sqlEscape(nowIso)}, NULL);`
    );
  }
  const outIdx = process.argv.indexOf('--out');
  const sqlText = stmts.join('\n') + '\n';
  if (outIdx !== -1 && process.argv[outIdx + 1]) {
    fs.writeFileSync(process.argv[outIdx + 1], sqlText, 'utf8');
    console.log(`Wrote UTF-8 seed SQL to ${process.argv[outIdx + 1]}`);
  } else {
    console.log(sqlText);
  }
}

import { Hono } from 'hono';
import { asc, desc, eq, isNull } from 'drizzle-orm';
import { Env } from '../middleware/auth';
import { adminAuthMiddleware } from '../middleware/adminAuth';
import { getDb } from '../db/client';
import * as schema from '../db/schema';
import { buildAdminAuditEntry } from '../utils/audit';
import { buildSitePayload } from '../utils/sitePayload';
import {
  contactSettingsSchema,
  createSectionSchema,
  createUpdateSchema,
  createVideoSchema,
  customSectionContentSchema,
  pricingDisplaySettingsSchema,
  reorderIdsSchema,
  seoSettingsSchema,
  updateSectionSchema,
  updateUpdateSchema,
  updateVideoSchema,
} from '../utils/siteValidation';

export const adminSiteRouter = new Hono<{ Bindings: Env; Variables: any }>();

adminSiteRouter.use('*', adminAuthMiddleware);

// GET /api/admin/site — Full CMS state for Super Admin editor
adminSiteRouter.get('/', async (c) => {
  const db = getDb(c.env.DB);
  const [sections, videos, updates, settingsRows] = await Promise.all([
    db.select().from(schema.siteSections).where(isNull(schema.siteSections.deletedAt)).orderBy(asc(schema.siteSections.sortOrder)),
    db.select().from(schema.siteVideos).where(isNull(schema.siteVideos.deletedAt)).orderBy(asc(schema.siteVideos.sortOrder)),
    db.select().from(schema.siteUpdates).orderBy(desc(schema.siteUpdates.pinned), desc(schema.siteUpdates.date)),
    db.select().from(schema.siteSettings),
  ]);

  const settings: Record<string, unknown> = {};
  for (const row of settingsRows) {
    settings[row.key] = row.valueJson;
  }

  return c.json({ sections, videos, updates, settings });
});

// GET /api/admin/site/preview — Draft + Published preview payload
adminSiteRouter.get('/preview', async (c) => {
  const db = getDb(c.env.DB);
  const payload = await buildSitePayload(db, true);
  return c.json(payload);
});

// POST /api/admin/site/publish — Publish all draft sections, videos, and updates
adminSiteRouter.post('/publish', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const db = getDb(c.env.DB);
  const nowIso = new Date().toISOString();

  const generalVal = { lastPublishedAt: nowIso, lastPublishedBy: admin.id };
  const existingGeneral = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.key, 'general')).limit(1);

  const ops: any[] = [
    db
      .update(schema.siteSections)
      .set({ status: 'published', updatedAt: nowIso, updatedBy: admin.id })
      .where(isNull(schema.siteSections.deletedAt)),
    db
      .update(schema.siteVideos)
      .set({ status: 'published', updatedAt: nowIso, updatedBy: admin.id })
      .where(isNull(schema.siteVideos.deletedAt)),
    db
      .update(schema.siteUpdates)
      .set({ status: 'published', publishedAt: nowIso, updatedAt: nowIso, updatedBy: admin.id })
      .where(eq(schema.siteUpdates.status, 'draft')),
    existingGeneral[0]
      ? db
          .update(schema.siteSettings)
          .set({ valueJson: generalVal, updatedAt: nowIso, updatedBy: admin.id })
          .where(eq(schema.siteSettings.key, 'general'))
      : db.insert(schema.siteSettings).values({
          key: 'general',
          valueJson: generalVal,
          updatedAt: nowIso,
          updatedBy: admin.id,
        }),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_PUBLISH',
        new: { lastPublishedAt: nowIso },
        at: nowIso,
      })
    ),
  ];

  await db.batch(ops as any);
  return c.json({ message: 'Site published successfully', lastPublishedAt: nowIso });
});

// ==========================================
// SECTIONS
// ==========================================
adminSiteRouter.post('/sections', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const body = await c.req.json().catch(() => ({}));
  const parse = createSectionSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  if (parse.data.type === 'custom') {
    const enCheck = customSectionContentSchema.safeParse(parse.data.contentEnJson);
    const bnCheck = customSectionContentSchema.safeParse(parse.data.contentBnJson);
    if (!enCheck.success || !bnCheck.success) {
      return c.json(
        {
          error: 'BadRequest',
          message: 'Custom section requires title and paragraphs in both English and Bangla',
          issues: [...(enCheck.success ? [] : enCheck.error.issues), ...(bnCheck.success ? [] : bnCheck.error.issues)],
        },
        400
      );
    }
  }

  const db = getDb(c.env.DB);
  const existing = await db.select().from(schema.siteSections).where(eq(schema.siteSections.key, parse.data.key)).limit(1);
  if (existing[0] && !existing[0].deletedAt) {
    return c.json({ error: 'Conflict', message: `Section key "${parse.data.key}" already exists` }, 409);
  }

  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  const row = {
    id,
    key: parse.data.key,
    type: parse.data.type,
    sortOrder: parse.data.sortOrder ?? 100,
    visible: parse.data.visible ?? true,
    contentEnJson: parse.data.contentEnJson,
    contentBnJson: parse.data.contentBnJson,
    status: parse.data.status ?? ('draft' as const),
    deletedAt: null,
    updatedAt: nowIso,
    updatedBy: admin.id,
  };

  await db.batch([
    db.insert(schema.siteSections).values(row),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_SECTION_CREATE',
        new: { id, key: row.key, type: row.type },
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ section: row }, 201);
});

adminSiteRouter.patch('/sections/:id', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const parse = updateSectionSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteSections).where(eq(schema.siteSections.id, id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.deletedAt) {
    return c.json({ error: 'NotFound', message: 'Section not found' }, 404);
  }

  const effectiveType = parse.data.type ?? existing.type;
  if (effectiveType === 'custom') {
    const enCheck = customSectionContentSchema.safeParse(parse.data.contentEnJson ?? existing.contentEnJson);
    const bnCheck = customSectionContentSchema.safeParse(parse.data.contentBnJson ?? existing.contentBnJson);
    if (!enCheck.success || !bnCheck.success) {
      return c.json({ error: 'BadRequest', message: 'Invalid custom section content' }, 400);
    }
  }

  const nowIso = new Date().toISOString();
  const updates = {
    ...parse.data,
    updatedAt: nowIso,
    updatedBy: admin.id,
  };

  await db.batch([
    db.update(schema.siteSections).set(updates).where(eq(schema.siteSections.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_SECTION_UPDATE',
        old: { id, key: existing.key, status: existing.status, visible: existing.visible },
        new: updates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ section: { ...existing, ...updates } });
});

adminSiteRouter.post('/sections/reorder', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const body = await c.req.json().catch(() => ({}));
  const parse = reorderIdsSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const nowIso = new Date().toISOString();
  const ops: any[] = parse.data.orderedIds.map((id, idx) =>
    db
      .update(schema.siteSections)
      .set({ sortOrder: idx, updatedAt: nowIso, updatedBy: admin.id })
      .where(eq(schema.siteSections.id, id))
  );
  ops.push(
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_SECTIONS_REORDER',
        new: { orderedIds: parse.data.orderedIds },
        at: nowIso,
      })
    )
  );

  await db.batch(ops as any);
  return c.json({ message: 'Sections reordered', orderedIds: parse.data.orderedIds });
});

async function setSectionFlags(
  c: any,
  flags: { visible?: boolean; status?: 'draft' | 'published'; deletedAt?: string | null },
  auditAction: string
) {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteSections).where(eq(schema.siteSections.id, id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.deletedAt) {
    return c.json({ error: 'NotFound', message: 'Section not found' }, 404);
  }
  const nowIso = new Date().toISOString();
  const updates = { ...flags, updatedAt: nowIso, updatedBy: admin.id };

  await db.batch([
    db.update(schema.siteSections).set(updates).where(eq(schema.siteSections.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: auditAction,
        old: { id, key: existing.key, visible: existing.visible, status: existing.status },
        new: updates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ section: { ...existing, ...updates } });
}

adminSiteRouter.post('/sections/:id/hide', (c) => setSectionFlags(c, { visible: false }, 'SITE_SECTION_HIDE'));
adminSiteRouter.post('/sections/:id/show', (c) => setSectionFlags(c, { visible: true }, 'SITE_SECTION_SHOW'));
adminSiteRouter.post('/sections/:id/publish', (c) => setSectionFlags(c, { status: 'published' }, 'SITE_SECTION_PUBLISH'));
adminSiteRouter.post('/sections/:id/unpublish', (c) => setSectionFlags(c, { status: 'draft' }, 'SITE_SECTION_UNPUBLISH'));
adminSiteRouter.delete('/sections/:id', (c) =>
  setSectionFlags(c, { visible: false, deletedAt: new Date().toISOString() }, 'SITE_SECTION_DELETE')
);

// ==========================================
// VIDEOS
// ==========================================
adminSiteRouter.post('/videos', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const body = await c.req.json().catch(() => ({}));
  const parse = createVideoSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  const row = {
    id,
    kind: parse.data.kind,
    titleEn: parse.data.titleEn,
    titleBn: parse.data.titleBn,
    descriptionEn: parse.data.descriptionEn,
    descriptionBn: parse.data.descriptionBn,
    youtubeId: parse.data.youtubeId,
    sortOrder: parse.data.sortOrder ?? 100,
    visible: parse.data.visible ?? true,
    status: parse.data.status ?? ('draft' as const),
    deletedAt: null,
    updatedAt: nowIso,
    updatedBy: admin.id,
  };

  await db.batch([
    db.insert(schema.siteVideos).values(row),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_VIDEO_CREATE',
        new: { id, kind: row.kind, youtubeId: row.youtubeId },
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ video: row }, 201);
});

adminSiteRouter.patch('/videos/:id', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const parse = updateVideoSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteVideos).where(eq(schema.siteVideos.id, id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.deletedAt) {
    return c.json({ error: 'NotFound', message: 'Video not found' }, 404);
  }

  const nowIso = new Date().toISOString();
  const updates = { ...parse.data, updatedAt: nowIso, updatedBy: admin.id };

  await db.batch([
    db.update(schema.siteVideos).set(updates).where(eq(schema.siteVideos.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_VIDEO_UPDATE',
        old: { id, youtubeId: existing.youtubeId, status: existing.status },
        new: updates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ video: { ...existing, ...updates } });
});

adminSiteRouter.post('/videos/reorder', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const body = await c.req.json().catch(() => ({}));
  const parse = reorderIdsSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const nowIso = new Date().toISOString();
  const ops: any[] = parse.data.orderedIds.map((id, idx) =>
    db
      .update(schema.siteVideos)
      .set({ sortOrder: idx, updatedAt: nowIso, updatedBy: admin.id })
      .where(eq(schema.siteVideos.id, id))
  );
  ops.push(
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_VIDEOS_REORDER',
        new: { orderedIds: parse.data.orderedIds },
        at: nowIso,
      })
    )
  );

  await db.batch(ops as any);
  return c.json({ message: 'Videos reordered', orderedIds: parse.data.orderedIds });
});

async function setVideoFlags(
  c: any,
  flags: { visible?: boolean; status?: 'draft' | 'published'; deletedAt?: string | null },
  auditAction: string
) {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteVideos).where(eq(schema.siteVideos.id, id)).limit(1);
  const existing = rows[0];
  if (!existing || existing.deletedAt) {
    return c.json({ error: 'NotFound', message: 'Video not found' }, 404);
  }
  const nowIso = new Date().toISOString();
  const updates = { ...flags, updatedAt: nowIso, updatedBy: admin.id };

  await db.batch([
    db.update(schema.siteVideos).set(updates).where(eq(schema.siteVideos.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: auditAction,
        old: { id, visible: existing.visible, status: existing.status },
        new: updates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ video: { ...existing, ...updates } });
}

adminSiteRouter.post('/videos/:id/hide', (c) => setVideoFlags(c, { visible: false }, 'SITE_VIDEO_HIDE'));
adminSiteRouter.post('/videos/:id/show', (c) => setVideoFlags(c, { visible: true }, 'SITE_VIDEO_SHOW'));
adminSiteRouter.post('/videos/:id/publish', (c) => setVideoFlags(c, { status: 'published' }, 'SITE_VIDEO_PUBLISH'));
adminSiteRouter.post('/videos/:id/unpublish', (c) => setVideoFlags(c, { status: 'draft' }, 'SITE_VIDEO_UNPUBLISH'));
adminSiteRouter.delete('/videos/:id', (c) =>
  setVideoFlags(c, { visible: false, deletedAt: new Date().toISOString() }, 'SITE_VIDEO_DELETE')
);

// ==========================================
// UPDATES (Soft-delete / Archive only, never destroy)
// ==========================================
adminSiteRouter.post('/updates', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const body = await c.req.json().catch(() => ({}));
  const parse = createUpdateSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  const status = parse.data.status ?? ('draft' as const);
  const row = {
    id,
    date: parse.data.date,
    tag: parse.data.tag,
    titleEn: parse.data.titleEn,
    titleBn: parse.data.titleBn,
    bodyEn: parse.data.bodyEn,
    bodyBn: parse.data.bodyBn,
    pinned: parse.data.pinned ?? false,
    status,
    publishedAt: status === 'published' ? nowIso : null,
    deletedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    updatedBy: admin.id,
  };

  await db.batch([
    db.insert(schema.siteUpdates).values(row),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_UPDATE_CREATE',
        new: { id, tag: row.tag, titleEn: row.titleEn, status: row.status },
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ update: row }, 201);
});

adminSiteRouter.patch('/updates/:id', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const parse = updateUpdateSchema.safeParse(body);
  if (!parse.success) {
    return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
  }

  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteUpdates).where(eq(schema.siteUpdates.id, id)).limit(1);
  const existing = rows[0];
  if (!existing) {
    return c.json({ error: 'NotFound', message: 'Update not found' }, 404);
  }

  const nowIso = new Date().toISOString();
  const updates = {
    ...parse.data,
    ...(parse.data.status === 'published' && !existing.publishedAt ? { publishedAt: nowIso } : {}),
    updatedAt: nowIso,
    updatedBy: admin.id,
  };

  await db.batch([
    db.update(schema.siteUpdates).set(updates).where(eq(schema.siteUpdates.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_UPDATE_EDIT',
        old: { id, titleEn: existing.titleEn, status: existing.status, pinned: existing.pinned },
        new: updates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ update: { ...existing, ...updates } });
});

async function setUpdateStatus(
  c: any,
  updates: { status: 'draft' | 'published' | 'archived'; publishedAt?: string | null; deletedAt?: string | null },
  auditAction: string
) {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteUpdates).where(eq(schema.siteUpdates.id, id)).limit(1);
  const existing = rows[0];
  if (!existing) {
    return c.json({ error: 'NotFound', message: 'Update not found' }, 404);
  }
  const nowIso = new Date().toISOString();
  const finalUpdates = { ...updates, updatedAt: nowIso, updatedBy: admin.id };

  await db.batch([
    db.update(schema.siteUpdates).set(finalUpdates).where(eq(schema.siteUpdates.id, id)),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: auditAction,
        old: { id, status: existing.status },
        new: finalUpdates,
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ update: { ...existing, ...finalUpdates } });
}

adminSiteRouter.post('/updates/:id/publish', (c) =>
  setUpdateStatus(c, { status: 'published', publishedAt: new Date().toISOString(), deletedAt: null }, 'SITE_UPDATE_PUBLISH')
);
adminSiteRouter.post('/updates/:id/unpublish', (c) =>
  setUpdateStatus(c, { status: 'draft' }, 'SITE_UPDATE_UNPUBLISH')
);
adminSiteRouter.post('/updates/:id/archive', (c) =>
  setUpdateStatus(c, { status: 'archived', deletedAt: new Date().toISOString() }, 'SITE_UPDATE_ARCHIVE')
);
adminSiteRouter.delete('/updates/:id', (c) =>
  setUpdateStatus(c, { status: 'archived', deletedAt: new Date().toISOString() }, 'SITE_UPDATE_ARCHIVE')
);

// ==========================================
// SETTINGS (contact, seo, pricing_display)
// ==========================================
adminSiteRouter.get('/settings', async (c) => {
  const db = getDb(c.env.DB);
  const rows = await db.select().from(schema.siteSettings);
  const settings: Record<string, unknown> = {};
  for (const row of rows) {
    settings[row.key] = row.valueJson;
  }
  return c.json({ settings });
});

adminSiteRouter.put('/settings/:key', async (c) => {
  const admin = c.get('admin') as schema.PlatformAdmin;
  const key = c.req.param('key');
  const body = await c.req.json().catch(() => ({}));

  let validated: Record<string, unknown>;
  if (key === 'contact') {
    const parse = contactSettingsSchema.safeParse(body);
    if (!parse.success) return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
    validated = parse.data;
  } else if (key === 'seo') {
    const parse = seoSettingsSchema.safeParse(body);
    if (!parse.success) return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
    validated = parse.data;
  } else if (key === 'pricing_display') {
    const parse = pricingDisplaySettingsSchema.safeParse(body);
    if (!parse.success) return c.json({ error: 'BadRequest', issues: parse.error.issues }, 400);
    validated = parse.data;
  } else {
    return c.json({ error: 'BadRequest', message: `Unsupported settings key "${key}"` }, 400);
  }

  const db = getDb(c.env.DB);
  const existingRows = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.key, key)).limit(1);
  const existing = existingRows[0];
  const nowIso = new Date().toISOString();

  await db.batch([
    existing
      ? db
          .update(schema.siteSettings)
          .set({ valueJson: validated, updatedAt: nowIso, updatedBy: admin.id })
          .where(eq(schema.siteSettings.key, key))
      : db.insert(schema.siteSettings).values({
          key,
          valueJson: validated,
          updatedAt: nowIso,
          updatedBy: admin.id,
        }),
    db.insert(schema.adminAudit).values(
      buildAdminAuditEntry({
        adminId: admin.id,
        action: 'SITE_SETTINGS_UPDATE',
        old: existing ? { key, valueJson: existing.valueJson } : null,
        new: { key, valueJson: validated },
        at: nowIso,
      })
    ),
  ] as any);

  return c.json({ key, value: validated });
});

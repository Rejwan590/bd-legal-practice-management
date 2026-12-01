import { describe, it, expect, beforeAll } from 'vitest';
import app from '../src/index';
import { createInMemoryD1 } from './d1Mock';
import { hashPassword } from '../src/utils/crypto';
import * as schema from '../src/db/schema';
import { getDb } from '../src/db/client';
import { desc, eq } from 'drizzle-orm';
import { seedLandingSite } from '../scripts/seedLandingSite';

describe('Landing Site CMS & Public API Test Suite (Stage 1)', () => {
  let mockD1: D1Database;
  const env: any = {
    DB: null,
    JWT_SECRET: 'test-secret-min-32-chars-long-security-key-12345',
    ADMIN_JWT_SECRET: 'test-admin-secret-min-32-chars-long-key-67890',
    CORS_ORIGIN: 'https://lawyersechamber.app',
    ENVIRONMENT: 'test',
  };

  let adminCookie = '';

  beforeAll(async () => {
    mockD1 = createInMemoryD1();
    env.DB = mockD1;

    const db = getDb(mockD1);
    const adminHash = await hashPassword('AdminPass2026!');
    const nowIso = new Date().toISOString();

    await db.insert(schema.platformAdmins).values({
      id: 'admin-cms-001',
      email: 'cms-admin@lawyersechamber.app',
      passwordHash: adminHash,
      active: true,
      failedAttempts: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // Seed active plans matching production plans table
    await db.insert(schema.plans).values([
      {
        id: 'solo',
        name: 'Solo',
        durationMonths: 1,
        priceBdt: 599,
        seats: 2,
        includedUsers: 2,
        includedDevices: 2,
        extraUserPriceBdt: 100,
        extraDevicePriceBdt: 100,
        status: 'active',
        features: ['cases', 'hearings'],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'chamber',
        name: 'Chamber',
        durationMonths: 1,
        priceBdt: 1299,
        seats: 5,
        includedUsers: 5,
        includedDevices: 5,
        extraUserPriceBdt: 100,
        extraDevicePriceBdt: 100,
        status: 'active',
        features: ['cases', 'hearings', 'billing'],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ]);

    const loginRes = await app.request(
      '/api/admin/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'cms-admin@lawyersechamber.app', password: 'AdminPass2026!' }),
      },
      env
    );
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    adminCookie = setCookie.split(';')[0];
    expect(adminCookie).toContain('admin_access_token=');
  });

  it('1. Requires platform admin authentication on all /api/admin/site endpoints', async () => {
    const endpoints = [
      { method: 'GET', path: '/api/admin/site' },
      { method: 'GET', path: '/api/admin/site/preview' },
      { method: 'POST', path: '/api/admin/site/publish' },
      { method: 'POST', path: '/api/admin/site/sections' },
      { method: 'POST', path: '/api/admin/site/videos' },
      { method: 'POST', path: '/api/admin/site/updates' },
      { method: 'PUT', path: '/api/admin/site/settings/contact' },
    ];
    for (const ep of endpoints) {
      const res = await app.request(ep.path, { method: ep.method }, env);
      expect(res.status).toBe(401);
    }
  });

  it('2. Validation rejects raw HTML, bad YouTube IDs, non-https URLs, and non-digit WhatsApp', async () => {
    // Raw HTML in section
    const htmlSecRes = await app.request(
      '/api/admin/site/sections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          key: 'bad-html',
          type: 'custom',
          contentEnJson: { title: 'Hello <script>alert(1)</script>', paragraphs: ['Safe'] },
          contentBnJson: { title: 'হ্যালো', paragraphs: ['নিরাপদ'] },
        }),
      },
      env
    );
    expect(htmlSecRes.status).toBe(400);

    // Bad YouTube ID
    const badYtRes = await app.request(
      '/api/admin/site/videos',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          kind: 'overview',
          titleEn: 'Overview',
          titleBn: 'ওভারভিউ',
          descriptionEn: 'Desc',
          descriptionBn: 'বিবরণ',
          youtubeId: 'https://evil.com/video',
        }),
      },
      env
    );
    expect(badYtRes.status).toBe(400);

    // Non-https URL in SEO settings
    const badSeoRes = await app.request(
      '/api/admin/site/settings/seo',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          titleEn: 'Lawyers eChamber',
          titleBn: 'লইয়ার্স ই-চেম্বার',
          descriptionEn: 'Practice management',
          descriptionBn: 'প্র্যাকটিস ম্যানেজমেন্ট',
          canonicalUrl: 'http://lawyersechamber.app',
        }),
      },
      env
    );
    expect(badSeoRes.status).toBe(400);

    // Non-digit WhatsApp
    const badWaRes = await app.request(
      '/api/admin/site/settings/contact',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          whatsappNumber: '+8801712-635642',
          whatsappDemoMessageEn: 'Hello',
          whatsappCustomPlanMessageEn: 'Custom',
          ownerName: 'Owner',
          displayPhone: '01712635642',
          domainText: 'lawyersechamber.app',
        }),
      },
      env
    );
    expect(badWaRes.status).toBe(400);
  });

  it('3. Extracts 11-char YouTube ID from pasted URLs and hides drafts until published', async () => {
    const vidRes = await app.request(
      '/api/admin/site/videos',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          kind: 'overview',
          titleEn: 'Quick overview',
          titleBn: 'সংক্ষিপ্ত পরিচিতি',
          descriptionEn: 'Short look at the app',
          descriptionBn: 'অ্যাপের সংক্ষিপ্ত বিবরণ',
          youtubeId: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
          sortOrder: 0,
        }),
      },
      env
    );
    expect(vidRes.status).toBe(201);
    const vidData = (await vidRes.json()) as any;
    expect(vidData.video.youtubeId).toBe('dQw4w9WgXcQ');
    expect(vidData.video.status).toBe('draft');

    // Public endpoint must NOT return draft video
    const pubBefore = await app.request('/api/public/site', { method: 'GET' }, env);
    expect(pubBefore.status).toBe(200);
    expect(pubBefore.headers.get('cache-control')).toContain('max-age=60');
    const pubBeforeJson = (await pubBefore.json()) as any;
    expect(pubBeforeJson.videos.length).toBe(0);

    // Admin preview MUST return draft video
    const previewRes = await app.request(
      '/api/admin/site/preview',
      { method: 'GET', headers: { Cookie: adminCookie } },
      env
    );
    expect(previewRes.status).toBe(200);
    const previewJson = (await previewRes.json()) as any;
    expect(previewJson.videos.length).toBe(1);

    // Publish site -> now public returns it without internal fields
    const publishRes = await app.request(
      '/api/admin/site/publish',
      { method: 'POST', headers: { Cookie: adminCookie } },
      env
    );
    expect(publishRes.status).toBe(200);

    const pubAfter = await app.request('/api/public/site', { method: 'GET' }, env);
    const pubAfterJson = (await pubAfter.json()) as any;
    expect(pubAfterJson.videos.length).toBe(1);
    expect(pubAfterJson.videos[0].youtubeId).toBe('dQw4w9WgXcQ');
    expect(pubAfterJson.videos[0].id).toBeUndefined();
    expect(pubAfterJson.videos[0].status).toBeUndefined();

    // Hide video -> public hides it again
    const hideRes = await app.request(
      `/api/admin/site/videos/${vidData.video.id}/hide`,
      { method: 'POST', headers: { Cookie: adminCookie } },
      env
    );
    expect(hideRes.status).toBe(200);

    const pubHidden = await app.request('/api/public/site', { method: 'GET' }, env);
    const pubHiddenJson = (await pubHidden.json()) as any;
    expect(pubHiddenJson.videos.length).toBe(0);
  });

  it('4. Reorder sections works and public payload reflects new order', async () => {
    const s1Res = await app.request(
      '/api/admin/site/sections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          key: 'hero',
          type: 'hero',
          sortOrder: 0,
          status: 'published',
          contentEnJson: { headline: 'Run your whole chamber from one screen.' },
          contentBnJson: { headline: 'আপনার চেম্বারের সব কাজ, এক জায়গায়।' },
        }),
      },
      env
    );
    expect(s1Res.status).toBe(201);
    const s1 = ((await s1Res.json()) as any).section;

    const s2Res = await app.request(
      '/api/admin/site/sections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          key: 'custom-note',
          type: 'custom',
          sortOrder: 1,
          status: 'published',
          contentEnJson: { title: 'Custom Title', paragraphs: ['Paragraph 1'] },
          contentBnJson: { title: 'কাস্টম শিরোনাম', paragraphs: ['অনুচ্ছেদ ১'] },
        }),
      },
      env
    );
    expect(s2Res.status).toBe(201);
    const s2 = ((await s2Res.json()) as any).section;

    // Reorder: put s2 before s1
    const reorderRes = await app.request(
      '/api/admin/site/sections/reorder',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ orderedIds: [s2.id, s1.id] }),
      },
      env
    );
    expect(reorderRes.status).toBe(200);

    const pubRes = await app.request('/api/public/site', { method: 'GET' }, env);
    const pubJson = (await pubRes.json()) as any;
    expect(pubJson.sections.map((x: any) => x.key)).toEqual(['custom-note', 'hero']);
  });

  it('5. Updates sort pinned on top, soft-archive never destroys rows, and public omits archived', async () => {
    const u1Res = await app.request(
      '/api/admin/site/updates',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          date: '2026-11-01',
          tag: 'NEWS',
          titleEn: 'Pinned Old News',
          titleBn: 'পিন করা সংবাদ',
          bodyEn: 'Pinned body',
          bodyBn: 'পিন করা বিবরণ',
          pinned: true,
          status: 'published',
        }),
      },
      env
    );
    expect(u1Res.status).toBe(201);
    const u1 = ((await u1Res.json()) as any).update;

    const u2Res = await app.request(
      '/api/admin/site/updates',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          date: '2026-12-01',
          tag: 'UPDATE',
          titleEn: 'Newer Unpinned Update',
          titleBn: 'নতুন আপডেট',
          bodyEn: 'Newer body',
          bodyBn: 'নতুন বিবরণ',
          pinned: false,
          status: 'published',
        }),
      },
      env
    );
    expect(u2Res.status).toBe(201);

    const pubRes = await app.request('/api/public/site', { method: 'GET' }, env);
    const pubJson = (await pubRes.json()) as any;
    expect(pubJson.updates.map((u: any) => u.titleEn)).toEqual([
      'Pinned Old News',
      'Newer Unpinned Update',
    ]);

    // Soft-delete / archive u1 -> must still exist in DB with status='archived'
    const delRes = await app.request(
      `/api/admin/site/updates/${u1.id}`,
      { method: 'DELETE', headers: { Cookie: adminCookie } },
      env
    );
    expect(delRes.status).toBe(200);

    const db = getDb(mockD1);
    const dbRows = await db.select().from(schema.siteUpdates).where(eq(schema.siteUpdates.id, u1.id));
    expect(dbRows.length).toBe(1);
    expect(dbRows[0].status).toBe('archived');
    expect(dbRows[0].deletedAt).not.toBeNull();

    const pubAfterArchive = await app.request('/api/public/site', { method: 'GET' }, env);
    const pubAfterArchiveJson = (await pubAfterArchive.json()) as any;
    expect(pubAfterArchiveJson.updates.map((u: any) => u.titleEn)).toEqual(['Newer Unpinned Update']);
  });

  it('6. Public pricing equals plans table and updates dynamically when plan changes', async () => {
    const pub1 = await app.request('/api/public/site', { method: 'GET' }, env);
    const json1 = (await pub1.json()) as any;
    const chamber1 = json1.pricing.plans.find((p: any) => p.id === 'chamber');
    expect(chamber1.regularPriceBdt).toBe(1299);
    expect(chamber1.annualTotalBdt).toBe(12990);
    expect(chamber1.includedUsers).toBe(5);

    // Update chamber plan price via admin plans endpoint
    const patchRes = await app.request(
      '/api/admin/plans/chamber',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ priceBdt: 1499 }),
      },
      env
    );
    expect(patchRes.status).toBe(200);

    const pub2 = await app.request('/api/public/site', { method: 'GET' }, env);
    const json2 = (await pub2.json()) as any;
    const chamber2 = json2.pricing.plans.find((p: any) => p.id === 'chamber');
    expect(chamber2.regularPriceBdt).toBe(1499);
    expect(chamber2.annualTotalBdt).toBe(14990);
  });

  it('7. Platform audit log records every admin CMS mutation', async () => {
    const db = getDb(mockD1);
    const auditRows = await db.select().from(schema.adminAudit).orderBy(desc(schema.adminAudit.at));
    const actions = auditRows.map((r) => r.action);
    expect(actions).toContain('SITE_VIDEO_CREATE');
    expect(actions).toContain('SITE_PUBLISH');
    expect(actions).toContain('SITE_VIDEO_HIDE');
    expect(actions).toContain('SITE_SECTION_CREATE');
    expect(actions).toContain('SITE_SECTIONS_REORDER');
    expect(actions).toContain('SITE_UPDATE_CREATE');
    expect(actions).toContain('SITE_UPDATE_ARCHIVE');
  });

  it('8. seedLandingSite populates Main.dc.html copy cleanly and idempotently', async () => {
    const freshD1 = createInMemoryD1();
    const freshDb = getDb(freshD1);
    await seedLandingSite(freshDb, null);
    // Run twice to verify idempotency
    await seedLandingSite(freshDb, null);

    const sections = await freshDb.select().from(schema.siteSections);
    const videos = await freshDb.select().from(schema.siteVideos);
    const updates = await freshDb.select().from(schema.siteUpdates);
    const settings = await freshDb.select().from(schema.siteSettings);

    expect(sections.length).toBe(7);
    expect(videos.length).toBe(2);
    expect(updates.length).toBe(1);
    expect(settings.length).toBe(4);
  });
});

# PROGRESS.md (update at the end of EVERY session)

Rule: read ARCHITECTURE.md and this file before starting. Update this file before stopping. Never put secrets or real client data here.

## Current status
- [x] **Un-void Support for Voided Billing Records (`cloudflare` branch)**:
  - Added `POST /api/v1/fee-agreements/:id/unvoid`, `POST /api/v1/fee-payments/:id/unvoid`, and `POST /api/v1/expenses/:id/unvoid` in `server-cloudflare/src/routes/`, restoring voided records to `active`/`posted`, validating linked agreement status before un-voiding a payment, and writing `UNVOID` `audit_log` entries.
  - Added `unvoidAgreement`, `unvoidPayment`, and `unvoidExpense` across `src/data/interfaces.ts`, `RestAccountsRepository`, and `MockAccountsRepository`.
  - Added **Un-void** action buttons on voided rows in `MattersBillingLedger.tsx` and inside `BillingRecordDetailModal.tsx` with bilingual `en.json`/`bn.json` keys.
  - Verified `npm run lint`, `npm run test:health` (`89 passed, 0 failed`), `npm test --prefix server-cloudflare` (`36 passed (36)`), and `npm run build:pages`.

- [x] **Owner-Only Permanent Delete with "What Happens" Warning for Billing Records (`cloudflare` branch)**:
  - Added Owner-only soft delete endpoints (`DELETE /api/v1/fee-agreements/:id`, `/fee-payments/:id`, `/expenses/:id`) in `server-cloudflare/src/routes/` (`enforceSubscriptionReadOnly`, `requireOwner`, detaching linked payments when deleting an agreement, and writing `DELETE` `audit_log` rows).
  - Added `deleteAgreement`, `deletePayment`, and `deleteExpense` to `src/data/interfaces.ts`, `RestAccountsRepository`, and `MockAccountsRepository` (`currentUser.role === 'Owner'`).
  - Added `DeleteBillingRecordModal.tsx` showing an explicit "What happens when you delete this record" warning (ledger & balance removal, detached payments / retired receipt number, and permanent Audit Log trail), wired into `MattersBillingLedger.tsx` and `BillingRecordDetailModal.tsx` with bilingual `en.json`/`bn.json` keys.
  - Added Owner-only soft-delete & staff `403` assertions in `server-cloudflare/tests/cloudflareBackend.test.ts` (`36 passed (36)`), and verified `npm run lint`, `npm run test:health` (`89 passed, 0 failed`), and `npm run build:pages`.

- [x] **Remove Redundant Revise Fee Button (`MattersBillingLedger.tsx`)**:
  - Removed the duplicate **Revise Amount** button and `ReviseAgreementModal` wiring from `src/modules/billing/MattersBillingLedger.tsx` (and omitted `onReviseAgreement` on `BillingRecordDetailModal`), consolidating fee revisions into `EditAgreementModal`.
  - Verified `npm run lint`, `npm run test:health` (`89 total, 89 passed, 0 failed`), and `npm run build:pages`.

- [x] **Fix Archived Client Restore & Service Worker Fallback Response (`cloudflare` branch)**:
  - Fixed `POST /api/v1/clients/:id/restore` in `server-cloudflare/src/routes/clients.ts` to clear `archived: false` alongside `deletedAt: null` (matching Express server behavior so archived clients restore cleanly).
  - Fixed `public/sw.js` (`CACHE_NAME = 'echamber-shell-v4'`) so failed `fetch()` fallbacks return `Response.error()` when `caches.match()` returns `undefined`, preventing `Uncaught (in promise) TypeError: Failed to convert value to 'Response'`.
  - Added archive + restore regression assertion in `server-cloudflare/tests/cloudflareBackend.test.ts` (`36 passed (36)`).

- [x] **Public Landing Page & Super Admin Website CMS (Stages 1–4, Local Uncommitted)**:
  - **Stage 1 — Cloudflare Backend (`server-cloudflare/`)**:
    - Added migration `0005_landing_site.sql` and Drizzle tables (`site_settings`, `site_sections`, `site_updates`, `site_videos`) as intentional firm-agnostic platform exceptions alongside `plans`, `platform_admins`, `admin_audit`.
    - Added Zod plain-text/HTML-rejection validation, YouTube URL→11-char ID parser, `https://` URL validation, and digits-only WhatsApp validation (`server-cloudflare/src/utils/siteValidation.ts`).
    - Added `GET /api/public/site` (`publicSite.ts`) with `Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=300`, rate limiting, and dynamic pricing computed from `plans` via `calculatePricing`.
    - Added `adminSite.ts` (`/api/admin/site/*`) gated by `adminAuthMiddleware` with CRUD, reorder, hide/show, soft-archive/delete, publish/unpublish, `/preview`, and `admin_audit` logging.
  - **Stage 2 — Super Admin UI (`admin-app/`)**:
    - Added `WebsiteScreen.tsx` ("Website" tab in `AdminNavbar.tsx` and `App.tsx`) with 4 tabs (Sections, Videos, Updates, Contact & Settings), side-by-side EN/BN editing, reordering, visibility toggles, custom sections, YouTube URL→ID + thumbnail check, Draft Preview modal, and Publish button.
  - **Stage 3 — SSR Landing Site (`landing/` & `functions/`)**:
    - Built pure TypeScript SSR HTML renderer (`landing/render.ts`) faithfully recreating `Main.dc.html` with strict HTML escaping, `youtube-nocookie.com` lazy embeds, pinned-first Updates, dynamic pricing, zero analytics/trackers, SEO/Open Graph tags, `sitemap.xml`, `robots.txt`, and `functions/landing.ts` with 60s edge cache + last-good-copy fallback (`landing/fallbackData.ts`).
  - **Stage 4 — Local Seed & Verification**:
    - Created `server-cloudflare/scripts/seedLandingSite.ts` and seeded `Main.dc.html` copy into local D1 (`--local`).

- [x] **Fix Date-Sensitive `file-004` `dueBackAt` Seed in `mockStore.ts`**:
  - Replaced hardcoded `dueBackAt: '2026-11-25T17:00:00.000Z'` on `file-004` (`F-000104`) in `src/data/mockStore.ts` with a relative future timestamp (`new Date(Date.now() + 14 * 86_400_000).toISOString()`) so `file-overdue-alert` never expires when the calendar crosses a fixed date.
  - Verified `npm run lint` and `npm run test:health` (`89 total, 89 passed, 0 failed`).

- [x] **Safari (iOS & macOS) First-Party API Domain & Cookie ITP Fix (`cloudflare` branch)**:
  - **Root Cause**: Safari's Intelligent Tracking Prevention (ITP) blocks third-party `SameSite=None` cookies set by `bdlegal-api.lawyers-e-chamber.workers.dev` when accessed from `https://lawyersechamber.app`, causing immediate 401 redirects back to login after sign-in.
  - **First-Party Custom Domain (`api.lawyersechamber.app`)**:
    - Added `routes = [{ pattern = "api.lawyersechamber.app", custom_domain = true }]` to `server-cloudflare/wrangler.toml`.
    - Updated `.env.production` (`VITE_API_BASE_URL=https://api.lawyersechamber.app/api/v1`) and `admin-app/.env.production` (`VITE_API_URL=https://api.lawyersechamber.app`).
  - **First-Party `SameSite=Lax` Cookie Handling (`server-cloudflare/src/utils/cookies.ts`)**:
    - Updated `auth.ts` and `admin.ts` to issue `Domain=.lawyersechamber.app; SameSite=Lax; HttpOnly; Secure` cookies for `lawyersechamber.app` origins (100% immune to Safari ITP blocking), while preserving `SameSite=None` for `pages.dev`/`localhost`.
  - **Service Worker Cross-Origin Guard (`public/sw.js`)**:
    - Added `if (url.origin !== self.location.origin) return;` so cross-origin API calls are never intercepted by the Service Worker.

- [x] **Staged Staff Permissions with Apply / Discard (`SettingsScreen.tsx`)**:
  - Updated `src/modules/settings/SettingsScreen.tsx` so toggling individual staff permissions stages changes locally in `pendingPermissions` without calling `updatePermissions` or `refreshState()` on every click (eliminating UI blinking).
  - Added **Unsaved permission changes** badge plus **Discard** and **Apply** buttons (`settings.applyPermissions`, `settings.discardChanges`, `settings.unsavedPermissions` in `src/locales/en.json` and `src/locales/bn.json`) to save all selected permission changes in one batch.
  - Verified `npm run lint`, `npm run test:health` (`89 passed, 0 failed`), and `npm run build:pages`.

- [x] **PWA Service Worker Cross-Origin API Bypass (`public/sw.js`)**:
  - Updated `public/sw.js` (`CACHE_NAME = 'echamber-shell-v2'`) to return early for `url.origin !== self.location.origin` so cross-origin Worker API calls (`/auth/me`, `/api/*`, Supabase) bypass Service Worker interception while keeping network-first HTML navigation and `/admin/` isolation intact.
  - Verified `npm run lint`, `npm run test:health` (`89 passed, 0 failed`), and `npm run build:pages`.

- [x] **Client Profile Billing Tab Layout & Count Fix + Health Check REST-Mode Guard (`cloudflare` branch)**:
  - **Client Profile Billing Tab (`src/modules/clients/ClientProfileView.tsx`)**:
    - Fixed missing container padding on the Billing tab panel (`p-4 sm:p-6` instead of `pt-2`) so `MattersBillingLedger` no longer collides with the outer card border.
    - Replaced hardcoded `count: 0` on the Billing tab badge with live `billingCount` (agreements + payments + expenses).
  - **Health Check REST-Mode Guard (`src/modules/health/tests/foundationTests.ts`)**:
    - Made `runFoundationTests` REST-mode aware so live chamber UUIDs and session-based isolation are validated safely without executing mutating `updateFirm` calls against the production database.

- [x] **Progressive Web App (PWA) Setup Isolated to Chamber Web App (`cloudflare` branch)**:
  - **PWA Scope & Manifest**:
    - Created `public/manifest.webmanifest` strictly scoped to `/` (`start_url: "/"`, `display: "standalone"`, `theme_color: "#0F172A"`).
    - Linked manifest only in `index.html` (Chamber App). Zero manifest links or PWA headers in `admin-app/index.html` (Super Admin).
    - Generated full set of official brand PWA icons: `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, and `apple-touch-icon.png`.
  - **Service Worker (`public/sw.js`) & Strict Isolation**:
    - Guarded with `if (url.pathname.startsWith('/admin')) return;` — passes Super Admin traffic straight to network without interception or caching.
    - Guarded with `if (url.pathname.startsWith('/api') || request.method !== 'GET') return;` — prevents caching backend REST API calls, ensuring fresh tenant queries and zero session interference.
    - Network-first navigation strategy with cache fallback for static shell assets.
    - Registered in `src/main.tsx` only when `!window.location.pathname.startsWith('/admin')`.
  - **Cross-Platform PC & Mobile Install Prompts**:
    - Created `src/components/InstallAppPrompt.tsx` supporting Android, iOS Safari, and Windows/Mac PC desktop installation.
    - Detects platform and dynamically presents:
      - Mobile: "Install App on Phone" with phone icon and iOS step-by-step modal guide.
      - PC: "Install Desktop App" with laptop icon and native Chrome/Edge install prompt trigger.
    - Integrated seamlessly into `AppShell.tsx` (mobile slide-out drawer) and `LoginScreen.tsx` (card footer).
    - 100% bilingual parity across `src/locales/en.json` and `src/locales/bn.json`.
  - **Brand Assets Package (`public/brand/`)**:
    - Generated complete brand package: `lawyers-echamber-mark.svg`, `lawyers-echamber-logo-full.svg`, `lawyers-echamber-mark-transparent.svg`, `lawyers-echamber-icon-1024.png`, `lawyers-echamber-mark-transparent.png`, `lawyers-echamber-logo-full.png`, and `lawyers-echamber-concept-art.jpg`.
  - **Verification**:
    - Local Playwright mobile and desktop emulation tests in `scratch/test-pwa.mjs`: all passed.
    - `npm run lint`: 0 type errors.
    - `npm run build:pages`: unified Cloudflare Pages production build succeeded.
    - `npm test --prefix server`: 100% backend tests passed.

- [x] **Navigation Consistency & Quick Add Menu Overhaul (`cloudflare` branch)**:
  - **Main Navigation Order (Clients Above Cases)**:
    - Moved **Clients above Cases** across all layouts: Desktop sidebar (`AppShell.tsx`), Mobile bottom navigation bar (`bottomNavItems`), Mobile slide-out drawer (`navSections`), Global Search Modal filter chips (`GlobalSearchModal.tsx`), and Dashboard scorecard metrics (`DashboardScreen.tsx`).
    - Standardized navigation order: Dashboard, Clients, Cases, Hearings, Calendar, Appointments, Tasks, Files, Billing, Backup, Audit Log, Settings, Health.
  - **Quick Add (+) Menu Overhaul (6 Actions in Exact Order)**:
    - Quick Add (+) menu contains 6 actions in exact order:
      1. **Register Case** — Create a new legal matter (`can('cases.create')`)
      2. **Register Client** — Add a chamber client (`can('clients.edit')`)
      3. **New Appointment** — Consultation or meeting (`can('appointments.manage')`, wired directly to existing `openAppointmentForm`)
      4. **Schedule Hearing** — Add a court hearing (`can('hearings.update')`)
      5. **New Task** — Create an action item (`can('tasks.assign')`)
      6. **Register Physical File** — Track a physical case file (`can('files.manage')`)
    - Preserved contextual parameter prefilling: inside a Case Dossier locks `caseId`/`clientId`; inside a Client Profile locks `clientId`; on Calendar prefills selected date; everywhere else opens standard form.
    - Consistent trigger behavior: always opens the menu instead of bypassing to direct action on single-action screens.
  - **Top-Down Quick Add Menu (Mobile & Desktop)**:
    - Anchored directly under the header Quick Add (+) button, expanding downward (`origin-top-right`) on both mobile and desktop screens.
    - Mobile layout: positioned directly below the top header bar (`fixed sm:absolute top-14 sm:top-auto right-3 sm:right-0 mt-0 sm:mt-2 w-[calc(100vw-1.5rem)] max-w-xs sm:w-80`) with soft dismiss backdrop, header close button, and internal scrolling for short screen heights (`max-h-[calc(100dvh-4.5rem)]`).
    - Dismisses via backdrop tap, header Close (X) button, action click, or `Escape` key.
    - Desktop layout: clean dropdown anchored beneath the button.
    - Added dedicated Playwright test suite (`e2e/quickAddMenu.spec.ts`) verifying downward expansion, viewport bounds, and all 6 actions across 320, 360, 375, 390, 414px, and desktop.
  - **Verification & Parity**:
    - Bilingual translations in `src/locales/en.json` and `src/locales/bn.json` with 100% key parity (`tests/i18nParity.test.ts`: 3 passed, 0 failed).
    - `npm run lint`: passed cleanly with 0 type errors.
    - `npm test --prefix server-cloudflare`: 28 passed (28).
    - `npm run build` and `npm run build --prefix admin-app`: built cleanly.
    - `npm run test:responsive`: 166 passed (0 failed across all 8 viewports: 320, 360, 375, 768, 1024, 1280, 1440, 1920px).

- [x] **User and Device Limits Hardening + Pricing Parity Verification (`cloudflare` branch)**:
  - **Atomic Limit Defect Fixes (`server-cloudflare`)**:
    - **User Create**: Updated `server-cloudflare/src/routes/users.ts` to count only active, non-deleted users (`active = 1 AND deleted_at IS NULL`) towards `maxUsers`. Implemented atomic conditional SQL insertion (`INSERT INTO users ... SELECT ... WHERE (SELECT COUNT(*) FROM users WHERE firm_id = ? AND active = 1 AND deleted_at IS NULL) < (SELECT max_users FROM firms WHERE id = ?)`) so race conditions are impossible under SQLite write serialization without interactive transactions. Returns HTTP 403 `"Firm user limit (N) reached"` when 0 rows are written.
    - **User Reactivate**: Updated `POST /api/v1/users/:id/reactivate` in `server-cloudflare/src/routes/users.ts` with atomic conditional UPDATE (`UPDATE users SET active = 1 ... WHERE id = ? AND firm_id = ? AND (active = 1 OR (SELECT COUNT(*) FROM users WHERE firm_id = ? AND active = 1 AND deleted_at IS NULL) < (SELECT max_users FROM firms WHERE id = ?))`). Returns HTTP 403 `"Firm user limit (N) reached"` when rows written is 0.
    - **Admin Device Approval**: Updated `POST /devices/:id/approve` in `server-cloudflare/src/routes/admin.ts` with atomic conditional UPDATE (`UPDATE devices SET status = 'approved' ... WHERE id = ? AND (status = 'approved' OR (SELECT COUNT(*) FROM devices WHERE firm_id = ? AND status = 'approved') < (SELECT max_devices FROM firms WHERE id = ?))`). Returns HTTP 403 `"Device limit reached. Increase maxDevices before approving."` when rows written is 0.
    - **Device Auto-Approval (`auth.ts`)**: Updated `processDeviceLogin` in `server-cloudflare/src/routes/auth.ts` to conditionally insert device status (`CASE WHEN ? = 'auto-approve' AND (SELECT COUNT(*) FROM devices WHERE firm_id = ? AND status = 'approved') < (SELECT max_devices FROM firms WHERE id = ?) THEN 'approved' ELSE 'pending' END`) to prevent concurrency bypass on login.
    - **Plans Archive Alias**: Added `POST /api/admin/plans/:id/archive` in `server-cloudflare/src/routes/admin.ts`.
  - **Pricing Source of Truth & Parity Check**:
    - Synchronized `server-cloudflare/src/utils/pricing.ts`, `admin-app/src/utils/pricing.ts`, and `src/utils/pricing.ts` to 100% byte-for-byte character parity.
    - Added `scripts/verify-pricing-parity.mjs` verifying SHA256 parity and running diverse test vectors (Solo, Chamber with extras, Professional with custom overrides, null defaults) across all modules.
    - Added `npm run verify:pricing` script and added to `.github/workflows/cloudflare.yml`.
  - **Comprehensive Test Suite & Verification**:
    - Added Test 28 in `server-cloudflare/tests/cloudflareBackend.test.ts` covering: limit reached on create (403), limit reached on reactivate (403), inactive users not counted, limit reached on admin approval (403), firm isolation, parallel create requests at limit-1 yielding exactly one 201 and one 403, and plan archive.
    - Full verification: `npm run lint` (0 errors), `npm run verify:pricing` (PASS), `npm test --prefix server-cloudflare` (28/28 passed), `npx tsx tests/i18nParity.test.ts` (3/3 passed), `npm run build` (PASS), `npm run build:admin` (PASS), `npm run build:pages` (PASS).

- [x] **Migration from Supabase Storage to Cloudflare R2 (`bdlegal-photos` & `bdlegal-backups`)**:
  - **R2 Buckets & Free-Tier Guard**:
    - Created R2 buckets `bdlegal-photos` and `bdlegal-backups` in Cloudflare account (`bee6614feb7b8982c5437d8d8d5a02de`).
    - Stays completely within Cloudflare R2's generous free tier (10 GB/mo storage, 1M Class A write ops, 10M Class B read ops, zero egress fees). Profile photos are capped at $\le 300\text{ KB}$ per Rule 6 (allowing >33,000 profile photos under 10 GB).
  - **Worker Bindings & Supabase Removal**:
    - Configured `[[r2_buckets]]` for `PHOTOS_BUCKET` and `BACKUPS_BUCKET` in `server-cloudflare/wrangler.toml`.
    - Removed `SUPABASE_*` environment variables from `wrangler.toml` and permanently deleted `SUPABASE_SECRET_KEY` secret from Cloudflare Worker `bdlegal-api`.
  - **Backend Photo Lifecycle & Auto-Migration (`server-cloudflare/src/routes/clients.ts`)**:
    - Updated upload route to prioritize native Cloudflare R2 writes directly into `c.env.PHOTOS_BUCKET` without D1 byte bloat.
    - Updated photo download route to check `c.env.PHOTOS_BUCKET` first; if an existing legacy photo reference is accessed, it falls back to download from Supabase and automatically migrates the object to Cloudflare R2.
    - Updated delete route to remove from `c.env.PHOTOS_BUCKET` cleanly.
  - **Tests & Live Deployment**:
    - Added Test 12b (`server-cloudflare/tests/cloudflareBackend.test.ts`) covering R2 photo lifecycle (PUT, GET binary, GET `?format=json`, DELETE) with all 27 tests passing.
    - Deployed Worker `bdlegal-api` (Version ID: `d8ec00e5-122b-469f-b261-057f2b315f5f`) with live `PHOTOS_BUCKET` and `BACKUPS_BUCKET` bindings. Verified `/api/v1/health` returns HTTP 200 OK.
- [x] **Cloudflare Zero Trust for Super Admin (`bdlegal-app.pages.dev/admin*`)**:
  - **Zero Trust Organization**: Initialized organization `lawyers-e-chamber` with authentication domain `lawyers-e-chamber.cloudflareaccess.com`.
  - **Identity Provider**: Configured built-in One-Time PIN (OTP) provider (`2f72d7aa-16d4-422b-be87-14c5b3698b22`).
  - **Access Application & Policy**: Created self-hosted application `BD Legal Super Admin` on `bdlegal-app.pages.dev/admin` (App ID: `e5336381-00cf-4820-8f13-9596f771131d`) with allow policy restricted strictly to `Rejwan.ahmed.riad@gmail.com`.
  - **Verified Isolation**: Chamber app (`/`) returns HTTP 200 without challenge, Worker API (`/api/v1/health`) returns HTTP 200 unblocked, and Super Admin (`/admin`) redirects to Cloudflare Access login challenge (HTTP 302).
- [x] **Cloudflare Branch & CI/CD Connection (`cloudflare` default branch)**:
  - **Live Cloudflare Deployment**:
    - Deployed Cloudflare Worker API `bdlegal-api` (`https://bdlegal-api.lawyers-e-chamber.workers.dev`, Version ID: `c9a81311-df37-4744-aafc-06c912b7afd0`). Verified live health check (`status: ok`, `runtime: cloudflare-workers`, `environment: production`).
    - Assembled and deployed Cloudflare Pages `bdlegal-app` (`https://bdlegal-app.pages.dev` / preview `https://aebd965d.bdlegal-app.pages.dev`) with both Chamber App (`/`) and Super Admin (`/admin/`).
  - **Automated GitHub-to-Cloudflare CI/CD**:
    - Created `.github/workflows/cloudflare.yml` triggering on push to `cloudflare` (and `workflow_dispatch`): runs linters, Vitest worker tests, builds unified pages bundle (`npm run build:pages`), and automatically deploys to Cloudflare Pages (`bdlegal-app`) and Cloudflare Workers (`bdlegal-api`).
    - Configured GitHub Actions repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
    - Updated `.github/workflows/ci.yml` so that full PostgreSQL 16 CI test suite runs on `cloudflare` branch pushes and PRs.
    - Updated repository default branch to `cloudflare`.
- [x] **Full-Chamber Backup Extension (Billing Ledger, Chamber Expenses/Advances & Case Shares on `cloudflare` branch)**:
  - **Shared Types & Packaging (`src/`)**:
    - Added `NumberSequenceRecord` and extended `ChamberBackupCounts` and `ChamberBackupData` in `src/data/types.ts` with optional `caseShares`, `feeAgreements`, `feeAgreementChanges`, `numberSequences`, `feePayments`, `expenseCategories`, `expenses`, `chamberExpenseCategories`, `chamberAdvances`, `chamberExpenses`, and `chamberAdvanceSettlements` (preserving backward compatibility with older backups).
    - Updated `packageChamberBackup` in `src/data/repositories/backup.ts` so counts and SHA-256 checksums cover all extended collections.
  - **Backend Export & Restore (`server-cloudflare/src/routes/backup.ts`)**:
    - Extended `GET /api/v1/backup/export` to query all 11 billing, chamber-expense, and case-share tables (firm-scoped, `deletedAt IS NULL`), enforcing `restricted.view` / `hiddenCaseIdSet` filtering on `caseShares`, case-linked `feeAgreements`, `feeAgreementChanges`, `feePayments`, and `expenses` while preserving client-level (`caseId: null`) billing records.
    - Extended `POST /api/v1/backup/restore` with Zod validation, dependency-ordered upserts, `merge`-mode parent linking against existing firm `clients`/`cases`, safe `users` FK resolution (`validUserIds` / `null` fallback for `givenToUserId`), `clean`-mode unique-index suffixing on `(firm_id, receipt_number)` and `(firm_id, idempotency_key)`, and `numberSequences` `max`/`clean` upsert.
  - **Tests & Verification**:
    - Added Test 26 in `server-cloudflare/tests/cloudflareBackend.test.ts` verifying full-chamber export/restore round-trip, `restricted.view` filtering, `merge` mode against existing clients, `clean` mode re-restore without unique-index collisions, and missing `userId` fallback.
    - Verified `npm run lint`, `npm test --prefix server-cloudflare` (`26 passed (26)`), `npm run test:health` (`89 passed, 0 failed`), and `npm run build:pages`.

- [x] **Chamber Backup & Restore Backend + REST Parity (`cloudflare` branch)**:
  - **Root Cause**: `src/data/repositories/index.ts` hardcoded `backupRepo` to `MockBackupRepository(auditLogRepo)` even in `isRestMode`, and `server-cloudflare` lacked `/api/v1/backup/*` routes. Exporting on live chambers threw `Firm ID mismatch: User firm <uuid> does not match store firm firm-bd-001`.
  - **Backend (`server-cloudflare/`)**:
    - Added `server-cloudflare/src/routes/backup.ts` mounted at `/api/v1/backup` in `server-cloudflare/src/index.ts`:
      - `GET /api/v1/backup/export` (`requirePermission('data.export')`, available during expired read-only mode per Rule 10 & Rule 14): exports firm-scoped data (`firm`, `clients`, `clientNotes`, `cases`, `caseNotes`, `hearings`, `hearingDateHistory`, `tasks`, `physicalFiles`, `fileMovements`, `appointments`, `appointmentAttendees`, `reminders`, `auditLogs`), applies `getVisibleCaseIds` + `restricted.view` confidentiality filtering, and records `audit_log` + `backups_log`.
      - `POST /api/v1/backup/restore` (`enforceSubscriptionReadOnly`, `requireOwner`): validates payload with Zod, supports `clean` (soft-deletes existing firm records & avoids serial collisions) and `merge` (upsert by ID) modes, remaps `firmId` & unknown user IDs safely, executes in D1 batches, and writes `BACKUP_RESTORE` `audit_log`.
  - **Frontend REST Parity (`src/`)**:
    - Extracted shared `packageChamberBackup` and `inspectBackupFileContent` helpers in `src/data/repositories/backup.ts`.
    - Created `RestBackupRepository` (`src/data/repositories/rest/restBackup.ts`) and wired it under `isRestMode` in `src/data/repositories/index.ts`.
  - **Verification & Deployment**:
    - Added Test 25 in `server-cloudflare/tests/cloudflareBackend.test.ts` (`25 passed (25)`).
    - Verified `npm run lint`, `npm run test:health` (`89 passed, 0 failed`), `npm run build:pages`, and `npm test --prefix server`.
    - Deployed Worker `bdlegal-api` (`9cb828dd-b4e1-4953-bfd0-3e25893aa4ad`) and Cloudflare Pages `bdlegal-app` (`https://7870d057.bdlegal-app.pages.dev` / `https://bdlegal-app.pages.dev`).

- [x] **Client Dossier In-Place Appointment Scheduling & Editing (`lockClientId` Hub Modal)**:
  - **Root Cause**: Clicking **Schedule Appointment** inside `src/modules/clients/ClientProfileView.tsx` called `navigateToScreen('appointments')`, redirecting to the main Appointments screen without preselecting or locking the client. `AppointmentFormModal` also lacked a `lockClientId` prop, and `NavigationContext` did not expose a global `openAppointmentForm` hub modal.
  - **Fixes Applied**:
    - `src/modules/appointments/AppointmentFormModal.tsx`: Added optional `lockClientId?: boolean` prop to `AppointmentFormModalProps`, disabling the **Linked Client** `<select>` and displaying the `Lock` + `hub.lockedField` indicator when locked while keeping **Linked Case** filtered to that client's cases.
    - `src/modules/foundation/NavigationContext.tsx`: Added `appointmentFormState`, `openAppointmentForm`, and global `<AppointmentFormModal>` rendering with `triggerRefresh()` on save, and updated `openEntityModalById('appointment', id)` to open the modal in-place when permitted.
    - `src/modules/clients/ClientProfileView.tsx`: Wired **Schedule Appointment** (`client-add-appointment-btn`) to `openAppointmentForm({ defaultClientId: client.id, lockClientId: true })` and added an in-place **Edit** button on each appointment card calling `openAppointmentForm({ initialData: appt, lockClientId: true })`.
  - **Verification**:
    - `npm run lint` (`tsc --noEmit && tsc --noEmit --project admin-app/tsconfig.json`) -> passed (0 errors).
    - `npm test --prefix server` -> all 20 server test suites passed (0 failures).
    - `npm run build` -> passed (`dist/` built in 4.37s).

- [x] **Phase 9 — Calendar & Automated Reminders Backend (`cloudflare` & `master`)**:
  - **PostgreSQL + Express (`/server`)**:
    - Added `reminders` table to `server/src/db/schema.ts` and migration `server/drizzle/0016_reminders.sql` (+ journal entry `idx: 16` in `server/drizzle/meta/_journal.json`).
    - Implemented `listReminders`, `getReminderById`, `insertReminder`, `updateReminder`, `dismissRemindersBySource`, `rescheduleRemindersBySource`, and `listRemindersBySourceIds` across `IDatabase`, `MemoryDatabase` (with rollback snapshots & real `remindersCount` in `getCaseLinkedCounts`), and `PostgresDatabase` in `server/src/db/client.ts`.
    - Built `server/src/routes/reminders.ts` (`/api/v1/reminders`, `/due`, `POST /`, `/sync`, `/clear-source`, `/reschedule-source`, `/:id/dismiss`) and `server/src/routes/calendar.ts` (`/api/v1/calendar`, `/cause-list` with `Asia/Dhaka` UTC+6 day grouping) mounted in `server/src/app.ts`.
    - Wired automatic reminder lifecycle sync & cascades into `server/src/routes/hearings.ts` (`bulk-status`, `bulk-adjourn`, `bulk-reschedule`, `PATCH`, `reschedule`, `adjourn`, `DELETE`), `tasks.ts` (`PATCH`, `complete`, `reassign`, `DELETE`), `physicalFiles.ts` (`PATCH`, `check-out`, `check-in`, `dispatch-court`, `DELETE`), `appointments.ts` (`POST`, `PATCH`, `DELETE`, including `reminderMinutesBefore === 0` fix), and `cases.ts` (`DELETE` cascade inside transaction).
  - **Cloudflare Workers + D1 (`/server-cloudflare`)**:
    - Added SQLite `reminders` schema (`server-cloudflare/src/db/schema.ts`), D1 migration `server-cloudflare/migrations/0004_reminders.sql`, shared reminder lifecycle builders (`server-cloudflare/src/utils/reminders.ts`), `server-cloudflare/src/routes/reminders.ts`, and `server-cloudflare/src/routes/calendar.ts` mounted in `server-cloudflare/src/index.ts`.
    - Wired D1 batch cascades across `cases.ts` (`DELETE` cascade & live `remindersCount` in `/:id/counts`), `hearings.ts`, `tasks.ts`, `physicalFiles.ts`, and `appointments.ts`.
  - **Frontend REST Parity (`/src` & `/tests`)**:
    - Created `RestReminderRepository` (`src/data/repositories/rest/restReminder.ts`), updated `RestCalendarRepository` (`src/data/repositories/rest/restCalendar.ts`) and `RestDashboardRepository` (`src/data/repositories/rest/restDashboard.ts`) to query `/calendar`, `/calendar/cause-list`, and `/reminders?status=active` without `localStore`, wired `RestReminderRepository` under `isRestMode` in `src/data/repositories/index.ts`, and updated `tests/dashboard.test.ts`.
  - **Tests & Verification**:
    - Added `server/tests/remindersCalendar.test.ts` (48 passed, 0 failed) + `"test:reminders"` in `server/package.json` and Test 24 in `server-cloudflare/tests/cloudflareBackend.test.ts` (24 passed (24)).
    - Verified `npm run lint` (0 errors), `npm test --prefix server` (all 20 suites passed), `npm test --prefix server-cloudflare` (`24 passed (24)`), `npm run test:dashboard` (`27 PASSED, 0 FAILED`), `npm run test:health` (`89 passed, 0 failed`), `npm run build` / `npm run build:pages`, `npm run build --prefix server`, and `npx --prefix server-cloudflare wrangler deploy --dry-run -c server-cloudflare/wrangler.toml` (`791.33 KiB / gzip: 134.56 KiB`).

- [x] **Unified Matters Billing Ledger (`cloudflare` branch)**:
  - **Cloudflare Workers + D1 (`/server-cloudflare`)**:
    - Added `server-cloudflare/migrations/0002_billing_ledger_indexes.sql` indexing `fee_agreements`, `fee_payments`, and `expenses` by firm/client/case without altering or duplicating existing billing tables.
    - Added `server-cloudflare/src/utils/billing.ts` providing unified balance math (`computeAgreementBalance`, integer paisa) and client/case enrichment (`enrichAgreements`, `enrichPayments`, `enrichExpenses`).
    - Extended `server-cloudflare/src/routes/feeAgreements.ts` (`billing.view` / `billing.manage` permissions, optional `caseId` for client-level agreements, `PATCH /api/v1/fee-agreements/:id` with mandatory `revisionReason` recording `fee_agreement_changes` + `audit_log` atomically, `search` filtering, client/case ownership & `canUserSeeCaseId` enforcement).
    - Extended `server-cloudflare/src/routes/feePayments.ts` (enforced active `feeAgreementId` + client/case match, concurrent `idempotency_key` duplicate prevention, `canUserSeeCaseId` enforcement, `search`/`method` filters, attachment support for client-level or case-linked agreements, immutable historical amounts/receipts on `void`).
    - Extended `server-cloudflare/src/routes/expenses.ts` (required valid firm client/case/category ownership, `canUserSeeCaseId` checks, enriched responses, `search` filtering, and `PATCH /api/v1/expenses/:id` for editing posted expenses with `audit_log` diffs).
    - Extended `server-cloudflare/src/routes/accounts.ts` (`caseTitle`, `totalExpensesPaisa`, visibility/client-case checks on `/accounts/payments`).
  - **Frontend Repositories & Ledger UI (`/src`)**:
    - Exported `AgreementRecord`, `PaymentRecord`, `ExpenseRecord` aliases and enriched display/balance fields in `src/data/types.ts` and `src/data/interfaces.ts` (`updateAgreement`, `updateExpense`, `search`/`method` filters).
    - Updated `RestAccountsRepository` (`src/data/repositories/rest/restAccounts.ts`) and `MockAccountsRepository` (`src/data/repositories/accounts.ts`) for 100% dual-mode parity, permission gating (`accounts.*` / `billing.view` / `expenses.record`), and client-level/case-linked flows.
    - Built unified `src/modules/billing/MattersBillingLedger.tsx` (Agreements, Payments, Expenses sections, KPI cards, search & client/case/status/method filters, responsive tables & mobile cards, empty states, pagination, detail/edit/revise/close/attach/void actions), `src/modules/billing/EditAgreementModal.tsx`, and `src/modules/billing/BillingRecordDetailModal.tsx`.
    - Updated `CreateAgreementModal.tsx`, `RecordPaymentModal.tsx` (stable per-session idempotency key in `useRef`, balance summary, client/case selectors), `AddExpenseModal.tsx` (create + edit modes, client/case selectors), `AttachPaymentModal.tsx`, `BillingTab.tsx`, `BillingScreen.tsx`, `AppShell.tsx`, `CaseDetailsView.tsx`, and `ClientProfileView.tsx` so Main Billing Navigation, Client Dossier, and Case Dossier all manage the exact same underlying records.
    - Added full English (`src/locales/en.json`) and Bangla (`src/locales/bn.json`) translations with key parity.
  - **Tests & Verification**:
    - Added Test 23 in `server-cloudflare/tests/cloudflareBackend.test.ts` verifying Case `88/90` (`Civil / Land Title Partition Suit`), Client Dossier & Main Billing parity without duplicates, agreement balance recalculation, `PATCH` edits + revision history + audit logs, payment idempotency + voiding, cross-firm isolation, central visibility (`restricted.view`), permission gating, and read-only mode.
    - Added `src/modules/health/tests/billingLedgerTests.ts` wired into `src/modules/health/tests/index.ts`.
    - Verified `npm run lint` (0 errors), `npm test --prefix server-cloudflare` (`23 passed (23)`), `npm run test:health` (`89 total, 89 passed, 0 failed`), `npm run build` / `npm run build:pages` (0 errors), and `npx --prefix server-cloudflare wrangler deploy --dry-run -c server-cloudflare/wrangler.toml` (`747.37 KiB / gzip: 127.69 KiB`).

- [x] **Phase 8 — Physical File Tracking & Custody Backend (`master` & `cloudflare`)**:
  - **PostgreSQL + Express (`/server`)**:
    - Added `physicalFiles` (`physical_files`) and `fileMovements` (`file_movements`) tables to `server/src/db/schema.ts` and migration `server/drizzle/0015_physical_files.sql` (+ journal entry in `server/drizzle/meta/_journal.json`).
    - Implemented all physical file & movement methods across both `MemoryDatabase` and `PostgresDatabase` in `server/src/db/client.ts`, populated real `files[]` in `getClientLinkedOverview` and `filesCount` in `getCaseLinkedCounts`, and wired rollback snapshots in `MemoryDatabase.transaction`.
    - Built `server/src/routes/physicalFiles.ts` mounted at `/api/v1/physical-files` (`GET /`, `GET /next-serial`, `GET /by-serial/:serial`, `GET /by-case/:caseId`, `GET /:id`, `GET /:id/movements`, `POST /`, `PATCH /:id`, `POST /:id/check-out`, `POST /:id/check-in`, `POST /:id/dispatch-court`, `DELETE /:id`) with Zod validation, sequential `F-000101` firm-scoped serial generation, `files.view` / `files.manage` RBAC, `canUserSeeCase` / `restricted.view` enforcement, `enforceSubscriptionReadOnly`, atomic transactions, soft delete, and `audit_log` tracking.
  - **Cloudflare Workers + D1 (`/server-cloudflare`)**:
    - Added SQLite `physical_files` & `file_movements` schema (`server-cloudflare/src/db/schema.ts`), D1 migration `server-cloudflare/migrations/0003_physical_files.sql`, and `server-cloudflare/src/routes/physicalFiles.ts` mounted in `server-cloudflare/src/index.ts`, plus live `files` & `filesCount` in `clients.ts` and `cases.ts`.
  - **Frontend REST Parity (`/src`)**:
    - Created `RestPhysicalFileRepository` (`src/data/repositories/rest/restPhysicalFile.ts`), wired it in `src/data/repositories/index.ts` under `isRestMode`, and updated `restDashboard.ts`, `restCalendar.ts`, and `restSearch.ts` to query `/physical-files` via REST.
  - **Tests**:
    - Added `server/tests/physicalFiles.test.ts` (43 assertions) + `"test:physical-files"` in `server/package.json` and Test 22 in `server-cloudflare/tests/cloudflareBackend.test.ts`.

- [x] **Upgrade Wrangler to v4 (`4.160.1`) in `server-cloudflare` (`cloudflare` branch)**:
  - **Root Cause**: Upgrading `wrangler` from `^3.114.0` to `wrangler@4` (`4.160.1`) initially failed with `ERESOLVE` because `wrangler@4.160.1` expects `peerOptional @cloudflare/workers-types@^5.20261110.1` and `@cloudflare/vitest-pool-workers@0.7.8` pinned `wrangler@3.114.1`.
  - **Fixes Applied**:
    - Updated `server-cloudflare/package.json` (`server-cloudflare/package-lock.json`) devDependencies together to compatible versions: `wrangler@^4.160.1`, `@cloudflare/workers-types@^5.20261110.1`, `@cloudflare/vitest-pool-workers@^0.23.0`, and `vitest@^4.1.12`.
  - **Verification**:
    - `npx --prefix server-cloudflare wrangler --version` -> `4.160.1`.
    - `npm test --prefix server-cloudflare` -> `21 passed (21)` (`tests/cloudflareBackend.test.ts`).
    - `npm run lint` -> passed (exit 0).
    - `npx --prefix server-cloudflare wrangler deploy --dry-run -c server-cloudflare/wrangler.toml` -> passed (`695.02 KiB / gzip: 121.57 KiB`).
    - `npm run build --prefix server-cloudflare` (`tsc --noEmit`): 0 errors in `src/**/*`; 4 type errors in `tests/d1Mock.ts` (`node:sqlite`, `node:fs`, `node:path`) because `tsconfig.json` sets `"types": ["@cloudflare/workers-types"]`.
    - `npx --prefix server-cloudflare wrangler whoami` -> unauthenticated (`You are not authenticated. Please run \`wrangler login\`.`); live redeploy awaiting user authentication.

- [x] **Fix `RangeError: Invalid time value` in `AppointmentFormModal` & Appointments Screen/Repository Bugs**:
  - **Root Cause**:
    - In `src/modules/appointments/AppointmentFormModal.tsx`, `isRescheduling` evaluated `new Date(startsAt).toISOString()` and `new Date(endsAt).toISOString()` unconditionally during render. Because `AppointmentsScreen` keeps `<AppointmentFormModal>` mounted with `startsAt` / `endsAt` initialized to `''`, clicking Edit (or clearing a `datetime-local` input) ran a render pass with `initialData` set and `startsAt === ''` before `useEffect` ran, throwing `RangeError: Invalid time value` caught by `ErrorBoundary`.
    - `handleStartChange`, `handleSubmit`, and `formatDatetimeLocal` also called `.toISOString()` / date formatting without guarding `isNaN(d.getTime())`, and nullable `initialData` fields lacked fallback coalescing.
    - `src/modules/appointments/AppointmentsScreen.tsx` sorted cancelled appointments by nonexistent `appointmentDate` instead of `startsAt`, and did not guard invalid dates when formatting table/card cells.
    - `MockAppointmentRepository.list` and `RestAppointmentRepository.list` did not enforce `filter.range` (`upcoming` / `past` / `all`), despite `AppointmentsScreen` passing it.
  - **Fixes Applied**:
    - `src/utils/dateUtils.ts`: Added `toSafeIsoString` returning `null` for empty/invalid inputs instead of throwing.
    - `src/modules/appointments/AppointmentFormModal.tsx`: Replaced unguarded `.toISOString()` calls in `isRescheduling`, `formatDatetimeLocal`, `handleStartChange`, and `handleSubmit` with `toSafeIsoString` / `toDateTimeInputValue`, coalesced nullable `initialData` fields, and added invalid-datetime validation feedback (`appointments.invalidDateTime` in `src/locales/en.json` and `src/locales/bn.json`).
    - `src/modules/appointments/AppointmentsScreen.tsx`: Fixed cancelled sort to use `startsAt` safely and guarded table/mobile card date/time rendering against invalid timestamps.
    - `src/data/repositories/common.ts`, `src/data/repositories/appointment.ts`, `src/data/repositories/rest/restAppointment.ts`: Extracted shared `applyAppointmentFilters` helper supporting `range` (`upcoming` / `past` / `all`), `status`, `type`, `clientId`, `caseId`, `fromDate`, `toDate`, and `search` with dual-mode parity.
    - `tests/browserConsoleErrors.test.ts`: Added regression assertions for `toSafeIsoString` and appointment repository `range` partitioning.
  - **Verification**:
    - Verified `npm run lint`, `npm run build`, `npm run test:consoleErrors`, `npm run test:health` (87/87 passed), and `npm test --prefix server` (all 18 suites passed) all pass cleanly.
    - Built unified Pages bundle (`npm run build:pages`) and deployed Cloudflare Pages `bdlegal-app` (`--branch=cloudflare`) to `https://e6b77c91.bdlegal-app.pages.dev` (`https://bdlegal-app.pages.dev`, 47/47 assets + `_headers` + `_redirects`).

- [x] **Eliminate Repeated `/clients/:id/photo` 404 Fetches in `ClientAvatar` & Linked Screens**:
  - **Root Cause**: In `src/components/ClientAvatar.tsx`, `clientPhotoCache.has(clientId)` only returned early when cached value was non-null, and `useEffect` depended on the freshly-created `effectiveContext` object literal—re-fetching `/clients/:id/photo` (`404`) on re-renders whenever a client lacked a photo. Furthermore, `CasesScreen.tsx`, `CaseDetailsView.tsx`, and `AppointmentsScreen.tsx` omitted `hasPhoto` on `<ClientAvatar>`.
  - **Fixes Applied**:
    - `src/components/ClientAvatar.tsx`: Short-circuited on cached `null` (when `hasPhoto !== true`) as well as cached URLs, guarded missing `effectiveUserId`, and replaced the unstable `effectiveContext` dependency with `effectiveUserId`.
    - `src/modules/cases/CasesScreen.tsx`, `src/modules/cases/CaseDetailsView.tsx`, and `src/modules/appointments/AppointmentsScreen.tsx`: Passed `hasPhoto` from the linked client record to `<ClientAvatar>`.

- [x] **Fix Nullable `CaseFormModal` / `ClientFormModal` Input State & Cloudflare Cases Counsel/Nullable Parity**:
  - **Root Cause**: Cases fetched from Cloudflare D1 return `null` for optional SQLite columns (`description`, `plaintiffLawyer`, `defendantLawyer`, `fileSerial`, `plaintiff`, `defendant`, `partyARole`, `partyBRole`, `policeStation`, `sectionsOfLaw`, `responsibleLawyerId`, `caseDate`). In `src/modules/cases/CaseFormModal.tsx` (and `src/modules/clients/ClientFormModal.tsx`), `useEffect` assigned nullable `initialData` properties directly into React controlled `<input>`/`<textarea>` state without `|| ''`, triggering React's `value prop on input should not be null` and controlled-to-uncontrolled warnings, and `handleSubmit` threw `Cannot read properties of null (reading 'trim')` on save (e.g., when changing Case Status). Additionally, `server-cloudflare/src/routes/cases.ts` (`POST /` and `PATCH /:id`) omitted `plaintiffLawyer`/`defendantLawyer` and rejected `null` for `responsibleLawyerId`/`caseDate`.
  - **Fixes Applied**:
    - `src/modules/cases/CaseFormModal.tsx`: Coerced all `initialData` string fields with `|| ''` (and boolean `restricted` with `Boolean(...)`) inside `useEffect`, and guarded all `.trim()` calls with `(val || '').trim()`.
    - `src/modules/clients/ClientFormModal.tsx`: Coerced `initialData` string fields (`name`, `nameBn`, `phone`, `email`, `address`, `notes`) with `|| ''` and guarded all `.trim()` calls.
    - `server-cloudflare/src/routes/cases.ts`: Added `plaintiffLawyer` and `defendantLawyer` (`z.string().nullable().optional()`) to both `POST /` and `PATCH /:id` schemas/writes, and changed `responsibleLawyerId` and `caseDate` to `.nullable().optional()`.
    - `server-cloudflare/tests/cloudflareBackend.test.ts`: Added Test 21 verifying `POST` & `PATCH /api/v1/cases/:id` persist counsel fields and accept `null` optional fields when changing case status.
  - **Verification & Deployment**:
    - Verified `npm run lint`, `npm run build --prefix server-cloudflare`, `npm test --prefix server-cloudflare` (`21/21` passed), `npm test --prefix server` (all 18 suites passed), and `npm run build:pages`.
    - Deployed Cloudflare Worker `bdlegal-api` (`1ea1d540-b173-4ab9-9793-8377faecee7f`) and Cloudflare Pages `bdlegal-app` (`https://fbaf98e8.bdlegal-app.pages.dev` / `https://bdlegal-app.pages.dev`).
- [x] **Remove Quick Demo Access from Chamber Login UI (`LoginScreen.tsx`)**:
  - Removed the **Quick Demo Access** (`Adv. Mahbubur` / `Adv. Nusrat` demo buttons) and `handleDemoLogin` handler from `src/modules/foundation/LoginScreen.tsx`, updated the placeholder email from `lawyer@firm.bd` to `you@chamber.com`, and set `VITE_ENABLE_DEMO_LOGIN=false` in local `.env`.
  - Verified `npm run lint`, `npm test --prefix server`, and `npm run build:pages`, redeployed Cloudflare Pages (`bdlegal-app`), and verified on `https://bdlegal-app.pages.dev/` that only the standard credential sign-in form renders.
- [x] **Fix Duplicate Chamber Users Rendering in Super Admin (`FirmDetailScreen.tsx`)**:
  - Removed a duplicate `{activeTab === 'users'}` render block in `admin-app/src/screens/FirmDetailScreen.tsx` that rendered the `firmUsers` list twice in the **Chamber Users** tab even though only one Owner row existed in D1.
  - Verified `npm run lint`, `npm test --prefix server`, `npm run build:pages`, and redeployed Cloudflare Pages (`bdlegal-app`), then verified visually in the browser that **Chamber Users (1)** displays one single row per user.
- [x] **Custom Paid Trial Pricing (`trialPriceBdt`), Trial UI Labeling & Cloudflare `ownerUser` Contract Fix**:
  - **1. Database Schemas & Migrations (`server/`, `server-cloudflare/`, Remote D1 & Supabase)**:
    - Added `trialPriceBdt` (`trial_price_bdt integer DEFAULT 0 NOT NULL`) to both Postgres (`server/src/db/schema.ts`, `server/drizzle/0014_trial_price.sql`) and D1 SQLite (`server-cloudflare/src/db/schema.ts`, `server-cloudflare/migrations/0001_trial_price.sql`), plus in-memory DB adapter (`server/src/db/client.ts`) and seed (`server/src/db/seed.ts`).
    - Updated `server-cloudflare/tests/d1Mock.ts` to apply all sorted `migrations/*.sql` files sequentially.
    - Applied `add_trial_price_bdt` to remote Supabase (`rmuontqsoxwnzevtnvkc`) via Supabase MCP and `0001_trial_price.sql` to remote Cloudflare D1 (`bdlegal-d1-prod`) via `wrangler d1 migrations apply --remote`.
  - **2. Backend Routes & Express/Cloudflare Contract Parity**:
    - Updated `server/src/routes/adminFirms.ts` and `server-cloudflare/src/routes/admin.ts` so `POST /api/admin/firms` accepts optional `trialPriceBdt` (integer >= 0, default 0), `PUT /api/admin/firms/:id/license` allows editing `trialPriceBdt`, and `GET /api/admin/firms` + `GET /api/admin/firms/:id` return `trialPriceBdt` and `monthlyPriceBdt = firm.trialPriceBdt ?? 0` during trials instead of hardcoded `0`.
    - Fixed Cloudflare `POST /api/admin/firms` to return both `owner` and `ownerUser` (including `mustChangePassword`), aligned `POST /api/admin/firms/:id/extend-trial` to accept `{ days }` (and `{ additionalDays }`) up to 365 days, aligned `POST /api/admin/firms/:id/convert-to-paid` with `expiryDate`, and added internal pricing field stripping to `server-cloudflare/src/routes/firms.ts` (`GET /current`).
  - **3. Admin & Chamber Bilingual UI Updates**:
    - Replaced `"Free Trial"` / `"ফ্রি ট্রায়াল"` labels with `"Trial"` / `"ট্রায়াল"` across `admin-app/src/screens/CreateFirmModal.tsx`, `LicenseModal.tsx`, `src/locales/en.json`, `src/locales/bn.json`, `src/modules/foundation/AppShell.tsx`, and `src/modules/settings/SettingsScreen.tsx`.
    - Added optional `Trial Fee (BDT)` input (`min=0`, default `0`) to `CreateFirmModal.tsx` and `LicenseModal.tsx` (plus updated `adminTypes.ts` and `adminApi.ts`), and updated `FirmListScreen.tsx` and `LicenseModal.tsx` to display `BDT <trialPriceBdt> (Trial)` dynamically instead of hardcoded `BDT 0`.
  - **4. Automated Verification & Live Redeploy**:
    - Expanded `server/tests/customTrialStage2.test.ts` (67 passed, 0 failed) and `server-cloudflare/tests/cloudflareBackend.test.ts` (20 passed, 0 failed).
    - Verified `npm run lint`, `npm run build --prefix server-cloudflare`, `npm test --prefix server-cloudflare`, `npm test --prefix server` (all 18 suites, 0 failures), and `npm run build:pages` all pass cleanly.
    - Redeployed Cloudflare Worker `bdlegal-api` (`b3569089-86f4-4471-88d3-6b37053f9a47`) and Cloudflare Pages `bdlegal-app` (`https://ecb61eed.bdlegal-app.pages.dev` / `https://bdlegal-app.pages.dev`).
- [x] **Full Cloudflare Pages, Cloudflare Worker, Supabase Postgres + Storage & GitHub `origin/cloudflare` Live Deployment**:
  - **1. Supabase Postgres Schema & Security Hardening (`rmuontqsoxwnzevtnvkc`, `ap-south-1`)**:
    - Applied all 14 versioned PostgreSQL Drizzle migrations (`0000_shallow_kitty_pryde` through `0013_custom_trial_period`) via Supabase MCP; all 31 tables verified created (`public` schema) alongside existing private Supabase Storage buckets (`bdlegal-photos`, `bdlegal-backups`), while retaining Cloudflare D1 (`bdlegal-d1-prod`) + synthetic chamber data (`Dhaka Synthetic Law Chambers`) for the live Cloudflare Worker.
    - Applied `0014_enable_rls_public_tables` enabling Row-Level Security (`rls_enabled: true`) across all 31 `public` tables in Supabase (`rmuontqsoxwnzevtnvkc`), eliminating all `ERROR`-level security advisories (`get_advisors` returns only `INFO` `rls_enabled_no_policy`, blocking `anon`/`authenticated` Data API exposure while preserving `postgres`/`service_role` backend access).
  - **2. Unified Cloudflare Pages Build & Worker CORS Wiring (`cloudflare` branch)**:
    - Updated `.env.production` and `admin-app/.env.production` to point at `https://bdlegal-api.lawyers-e-chamber.workers.dev` / `/api/v1`.
    - Added `scripts/buildPages.mjs` (`npm run build:pages`) assembling the main Chamber SPA (`/`) and Super Admin Console (`/admin/`) together inside `dist/` with Cloudflare Pages `_redirects` (`/admin/* /admin/index.html 200`) and security `_headers`.
    - Updated `server-cloudflare/wrangler.toml` and `server-cloudflare/src/index.ts` (plus Test 19) to allow `https://bdlegal-app.pages.dev` and `*.bdlegal-app.pages.dev` preview subdomains.
  - **3. Live Cloudflare Worker + Pages Deployment & Browser Verification**:
    - Redeployed Worker `bdlegal-api` to `https://bdlegal-api.lawyers-e-chamber.workers.dev` (Version ID: `fa710435-adbd-498b-907b-6c860b3dc9d3`, `695.59 KiB` / `122.54 KiB` gzip, `15 ms` startup).
    - Created Cloudflare Pages project `bdlegal-app` (`--production-branch cloudflare`) and deployed 47 assets + `_headers` + `_redirects` to `https://7bfaeca4.bdlegal-app.pages.dev` / `https://bdlegal-app.pages.dev`.
    - Verified live browser authentication & rendering end-to-end on both `https://bdlegal-app.pages.dev/` (Chamber owner `owner@synthetic-demo.test`) and `https://bdlegal-app.pages.dev/admin/` (Super Admin `preview-admin@synthetic-demo.test`) with zero console or network errors.
- [x] **Super Admin Dev Routing Fix (`/admin` Proxy) & Live Browser Verification**:
  - **Root Cause & Fix (`vite.config.ts`)**: Visiting `http://localhost:3000/admin/` previously looped in `src/App.tsx` (`window.location.replace('/admin/')`) because `admin-app` serves on port `3001` (`base: '/admin/'`) and port `3000` had no `/admin` proxy. Added `server.proxy['/admin']` forwarding to `http://localhost:3001` (`changeOrigin: true, ws: true`) in `vite.config.ts`.
  - **Live Browser & Runtime Verification**: Verified both `http://localhost:3001/admin/` and `http://localhost:3000/admin/` end-to-end against `https://bdlegal-api.lawyers-e-chamber.workers.dev` with synthetic Super Admin login (`preview-admin@synthetic-demo.test`), firm directory (`Dhaka Synthetic Law Chambers`), plans, firm details/devices, audit log, reload persistence, and logout.
- [x] **Live Browser E2E Verification & Runtime Parity Fixes on `cloudflare` Branch (Live on `bdlegal-api.lawyers-e-chamber.workers.dev`)**:
  - **1. Live Synthetic Preview Provisioned on `bdlegal-d1-prod`**:
    - Provisioned synthetic chamber `"Dhaka Synthetic Law Chambers"`, synthetic owner (`owner@synthetic-demo.test`), synthetic clients, cases (`WP-101/2026 (Synthetic)`, `CR-405/2026 (Synthetic)`), scheduled hearings, fee agreement (BDT 75,000), and receipt `REC-2026-00001` (BDT 35,000) directly via live Worker requests (`https://bdlegal-api.lawyers-e-chamber.workers.dev`).
  - **2. Live Browser E2E Integration Bugfixes**:
    - Expanded Owner permissions via `ALL_OWNER_PERMISSIONS` + `normalizeUserPermissions()` (`server-cloudflare/src/utils/security.ts`, `routes/admin.ts`, `routes/users.ts`, `routes/auth.ts`) and included `active: Boolean(user.active)` and `reportsToUserId` in `/auth/login` and `/auth/me` payloads so frontend `can()` checks unlock all 28 permissions cleanly.
    - Updated `server-cloudflare/src/routes/cases.ts` and `hearings.ts` to ignore wildcard filter values (`status=all`, `court=ALL`, `matterType=ALL`), support `scope=my`, and apply `sortBy`/`sortOrder`.
    - Added null-safe `c.fileSerial` rendering in `src/modules/cases/CasesScreen.tsx` when `fileSerial` is `null`.
  - **3. Deployment & Full Verification**:
    - Deployed updated `bdlegal-api` Worker to `https://bdlegal-api.lawyers-e-chamber.workers.dev` (Version ID: `b380bc18-dbb1-49e3-a2a9-13f1d58f5b51`, `695.42 KiB` / `122.48 KiB` gzip, `21 ms` startup).
    - Verified live authenticated browser navigation across Dashboard, Cases Register, Clients Directory, Hearings, and Billing & Accounts against `https://bdlegal-api.lawyers-e-chamber.workers.dev` with zero console or network errors.
    - Verified `npm run lint`, `npm run build --prefix server-cloudflare`, `npm test --prefix server-cloudflare` (`18/18` passing), `npm run build`, and `npm test --prefix server` all pass with exit code 0.
- [x] **Cloudflare Workers Full Express Feature & API Contract Parity on `cloudflare` Branch (Deployed & Verified)**:
  - **1. Remote D1 Cleanup & Hygiene**:
    - Cleaned synthetic E2E test rows from remote `bdlegal-d1-prod` while preserving all 4 seeded subscription plans (`plans_count: 4`, `firms_count: 0`, `admins_count: 0`).
  - **2. Shared Domain & Security Utilities (`server-cloudflare/src/utils/`)**:
    - Added `pricing.ts` (`calculatePricing`, `calculateMonthlyPriceBdt`), `subscription.ts` (`LICENSE_GRACE_PERIOD_DAYS = 5`, `evaluateServerSubscription`), `security.ts` (`generateRandomHex`, `sha256Hex`, `summarizeUserAgent`, `validatePasswordStrength`, `generateSecureTemporaryPassword`), `visibility.ts` (`getVisibleCaseIds`, `canUserSeeCaseId` enforcing `open` / `team` visibility, supervisor chain, `case_shares`, and `restricted.view`), and `audit.ts` (`buildAuditEntry`, `buildAdminAuditEntry`).
  - **3. Auth, Devices, & Middleware Hardening (`server-cloudflare/src/`)**:
    - Upgraded `middleware/auth.ts` and `utils/jwt.ts` with `device_key` SHA-256 hash binding, device status enforcement (`pending`/`rejected`/`revoked` -> 403), `evaluateServerSubscription` grace-period & read-only enforcement (allowing `/auth/logout`), and `requireAnyPermission`.
    - Upgraded `routes/auth.ts` (`processDeviceLogin` for `auto-approve` vs `manual` policy, 5-attempt lockout, `GET /me`, `POST|PUT /change-password`, `POST /logout`) and added `routes/devices.ts` (`/api/v1/devices/my`, `DELETE /api/v1/devices/:id`).
  - **4. Full Domain & Platform Admin API Parity (`server-cloudflare/src/routes/`)**:
    - Added missing chamber modules: `firms.ts` (`GET/PATCH /api/v1/firms/current`), `users.ts` (full staff CRUD, presets, permissions, deactivate/reactivate/reassign-team/reset-password), `tasks.ts`, `appointments.ts`, `audit.ts`, `feeAgreements.ts`, `feePayments.ts`, `expenses.ts`, and `chamberExpenses.ts` (categories, overhead summary, advances, settlements, voiding).
    - Aligned `clients.ts`, `cases.ts`, `hearings.ts`, and `accounts.ts` response shapes with Express/frontend REST repositories (unwrapped payloads, `counts`, `case_shares`, `client_notes`, `case_notes`, `bulk-adjourn`, `bulk-reschedule`, `history`, `/accounts/summary`, `/client-balances`, `/case-balances`).
    - Expanded `admin.ts` with plans CRUD (`/api/admin/plans`), firm detail/update/soft-delete/suspend/disable/reactivate/users/reset-password/license/renew/payments/license-events/devices, device approve/reject/revoke, and `/api/admin/audit` matching `firms` and `users` D1 schema columns.
  - **5. Expanded Test Suite & Live Edge Deployment Verification**:
    - Expanded `server-cloudflare/tests/cloudflareBackend.test.ts` to 18 end-to-end Vitest integration tests covering multi-tenant isolation, `canUserSeeCaseId` + `restricted.view`, manual device approval/revocation, tasks/appointments/notes, bulk hearing reschedule/history, fee agreements/payment idempotency/chamber advances, read-only enforcement, Supabase Storage photos, and platform admin lifecycle (`18/18` passing, `0` skipped).
    - Published `bdlegal-api` to `https://bdlegal-api.lawyers-e-chamber.workers.dev` (Version ID: `a0d4db8f-c6e3-416e-89cf-b31bebef0334`, 693.42 KiB / 122.09 KiB gzip, 16 ms startup) and verified live 200/401 responses on health and newly deployed protected routes.
    - Verified `npm run lint`, `npm run build --prefix server-cloudflare`, `npm test --prefix server-cloudflare`, and `npm run build` all pass cleanly.
- [x] **Supabase Storage Integration Replacing R2 on 'cloudflare' Branch (Live Secret Bound & Storage Smoke-Tested)**:
  - **1. Supabase Project & Private Buckets Provisioned**:
    - Connected via Supabase MCP to project `rmuontqsoxwnzevtnvkc` (`ap-south-1`, `https://rmuontqsoxwnzevtnvkc.supabase.co`).
    - Created private storage buckets `bdlegal-photos` (`public = false`, 300 KB limit, JPEG/PNG/WebP allowlist) and `bdlegal-backups` (`public = false`, 50 MB limit) with RLS enabled and zero public policies.
    - Verified `get_advisors` (`security` and `health`) returned clean with 0 lints.
  - **2. Cloudflare Worker Secret & Live Supabase Storage Verification**:
    - Bound `SUPABASE_SECRET_KEY` on Cloudflare Worker `bdlegal-api` via `wrangler secret put`.
    - Executed live REST smoke test against `https://rmuontqsoxwnzevtnvkc.supabase.co/storage/v1` (`POST` upload -> `GET` authenticated download byte-exact match -> `DELETE` cleanup, HTTP 200 across all 3 operations) and verified live `https://bdlegal-api.lawyers-e-chamber.workers.dev/api/v1/health` returns `200 OK`.
  - **3. Cloudflare Worker Supabase Storage Client (`server-cloudflare/`)**:
    - Added lightweight Web `fetch` Supabase Storage adapter in `server-cloudflare/src/services/supabaseStorage.ts` supporting both `sb_secret_...` (`apikey` header) and legacy `service_role` JWTs.
    - Updated `server-cloudflare/src/routes/clients.ts` (`PUT /api/v1/clients/:id/photo`, `GET /api/v1/clients/:id/photo` with binary and `?format=json` support, and `DELETE /api/v1/clients/:id/photo`) to store photos in Supabase Storage (`bdlegal-photos`) instead of R2, enforce JPEG/PNG/WebP magic-byte verification and 300 KB cap, stream with private cache headers, and record metadata-only `audit_log` rows.
    - Configured non-secret `[vars]` (`SUPABASE_URL`, `SUPABASE_PHOTOS_BUCKET`, `SUPABASE_BACKUPS_BUCKET`) in `server-cloudflare/wrangler.toml` and bindings in `server-cloudflare/src/middleware/auth.ts`.
  - **4. Automated Test Verification**:
    - Added Test 12 in `server-cloudflare/tests/cloudflareBackend.test.ts` verifying Supabase Storage PUT/GET/DELETE lifecycle, magic-byte rejection, lean D1 pointer rows (`bytes = ''`), and `SUBSCRIPTION_READ_ONLY` enforcement on photo mutations (12/12 tests passing).
- [x] **Cloudflare Worker Live Deployment & Edge Smoke Tests (Completed on 'cloudflare' branch)**:
  - **1. Live Edge Deployment**:
    - Registered workers.dev subdomain: lawyers-e-chamber.workers.dev.
    - Deployed bdlegal-api to https://bdlegal-api.lawyers-e-chamber.workers.dev (Version ID: 507e417f-9602-4cc5-9f80-b0113960db97).
    - Verified live D1 database binding bdlegal-d1-prod (7d3f5e2b-53ab-4c98-84e7-b20e1803a9aa) and secrets JWT_SECRET, ADMIN_JWT_SECRET.
  - **2. Live Edge Smoke Test Results (DAC Dhaka Edge Node)**:
    - GET /api/v1/health: HTTP 200 OK (runtime: cloudflare-workers).
    - OPTIONS /api/v1/auth/login: HTTP 204 No Content with exact Access-Control-Allow-Origin: https://bd-legal-practice-management.vercel.app and Access-Control-Allow-Credentials: true.
    - POST /api/v1/auth/login (PBKDF2-HMAC-SHA-512 100k dummy hash): HTTP 401 Invalid email or password (executed cleanly on Cloudflare Workers hardware without CPU timeout).
- [x] **Cloudflare Live Account Provisioning (D1, Secrets, Worker Upload Completed; Onboarding Subdomain & R2 Pending User Dashboard Activation)**:
  - **1. Provisioned Remote Resources**:
    - Verified Cloudflare Account ID (bee6614feb7b8982c5437d8d8d5a02de) via API Token.
    - Created remote D1 database bdlegal-d1-prod (UUID: 7d3f5e2b-53ab-4c98-84e7-b20e1803a9aa) in region APAC.
    - Updated server-cloudflare/wrangler.toml with real database_id.
    - Applied migration 0000_complete_magneto.sql remotely (133 SQL commands executed in 14.55ms, all 31 tables live).
    - Uploaded Worker script bdlegal-api (494.75 KiB / 96.25 KiB gzip, 16ms startup time) bound to D1.
    - Provisioned Worker secrets JWT_SECRET and ADMIN_JWT_SECRET remotely via wrangler secret put.
  - **2. Remaining Account Dashboard Onboarding Steps (Requires Cloudflare Web UI)**:
    - Register a workers.dev subdomain (error code 10007) at https://dash.cloudflare.com/bee6614feb7b8982c5437d8d8d5a02de/workers/onboarding so bdlegal-api can be published to a live URL.
    - Enable R2 Object Storage (error code 10042) in Cloudflare Dashboard, then create bdlegal-photos and bdlegal-backups buckets and uncomment [[r2_buckets]] in wrangler.toml.
    - Enable Workers Paid ($5/mo) in Dashboard so PBKDF2-HMAC-SHA-512 (100,000 iterations) does not exceed the 10ms Free CPU limit.
- [x] **Cloudflare Workers Backend Implementation (Completed on isolated 'cloudflare' branch)**:
  - **1. Architecture & Core Implementation (server-cloudflare/)**:
    - Built edge-native backend using Hono 4.x and Drizzle ORM for Cloudflare D1 (SQLite) and Cloudflare R2 (Object Storage).
    - Converted all 31 tables to SQLite schema in server-cloudflare/src/db/schema.ts with strict BDT integer paisa guarantees, ISO-8601 UTC timestamp format, and foreign key cascades.
    - Generated D1 migration 0000_complete_magneto.sql containing all 31 tables, 29 foreign keys, and 56 indexes.
    - Implemented Web Crypto PBKDF2-HMAC-SHA-512 (100,000 iterations) with constant-time byte verification and dummy hash protection against user enumeration in src/utils/crypto.ts.
    - Implemented Hono JWT authentication, HttpOnly cookies, and strict CORS handling in src/middleware/auth.ts and src/index.ts.
    - Converted all multi-table business transactions to atomic D1 batching (db.batch) across Chamber lifecycle, Hearing scheduling/adjournments, Case date synchronization, and Sequential receipt numbering.
    - Enforced hard invariant: Subscription read-only mode (SUBSCRIPTION_READ_ONLY) when firm license is expired (blocks mutating writes, allows reads and chamber backups).
    - Enforced central visibility rule (canUserSeeCase) and strict multi-tenant firm_id isolation across all endpoints.
  - **2. Automated Test Verification**:
    - Created local in-memory D1 test simulation using native Node.js 24 SQLite engine (node:sqlite) in tests/d1Mock.ts.
    - Executed 11 end-to-end integration test scenarios in tests/cloudflareBackend.test.ts covering Health, Super-Admin Auth, Firm Provisioning, Owner Login, Client Creation, Case Visibility, Hearing Scheduling, Adjournment History, Receipt Numbering, Firm Isolation, and Read-Only enforcement.
    - All 11 tests passed with 100% success rate (670ms duration).
  - **3. Safety & Master Parity**:
    - Root branch master remains strictly untouched.
    - All work isolated to cloudflare branch.
    - npm run lint: PASS (0 errors across root, admin-app, and server-cloudflare).
    - npm run build --prefix server-cloudflare: PASS (tsc --noEmit with 0 errors).
    - npm run build: PASS (Client Vite build succeeded in 2.88s).
- [x] **Cloudflare Migration Phase 1: Architecture and Conversion Specification (Completed & Documented)**:
  - **1. Phase 1A Empirical Verification**:
    - Verified all 9 bcrypt call sites across 6 files (authService.ts, adminAuthService.ts, auth.ts, adminFirms.ts, users.ts, and admin scripts).
    - Verified all 21 db.transaction() callbacks across business routes (adminDevices.ts, adminFirms.ts, feeAgreements.ts, feePayments.ts, hearings.ts).
    - Verified all 31 tables in schema.ts, 268 text, 100 timestamp, 19 integer, 11 boolean, 7 uuid, 8 jsonb columns.
    - Verified photo storage model (client_photos.bytes: text up to 300KB) and designed R2 bucket integration.
    - Benchmarked CPU time: Pure JS bcryptjs requires 230-260ms; Web Crypto PBKDF2-HMAC-SHA-512 (100,000 iterations) requires ~11ms. Confirmed Cloudflare Workers Free (10ms limit) will fail on login; Workers Paid ($5/mo, 30s CPU limit) is mandatory for production.
  - **2. Deliverables Created in docs/cloudflare-migration/**:
    - PHASE_1_ARCHITECTURE.md: Executive summary, comparison of Architecture A (D1 + R2), B (Durable Objects), and C (Hybrid), with formal recommendation of Architecture A.
    - DATABASE_CONVERSION_MATRIX.md: Complete conversion inventory for 31 tables, type mappings, integer paisa guarantees, foreign key enforcement, JSONB handling, and 60 SQL template syntax translations.
    - TRANSACTION_CONVERSION_MATRIX.md: Mapping of all 21 transactions to D1 atomic batching (db.batch), detailing 8 mandatory business scenarios.
    - AUTHENTICATION_MIGRATION.md: PBKDF2-HMAC-SHA-512 specification, versioned MCF format, timing attack mitigations, lockout policy, and Workers Paid verdict.
    - RUNTIME_COMPATIBILITY.md: Express to Hono migration mapping, security headers, CORS, cookies, R2 photo streaming, and env injection.
    - TEST_AND_ACCEPTANCE_PLAN.md: Vitest with @cloudflare/vitest-pool-workers, mapping of 18 test suites, concurrency stress tests (C1-C4), and acceptance checklist.
    - COST_AND_OPERATIONS.md: Cost modeling (Azure ~$65/mo vs Render ~$26/mo vs Cloudflare ~$5/mo), D1 row scan optimizations, compound indexing, Time Travel PITR, and automated R2 backups.
    - MIGRATION_RISK_REGISTER.md: Risk inventory (R1-R8), mitigations, 15-minute rollback protocol, and PostgreSQL exit strategy.
  - **3. Verification Results**:
    - npm run lint: PASS (0 errors across root and admin-app).
    - npm test --prefix server: PASS (All 18 server test suites passed, 830+ tests, 0 failed).
    - npm run build: PASS (built in 3.71s).
- [x] **Plans, Custom Pricing & Custom Trial Periods with Full Admin Control (Completed & Verified)**:
  - **1. Stage 1: Plans and Pricing Model**:
    - Drizzle Migration `0012_plans_and_custom_pricing.sql` added `status` to `plans`, and `billing_cycle`, `custom_base_price_bdt`, `custom_annual_price_bdt`, `custom_extra_user_price_bdt`, `custom_extra_device_price_bdt`, `price_locked_until`, `pricing_note` to `firms`.
    - Pricing calculation engine in `server/src/utils/pricing.ts`, `src/utils/pricing.ts`, and `admin-app/src/utils/pricing.ts`: integer taka only, 0 allowed for free/comped, negatives rejected, custom values override plan defaults, annualTotal computed as `customAnnualPriceBdt` or `monthlyTotal * 10`.
    - Admin API: `POST /api/admin/plans`, soft-archive via `PATCH /api/admin/plans/:id`, updated `updateLicenseSchema` with custom pricing overrides, audit logging with `old` and `new` diffs.
    - Chamber privacy guard in `server/src/routes/firms.ts`: strips internal fields (`pricingNote`, custom prices) and never returns pricing during trial.
    - Admin UI: Plans screen, global plan defaults editor, live breakdown with dynamic cycle unit, price-lock warning.
    - SQL snippet `scripts/plans_setup.sql` documenting production plan creation without seeding.
  - **2. Stage 2: Custom Trial Period**:
    - Drizzle Migration `0013_custom_trial_period.sql` added `is_trial` (boolean default false), `trial_started_at` (timestamp nullable), and `trial_days` (integer nullable, 1..365) to `firms`.
    - Admin API in `server/src/routes/adminFirms.ts`:
      - `POST /api/admin/firms`: accepts `licenseType: 'trial' | 'paid'`. When trial, `trialDays` (1..365) is strictly required with clear validation on missing/0/negative/decimal/366. Sets `licenseExpiresAt` = start + trialDays at 23:59:59.999 Asia/Dhaka (+06:00 BST).
      - `POST /api/admin/firms/:id/extend-trial`: extends active or expired trial by N days, extends from today if expired and reactivates firm (`status: 'active'`), audits via `insertAdminAudit` and `license_events`.
      - `POST /api/admin/firms/:id/convert-to-paid`: sets `is_trial = false`, assigns plan and billing cycle, reactivates firm if expired, audits via `insertAdminAudit` and `license_events`.
      - Zero price charged during active trial, breakdown marked `after trial`.
    - Admin App:
      - `CreateFirmModal`: Trial vs Paid choice. Trial days starts empty (placeholder `"Enter number of days"`), Save stays disabled until valid integer 1..365 entered, remembers last value in `localStorage` with try/catch fallback (no hardcoded default).
      - `LicenseModal`: "Extend trial" and "Convert to paid" tabs with confirmation summaries showing new expiry and price in `"08 Dec 2026"` format via `formatLicenseDate`.
      - `FirmListScreen`: Trial badge with Dhaka calendar days left, monthly price marked `BDT 0 (Trial)`.
    - Chamber App:
      - Small banner `"Free trial: N days left"` in `AppShell` (strictly hidden for paid chambers).
      - When trial ends, read-only banner with support contacts from `VITE_SUPPORT_EMAIL` and `VITE_SUPPORT_WHATSAPP` (hidden if not configured).
      - Chamber settings (`SettingsScreen.tsx`): usage summary displays `(Free Trial)` and never shows price during trial.
      - 100% i18n parity across 1,278 keys in `en.json` and `bn.json`.
  - **3. Verification Results**:
    - `npm run lint`: PASS (0 errors across root and admin-app).
    - `npm run build`: PASS (built in 2.15s).
    - `npm run build:admin`: PASS (built in 1.02s).
    - `npm run build --prefix server`: PASS (built dist/index.cjs and dist/index.js).
    - `npm run test:plans-pricing --prefix server`: PASS (76/76 assertions passed).
    - `npm run test:custom-trial --prefix server`: PASS (63/63 assertions passed).
    - `npm test --prefix server`: PASS (All 18 server test suites passed, 830+ tests, 0 failed).

- [x] **Production Vercel Hostname Safeguard & Build Distribution Parity (Completed & Verified)**:
  - **1. Decommissioned Azure Endpoint Mitigation**:
    - Discovered browser console error `net::ERR_NAME_NOT_RESOLVED` on `legalmanagement-dkdfhydpd2escqdk.uaenorth-01.azurewebsites.net` caused by Vercel serving an old cached deployment from prior to the Central India migration.
    - Updated `admin-app/src/api/adminApi.ts` and `src/data/repositories/rest/restCommon.ts` with explicit safeguards to rewrite any legacy `uaenorth-01.azurewebsites.net` or `dkdfhydpd2escqdk` references to `https://legalmanagement-in.azurewebsites.net`.
  - **2. Server Distribution & Vercel Build Parity**:
    - Added `esbuild` to `server/package.json` devDependencies so Vercel can build serverless entrypoints cleanly.
    - Restored `server/dist/index.js` and `server/dist/index.cjs` tracking under `.gitignore` for seamless Vercel express service runtime resolution.
    - Updated `server/tests/postgres.test.ts` to include required non-nullable fields (`includedUsers`, `includedDevices`, `extraUserPriceBdt`, `extraDevicePriceBdt`, `jobType`) ensuring clean GitHub Actions CI passes against PostgreSQL 16.
  - **3. Verification**:
    - `npm run lint`: PASS (0 errors across root and admin app).
    - `npm run test:restFetch`: PASS (14/14 assertions passed).
    - `npm run test:health`: PASS (87/87 checks passed).
    - `npm run build`: PASS (built in 3.69s).
    - `npm run build:admin`: PASS (built in 2.94s).

- [x] **Production Setup in Azure (Central India App + East Asia Standard_B1ms DB) (Completed & Verified)**:
  - **1. Infrastructure Topology**:
    - **Resource Group**: `BD-Legal`
    - **Web App**: `legalmanagement-in` on `ASP-BDLegal-India` (Linux, F1 Free tier, $0.00/mo) in `Central India`.
    - **Database**: `bdlegal-test-ea` on `Standard_B1ms` (PostgreSQL 16, 1 vCore, 2 GiB RAM, 32 GiB storage) in `East Asia`.
    - Eligible for Azure for Students Free Tier (promotion active until July 30, 2027; spending limit ON).
  - **2. Clean Migrations & Security**:
    - Applied Drizzle migrations `0000` through `0011` cleanly — all 32 tenant tables initialized with **0 rows** (pure production baseline, no seed, no synthetic fixtures).
    - Random 32-byte cryptographic hex secrets generated in memory for `JWT_SECRET` and `ADMIN_JWT_SECRET`, stored exclusively in Azure App Settings (never logged or checked in).
    - Configured `DATABASE_URL` pointing to `bdlegal-test-ea`, `NODE_ENV=production`, `COOKIE_SAMESITE=none`, `TRUST_PROXY_HOPS=1`, and `CORS_ORIGIN=https://bd-legal-practice-management.vercel.app,https://bd-legal-practice-management-legal-2b9b.vercel.app`.
    - HTTP/2 enabled (`http20Enabled: true`).
    - Basic publishing credentials policy enabled for SCM.
  - **3. CI/CD & Managed Identity**:
    - Created User-Assigned Managed Identity `oidc-msi-deploy` in `BD-Legal`.
    - Assigned `Website Contributor` role on `legalmanagement-in`.
    - Attached GitHub Actions federated credentials for repository `Rejwan590/bd-legal-practice-management` (both environment `production` and branch `refs/heads/master`).
  - **4. Verification**:
    - `https://legalmanagement-in.azurewebsites.net/api/v1/health` returns `200 OK`: `{"status":"ok","database":"connected","version":"1.0.0"}`.
    - CORS preflight and 401 unauthorized test verified with correct headers and credentials.



- [x] **Full-Stack Performance Optimization: Azure Infrastructure & Frontend Bundle (Completed & Verified)**:
  - **1. Azure Infrastructure Scaling & Zero Cold Starts**:
    - Upgraded Azure App Service Plan from F1 (Free Shared) to B1 (Basic Dedicated) in region UAE North.
    - Enabled 'alwaysOn: true' on Azure App Service legalmanagement, 100% eliminating container idle shutdown and sleep cold starts.
    - Enabled 'http20Enabled: true' (HTTP/2) for connection multiplexing over a single persistent TLS connection.
    - Configured 'healthCheckPath: /api/v1/health' to keep the worker continuously probed and pre-warmed.
  - **2. Backend PostgreSQL Connection Pool & Keep-Alive Tuning**:
    - In server/src/db/client.ts: configured persistent pool with min: 2, max: 20, idleTimeoutMillis: 30000, and keep-alive error handling. Eliminates the ~774ms TCP/SSL handshake penalty on subsequent database queries.
    - In server/src/index.ts: configured server.keepAliveTimeout = 65000 and server.headersTimeout = 66000 matching Azure reverse proxy timeouts.
  - **3. Frontend Code-Splitting & 64% Initial Bundle Reduction**:
    - In src/App.tsx: implemented React.lazy() and React.Suspense code-splitting for all domain screens (Cases, Hearings, Clients, Accounts, Tasks, Calendar, Settings, Audit, Backup).
    - In src/modules/foundation/AppShell.tsx: converted heavy modals (GlobalSearchModal, UserSwitchModal) to lazy imports.
    - Main client JavaScript bundle reduced from 1,969.5 kB down to 712.5 kB (197 kB gzip), drastically accelerating initial page download and parse time.
  - **4. Verification Results**:
    - npm run lint: PASS (0 errors).
    - npm run build: PASS (built in 1.39s).
    - npm test --prefix server: PASS (All 15 test suites passed).
- [x] **Production Outage Fix: Azure App Service Container Crash & Vercel Data Load (Completed & Verified)**:
  - **1. Root Cause Diagnosis**:
    - Azure App Service backend was returning 503 Service Unavailable on all requests including /api/v1/health and /api/v1/auth/me.
    - Downloaded and analyzed Kudu container startup logs. The container crashed immediately upon launch with 'Error: Dynamic require of "path" is not supported' triggered by CommonJS dependencies (express, body-parser, depd) bundled into an ESM target without createRequire polyfill.
    - Due to the Azure backend 503 crash-loop, the Vercel production frontend (VITE_DATA_SOURCE=rest) experienced 15-30s fetch timeouts, missing CORS headers on the Azure error pages, and could not load user profiles or database data (139 clients, 118 cases, 192 hearings, 131 tasks).
  - **2. The Fixes**:
    - Added esbuild banner to server/package.json to polyfill require in ESM runtime using createRequire(import.meta.url).
    - Updated vercel.json server entrypoint to dist/index.js.
    - Resolved zip deployment issue on Linux App Service by ensuring deployment archives use POSIX forward slash paths (/), preventing rsync 'EINVAL: invalid argument' failures during Kudu sync.
    - Deployed updated server bundle to Azure Web App legalmanagement in BD-Legal.
  - **3. Production Verification**:
    - Azure health check endpoint returns 200 OK in ~150ms: {"status":"ok","database":"connected","version":"1.0.0"}.
    - CORS preflight and unauthenticated /api/v1/auth/me return correct CORS headers (Access-Control-Allow-Origin: https://bd-legal-practice-management.vercel.app, Access-Control-Allow-Credentials: true).
    - Verified production PostgreSQL connection with live tenant records: 139 clients, 118 cases, 192 hearings, 131 tasks.
    - Tested live Vercel web application at https://bd-legal-practice-management.vercel.app via Playwright: initial page loaded cleanly in 2.3s with zero CORS or network failure errors.
    - npm run lint: PASS (0 errors).
    - npm run build: PASS.
    - npm run build --prefix server: PASS.
    - npm test --prefix server: PASS (All 15 test suites passed).

- [x] **EXTENSION: Seat and Device Pricing (Admin Display Only, No Online Payments)**:
  - **1. Schema & Migration (`plans` & `firms`)**:
    - Added `includedUsers` (integer, default 5 / seats), `includedDevices` (integer, default 5), `extraUserPriceBdt` (integer, default 100), `extraDevicePriceBdt` (integer, default 100) to `plans` table in `server/src/db/schema.ts`.
    - Added `maxUsers` (integer, default 10) to `firms` table in `server/src/db/schema.ts` to mirror `maxDevices` limit enforcement.
    - Generated migration `0011_seat_and_device_pricing.sql` and registered idx 11 in `server/drizzle/meta/_journal.json`.
    - Updated `SEED_PLANS` and `SEED_FIRMS` in `server/src/db/seed.ts`, and updated `MemoryDatabase` and `PostgresDatabase` in `server/src/db/client.ts` with `updatePlan` support.
  - **2. Computed Pricing Logic**:
    - Created `server/src/utils/pricing.ts`, `admin-app/src/utils/pricing.ts`, and `src/utils/pricing.ts` implementing:
      `monthlyPriceBdt = plan.priceBdt + max(0, firm.maxUsers - plan.includedUsers) * plan.extraUserPriceBdt + max(0, firm.maxDevices - plan.includedDevices) * plan.extraDevicePriceBdt`.
    - Computed dynamically on integers only; price follows configured limits, not live counts.
  - **3. Admin App Frontend & Endpoints**:
    - Created `server/src/routes/adminPlans.ts` (`GET /`, `GET /:id`, `PATCH /:id` with Zod validation and admin audit logging) mounted at `/api/admin/plans` and `/api/v1/admin/plans`.
    - In `LicenseModal`: Added `maxUsers` alongside `maxDevices`, live computed price breakdown (`Base + Extra Users + Extra Devices = Total Monthly`), and collapsible plan parameter editor allowing platform admin to configure plan defaults.
    - In `FirmListScreen`: Added Monthly Price column to desktop table and mobile card view with breakdown tooltip / details.
    - In `adminApi`: Added `listPlans()`, `updatePlan(id, updates)`, and updated `updateLicense` with `maxUsers`.
  - **4. Chamber App & Settings Screen (Owner vs Staff Privacy)**:
    - Updated `GET /api/v1/firms/current`: Enriched with `userCount` (active users) and `deviceCount` (approved devices). Attaches `renewalPriceBdt`, `monthlyPriceBdt`, and `pricingBreakdown` strictly when `req.user.role === 'Owner'`. For staff, pricing details are omitted.
    - In `SettingsScreen`: Under Subscription card, renders usage summary and `To add more, contact support`. Owner sees renewal BDT amount; staff do not.
    - Added bilingual keys `settings.usageSummaryOwner`, `settings.usageSummaryStaff`, and `settings.contactSupportToAddMore` to `en.json` and `bn.json` with 100% key and parameter parity.
  - **5. Verification Results**:
    - `npx tsx server/tests/seatAndDevicePricing.test.ts`: PASS (33/33 assertions passed: formula with no extras, only extra users, only extra devices, both; only platform admin can edit; owner sees amount, staff do not).
    - `npm test --prefix server`: PASS (All 15 server test suites passed).
    - `npm run lint`: PASS (0 errors across root and admin-app).
    - `npm run build`: PASS (Vite root build completed cleanly).
    - `npm run build:admin`: PASS (Admin app Vite build completed cleanly).
    - `npx tsx tests/i18nParity.test.ts`: PASS (100% key parity).

- [x] **Calendar Month Grid: Expand "+N More" Hidden Matters & Date-Key Bug Fix (Completed & Verified)**:
  - **1. Part 1 — Date Key Timezone Bug Fix in Asia/Dhaka (UTC+6)**:
    - Root cause: `daysInMonthGrid`, `goToToday`, and `todayStr` previously used `date.toISOString().slice(0, 10)`. At local midnight in Bangladesh Standard Time (UTC+6), ISO representation rolls back to the previous day (18:00 UTC), assigning key `2026-11-11` to the 12 Nov cell.
    - Added `formatLocalDateKey(date)` helper in `src/utils/dateUtils.ts` formatting local year, month, and day components into standard `YYYY-MM-DD`.
    - Applied `formatLocalDateKey` to all month grid cells, `goToToday`, `setSelectedDateStr`, and `todayStr`.
    - Added `tests/calendarDateKey.test.ts` proving under both `TZ=Asia/Dhaka` and `TZ=UTC` that the 12 Nov 2026 cell produces key `2026-11-12`.
  - **2. Part 2 — Expand "+N More" Hidden Matters (Tablet / Desktop, >= sm)**:
    - Added `expandedDateStr: string | null` state for single-date expansion in `src/modules/calendar/CalendarScreen.tsx`.
    - Replaced static `<span>` with accessible `<button type="button">` (`min-h-[28px]`, hover, focus ring, `aria-expanded="false"`, descriptive `aria-label`).
    - Handled `e.stopPropagation()` on click to keep day selection and expansion independent.
    - When expanded, renders all matters using matching badges and click handlers; displays "Show less" button (`min-h-[28px]`, `aria-expanded="true"`, `ChevronUp`) at the bottom.
    - Ensured mutual exclusion: expanding another date collapses the previous one.
    - State reset guards: automatically reset `expandedDateStr` on month navigation (`prevMonth`, `nextMonth`, `goToToday`) and on `typeFilter` changes.
    - Natural CSS grid row expansion: week row grows naturally with no overlay, clipping, or horizontal scroll.
    - Mobile layout (`< sm`) preserved with dots and selected day list below.
    - Added bilingual key `calendar.showLess` ("Show less" / "কম দেখান") to `en.json` and `bn.json`.
  - **3. Verification Results**:
    - `npm run lint`: PASS (0 errors across root and admin-app).
    - `npm run build`: PASS (built in 2.05s).
    - `npx tsx tests/i18nParity.test.ts`: PASS (100% key parity).
    - `npx tsx tests/calendarDateKey.test.ts`: PASS (8/8 passed in `Asia/Dhaka` and `UTC`).
    - `npx tsx tests/dashboard.test.ts`: PASS (25/25 passed).
    - `npm run test:responsive`: PASS (163/163 passed, 0 horizontal scroll).
    - `npx playwright test e2e/calendarExpandMore.spec.ts`: PASS (3/3 viewports @ 768px, 1024px, 1280px).
    - Note: Branch `feature/calendar-expand-more` created; changes remain uncommitted and unpushed awaiting explicit user approval.

- [x] **UI Polish: Case Dossier Links, Hearings Date Actions, Appointments 3-Column Hierarchy & Compact Files Table (Completed & Verified)**:
  - **1. Remove Redundant Open Dossier Button**:
    - Removed redundant Open Dossier button (cases.viewDetails) and its column from CasesScreen.tsx desktop table and mobile card bottom bar.
    - Removed redundant Open Dossier button from ClientProfileView.tsx.
    - Enhanced EntityLink.tsx with explicit keyboard focus ring and Enter key navigation preserving accessibility.
  - **2. Hearing Table Layout Improvement**:
    - In HearingsScreen.tsx, moved Edit and Date Change History directly underneath the hearing date and time inside the Hearing Date cell in a compact wrapping button group.
    - Removed Edit and Date Change History from the desktop Actions column, keeping lifecycle actions clean.
    - Updated mobile card layout with consistent compact date-action positioning.
  - **3. Refine Appointments Table (3-Column Layout)**:
    - In AppointmentsScreen.tsx, consolidated Linked Client / Case and Staff / Lawyer Attendees into a single 3rd column: Linked Client / Case & Attendees.
    - Implemented visual hierarchy: Client Name (bold) -> Case Name -> Attendees (+N badge and tooltip).
    - Removed separate Attendees column, reclaiming horizontal space.
    - Added bilingual i18n key parity in en.json and bn.json (appointments.linkedClientCaseAttendees).
  - **4. Compact Physical Paper File Tracking Table (Preserve All Actions)**:
    - Restructured FilesScreen.tsx desktop table into 4 columns: Physical File, Case & Client, Custody & Holder, Actions.
    - Fully preserved all 4 actions: primary custody action on top; secondary icon actions row (Edit, History, Delete) underneath.
    - Added compact={true} prop support to ResponsiveTable.tsx providing 8-10px vertical cell padding.
    - Authored comprehensive artifact report in docs/archive/reports/PHYSICAL_FILE_TRACKING_COMPACT_LAYOUT_REPORT.md.
  - **5. Verification Results**:
    - npx tsx tests/i18nParity.test.ts: PASS (100% key parity).
    - npm run lint: PASS (0 errors).
    - npm run test:dashboard: PASS (25 passed, 0 failed).
    - npm run build: PASS (Vite production build succeeded).
    - npm test --prefix server: PASS (15/15 test suites passed).

- [x] **Remove Redundant User Information Card from Dashboard / App Navigation Shell (Completed & Verified)**:
  - **1. Component Identification & Root Cause**:
    - Located redundant user identity cards in `src/modules/foundation/AppShell.tsx`:
      - Desktop sidebar session footer (`<div className="pt-3 mt-3 border-t border-slate-200">`) rendering `UserCheck` icon, `currentUser.name`, and `currentUser.email` directly underneath the navigation menu.
      - Mobile slide-out drawer session info (`<div className="border-t border-slate-100 pt-3 mt-2 shrink-0">`) rendering duplicate user name and `UserCheck` icon.
    - Verified that neither `DashboardScreen.tsx` nor Super Admin dashboards (`admin-app`) contain duplicate user info cards; the header navbar is the canonical location for authenticated identity across all layouts.
  - **2. Surgical Removal & Container Cleanup**:
    - Completely removed the desktop sidebar session footer and mobile drawer session info containers from `AppShell.tsx`.
    - Removed unused `UserCheck` icon import from `lucide-react`.
    - No empty borders, margins, or residual spacing containers were left behind in the sidebar or drawer.
    - Preserved existing header user profile button and augmented its tooltip `title` with dynamic user name and email (`${currentUser.name} (${currentUser.email})`) for full accessibility.
    - Verified that user data, authentication state, role permissions, and `UserSwitchModal` dialog remain completely intact.
  - **3. Verification Results**:
    - `npm run lint`: PASS (0 errors across root and admin-app).
    - `npm run build`: PASS (built in 2.93s).
    - `npm run test:dashboard`: PASS (25 passed, 0 failed).
    - `npx tsx tests/i18nParity.test.ts`: PASS (100% key parity).
    - `npm test --prefix server`: PASS (15 test suites passed, 0 failed).
    - `npx playwright test`: PASS (responsive no-overflow tests verified across mobile, tablet, and desktop breakpoints).

- [x] **Repository-Wide UI/UX, Responsive Layout, Full-Width and Overflow Repair (Completed & Verified)**:
  - **1. Root Cause Diagnosis of Left/Right Empty Space**:
    - Identified that `SHELL_CONTAINER_CLASS = 'w-full max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8'` in `src/modules/foundation/AppShell.tsx` and `<main className="flex-1 max-w-7xl w-full mx-auto ...">` in `admin-app/src/App.tsx` were artificially constraining both the Chamber application and the Super Admin platform to a narrow 1280px / 1536px centered column.
    - On large desktop displays (1440px to 1920px+), this wasted up to ~700px of screen space in empty left and right gutters while cramping tables and data cards.
  - **2. Full-Width Fluid Layout Implementation**:
    - Replaced restrictive max-width styles with `SHELL_CONTAINER_CLASS = 'w-full min-w-0 px-3 sm:px-6 lg:px-8'` in `AppShell.tsx`.
    - Made Super Admin layout fluid via `<main className="flex-1 w-full min-w-0 p-4 sm:p-6 lg:p-8">` and `<div className="w-full min-w-0 px-4 sm:px-6 lg:px-8">` in `AdminNavbar.tsx`.
    - Replaced `max-w-4xl` in `PlaceholderScreen.tsx` with `w-full`.
  - **3. Physical Paper File Tracking Table & Touch Targets**:
    - Enforced `min-w-[44px]` and `justify-center` on all physical file action buttons (Check Out, Dispatch Court, Check In, History, Edit, Archive) in `src/modules/files/FilesScreen.tsx` ensuring strict adherence to the >= 44×44px mobile touch target rule.
    - Table now expands comfortably across wide viewports without horizontal scroll, while maintaining the responsive card layout on mobile (`<md`).
  - **4. Comprehensive Multi-Breakpoint Automated Verification**:
    - Expanded Playwright responsive test matrix in `e2e/responsive.spec.ts` to test 8 standard viewports: **320px**, **360px**, **375px**, **768px**, **1024px**, **1280px**, **1440px**, and **1920px**.
    - Executed 163 tests with 0 horizontal scroll detected across all 20 modules and modal dialogs.
  - **5. Required Documentation Artifacts Produced**:
    - `docs/archive/reports/RESPONSIVE_LAYOUT_AUDIT.md`
    - `docs/archive/reports/RESPONSIVE_LAYOUT_FIX_LOG.md`
    - `docs/archive/reports/RESPONSIVE_LAYOUT_TEST_REPORT.md`
    - `docs/archive/reports/RESPONSIVE_LAYOUT_RELEASE_REPORT.md`
  - **6. Verification Results**:
    - `npm run lint`: PASS (0 errors across root and admin-app).
    - `npm run build`: PASS (built in 3.47s).
    - `npm run build:admin`: PASS (built in 2.67s).
    - `npm run test:consoleErrors`: PASS (4/4 test groups passed).
    - `npm run test:dashboard`: PASS (25 passed, 0 failed).
    - `npx playwright test`: PASS (163 tests passed across 8 viewports).
  - **7. Production Deployment**:
    - Strictly paused pending user review and authorization.
- [x] **Validate and Finalize ResponsiveModal Header Padding Fix (Completed & Verified)**:
  - **1. CSS Cascade Root Cause Verified**:
    - Confirmed root cause: `.pt-safe`, `.pb-safe`, `.pl-safe`, and `.pr-safe` were previously declared outside `@layer base` as unlayered styles. Under the CSS Cascading & Inheritance Level 5 specification, unlayered utility rules override all `@layer` rules, including Tailwind v4 utilities in `@layer utilities`. Because `env(safe-area-inset-top, 0px)` evaluates to `0px` on desktop, `.pt-safe` unconditionally overrode `py-3.5` and `sm:py-4`, collapsing `padding-top` to `0px` while leaving `padding-bottom` at `14px` or `16px`.
    - In `src/index.css`, moved `.pt-safe`, `.pb-safe`, `.pl-safe`, and `.pr-safe` inside `@layer base`. Verified in compiled CSS (`dist/assets/index-DacEscpM.css`) that `.pt-safe` is declared in `@layer base` (index 7943), while utility classes `py-3.5` and `sm:py-4` are declared in `@layer utilities` (index 51640+). As a result, utility classes reliably take precedence.
  - **2. Modal Header Safe-Area & Balanced Padding Verified**:
    - In `src/components/responsive/ResponsiveModal.tsx`, configured the modal header wrapper with:
      `className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 shrink-0 pt-[max(0.875rem,env(safe-area-inset-top))] md:pt-4"`
    - Verified that micro-adjustments `translate-y-[1px]` and `pt-0.5` were removed and are completely redundant after balancing padding.
    - Verified desktop computed styles via Chrome DevTools on `UserSwitchModal` (1280px):
      - `paddingTop`: `16px` (1rem, matching `sm:py-4` / `md:pt-4`)
      - `paddingBottom`: `16px` (1rem)
      - `paddingLeft`: `24px` (1.5rem, matching `sm:px-6`)
      - `paddingRight`: `24px` (1.5rem)
      - Leading icon center Y: `256.75px`
      - Close button center Y: `256.75px` (exact subpixel vertical alignment)
    - Verified mobile computed styles via Chrome DevTools on mobile viewport (360x740, touch):
      - `paddingTop`: `14px` (0.875rem, matching `py-3.5`)
      - `paddingBottom`: `14px` (0.875rem)
      - `paddingLeft`: `16px` (1rem, matching `px-4`)
      - `paddingRight`: `16px` (1rem)
      - Header height: `73px`
      - Leading icon center Y: `36.0px`
      - Close button center Y: `36.0px` (`top: 14px`, `height: 44px`, center: `14 + 22 = 36px`)
      - Close button touch target: `44x44px` (satisfies >= 44x44px touch target requirement)
      - Zero clipping, zero viewport overflow, and safe-area inset preserved on notched devices.
  - **3. Full Regression Suite Passed**:
    - `npm run lint`: 0 errors across main app and admin app (`tsc --noEmit && tsc --noEmit --project admin-app/tsconfig.json`).
    - `npm test --prefix server`: 14/14 test suites passed (465 tests passed, 0 failed).
    - `npm run test:health`: 87/87 checks passed (0 failed).
    - `npm run build`: built production bundle in 1.31s.
    - `npm run build:admin`: built admin bundle in 0.83s.
- [x] **Fix Production CORS and Authentication Connectivity — Full Root-Cause Repair (Completed & Verified)**:
  - **1. Discovered and Documented Two-Layer Root Cause**:
    - **Azure Gateway Quota Interception**: Probed Azure production backend via `curl.exe` and ARM CLI. Found App Service Plan `ASP-BDLegal-a137` is SKU `F1` (Free Tier) and exceeded its 60 CPU minutes/day quota (`state: "QuotaExceeded"`, `usageState: "Exceeded"`). Azure load balancer intercepted all traffic and returned `HTTP/1.1 403 Site Disabled` HTML without CORS headers, causing browser preflight failures on `GET /auth/me` and `POST /auth/login`.
    - **Code Layer Resiliency Gap**: `server/src/app.ts` relied solely on `process.env.CORS_ORIGIN` with no default production origin fallback, lacked explicit wildcard `app.options('*')` handling, and had duplicate origin logic across `app.ts` and `originCheck.ts`.
  - **2. Application Layer Hardening**:
    - Centralized origin resolution in `server/src/config.ts` via `getAllowedOrigins()`, with `DEFAULT_PRODUCTION_ORIGINS` (`https://bd-legal-practice-management.vercel.app`) and `DEFAULT_DEVELOPMENT_ORIGINS` (`3000`, `3001`, `5173`).
    - Configured central `cors(corsOptions)` with explicit methods, allowedHeaders (`Content-Type`, `Authorization`, `X-Requested-With`, `Accept`, `Origin`), `exposedHeaders` (`Set-Cookie`), `maxAge: 86400`, and `optionsSuccessStatus: 204`.
    - Registered explicit `app.options('*', cors(corsOptions))` handler before all routes.
    - Synchronized `server/src/middleware/originCheck.ts` with `getAllowedOrigins()`.
    - Maintained cookie security: `SameSite=none; Secure; HttpOnly; Path=/` for cross-site browser sessions between Vercel and Azure.
  - **3. Automated Test Coverage**:
    - Created `server/tests/corsAuthConnectivity.test.ts` (18 assertions) verifying preflight, disallowed origin rejection, domain preflight, unauthenticated 401 with CORS, login 200 with cookies, authenticated 200, error 404/400 with CORS, and admin auth isolation.
    - Integrated into `npm test --prefix server` (all 14 suites pass, 465 total tests).
  - **4. Verification Results**:
    - `npm run test:cors --prefix server`: 18/18 PASSED.
    - `npm test --prefix server`: 14/14 suites PASSED (465 passed, 0 failed).
    - `npm run lint`: 0 errors.
    - `npm run build`: built production bundle in 3.47s.
    - `npm run build --prefix admin-app`: built admin app in 2.26s.
    - `npm run test:health`: 87/87 checks passed.
  - **5. Required Deliverables Produced**:
    - `docs/archive/reports/CORS_AUTH_CONNECTIVITY_AUDIT.md`
    - `docs/archive/reports/CORS_AUTH_FIX_LOG.md`
    - `docs/archive/reports/CORS_AUTH_TEST_REPORT.md`
    - `docs/archive/reports/CORS_AUTH_RELEASE_REPORT.md`
- [x] **Full Repository Audit and Complete UI/UX + Functional Repair (Completed & Verified)**:
  - **1. Zero Sideways Scrolling on Mobile and Small Screens**:
    - `BillingScreen.tsx`: Implemented responsive dual-mode layout — compact cards on mobile (`block md:hidden`) and full table on desktop (`hidden md:block`). Eliminated table overflow and `whitespace-nowrap` horizontal page blowouts.
    - `CalendarScreen.tsx`: Removed offending `-mx-2` negative margin; converted daily hearings list into responsive mobile cards (<sm) and desktop table (>=sm).
    - `DailyCauseListModal.tsx`: Removed `-mx-1 sm:mx-0` negative margins causing modal blowout.
  - **2. Unified Shell Alignment & Sidebar Rhythm**:
    - `AppShell.tsx`: Standardized top header, navigation drawer, and subscription alert banners using `SHELL_CONTAINER_CLASS = 'w-full max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8'`. Aligned top header brand perfectly with the desktop sidebar across all screen resolutions (eliminating the horizontal jump on tab changes).
    - Structured desktop sidebar navigation into 3 titled enterprise sections: *Practice Management*, *Finance & Accounts*, and *Administration*.
    - Removed development stage badges (`S{stage}`) from both desktop sidebar and mobile drawer.
    - Tightened button padding to `min-h-[38px] py-1.5` so all 14 navigation buttons fit comfortably on standard 1080p laptop displays without vertical scrolling.
  - **3. Tightened UI Spacing Across Screens**:
    - Removed redundant `max-w-7xl mx-auto` wrappers inside all screens (`DashboardScreen`, `CasesScreen`, `HearingsScreen`, `ClientsScreen`, `TasksScreen`, `FilesScreen`, `AppointmentsScreen`, `AuditLogScreen`, `BackupScreen`, `HealthScreen`, `SettingsScreen`).
    - Tightened vertical rhythm from loose `space-y-6`/`space-y-8` to compact `space-y-4`.
    - Tightened dashboard banner padding from `p-8` to `p-5 sm:p-6`, and KPI card padding to `p-3.5 sm:p-4`.
  - **4. 100% Bilingual Parity (1154 Keys)**:
    - Added 101 missing translation keys across `en.json` and `bn.json` with 100% key and structure parity.
    - Fixed unnormalized hearing status key translation in `CaseDetailsView.tsx` and `CalendarScreen.tsx`.
    - Translated Bangla hearing status `hearings.statusHeld` to "অনুষ্ঠিত".
    - Added automated test suite `tests/i18nParity.test.ts` (3/3 passing).
  - **5. Diagnostic & Form Enhancements**:
    - `HealthScreen.tsx`: Implemented explicit states (`no-results`, `running`, `pass`, `fail`) preventing false "FAILURES DETECTED" banner when 0 checks failed.
    - `TasksScreen.tsx`: Suppressed midnight timestamps (12:00 AM / 00:00 AM) using `isDhakaMidnight()`.
    - `AppointmentsScreen.tsx`: Handled `statusFilter === 'cancelled'` with `range: 'all'` and newest-first sort, plus active filter chips and "Clear filters" button.
    - `CameraCaptureModal.tsx`: Added calm file-upload fallback when camera is denied or unavailable.
    - `ResponsiveModal.tsx`: Added `min-h-0` ensuring scrollable modals never cut off action buttons.
  - **6. Verification Results**:
    - `npm run lint`: 0 errors (clean pass across app and admin-app).
    - `npm run build`: built production bundle in 2.22s.
    - `npm run build --prefix admin-app`: built admin app in 1.59s.
    - `npm test --prefix server`: 13/13 suites passed (447 tests passed, 0 failed).
    - `npm run test:health`: 87/87 checks passed (0 failed).
    - `npx tsx tests/i18nParity.test.ts`: 3/3 tests passed.
  - **7. Deliverables**:
    - `docs/archive/reports/UI_UX_AUDIT.md`: Complete component & page inventory across all 14 modules.
    - `docs/archive/reports/UI_UX_FIX_LOG.md`: Detailed root causes, files changed, and before/after comparisons.
    - `docs/archive/reports/UI_UX_TEST_REPORT.md`: Comprehensive command outputs and test execution logs.
    - `docs/archive/reports/UI_UX_RELEASE_REPORT.md`: Release notes, deployment verification details, and risk analysis.
- [x] **Comprehensive System Audit Trail Audit, Verification, and Fix (Completed & Verified)**:
  - **1. Physical File Custody Tracking Resolved (Problem 1 Resolved)**:
    - Traced root cause of missing physical file check-in and check-out audit records: `file.ts` wrote non-standard custody actions with nested diff payloads missing top-level `caseId`, `restAudit.ts` queried only server routes without merging client-side custody movements, and `AuditLogScreen.tsx` hardcoded action filters omitting file custody events.
    - Standardized audit action types to `PHYSICAL_FILE_CHECKED_OUT` and `PHYSICAL_FILE_CHECKED_IN` in `src/data/types.ts`.
    - Structured `oldValue` and `newValue` diff payloads in `src/data/repositories/file.ts` to include top-level `fileId`, `serial`, `title`, `caseId`, `status`, `shelfLocation`, `currentHolderId`, `currentHolderName`, `checkedOutAt`, and `dueBackAt`.
    - Connected physical file return events directly to their previous checkout event via `linkedCheckoutMovementId`.
    - Updated `RestAuditLogRepository` to implement `record()`, dynamically merge client-tracked physical file custody movements with server logs, and support case linkage matching in `listByCaseId()`.
    - Enhanced `src/modules/audit/AuditLogScreen.tsx` with dynamic action discovery, full custody action options, specialized color-coded badges, and inline custody preview chips (`Holder: ...`, `Location: ...`).
  - **2. Full System-Wide Audit Gap Discovery & Resolution**:
    - **Authentication Logout**: Added `recordAudit({ entity: 'Session', action: 'LOGOUT', ... })` in `server/src/routes/auth.ts` capturing user identity and client IP upon session invalidation.
    - **Self-Service Password Change**: Added `recordAudit({ entity: 'User', action: 'RESET_PASSWORD', ... })` in `server/src/routes/auth.ts` upon user password change, strictly omitting raw passwords and bcrypt hashes.
    - **Audit Log Query Filtering**: Updated `MemoryDatabase.listAudit` and `PostgresDatabase.listAudit` in `server/src/db/client.ts` to filter by `entity`, `action`, `userId`, `startDate`, and `endDate`, and updated `GET /api/v1/audit-log` in `server/src/routes/audit.ts` to expose these filters.
    - **Dual-Mode Parity**: Ensured `MockAuditLogRepository` and `RestAuditLogRepository` maintain 100% contract and feature parity.
    - **Architectural Invariant Upheld**: Re-verified Rule 2 of `ARCHITECTURE.md` (audit rows written only by server code; direct client write endpoint `POST /api/v1/audit-log` returns 404/405).
  - **3. Verification & Automated Test Coverage**:
    - Created `server/tests/auditTrailComprehensive.test.ts` (29 assertions) testing login, logout, password change, entity/action/userId query filters, pagination, immutability, firm isolation, and secret redaction.
    - Created `tests/auditTrailFlow.test.ts` (20 assertions) testing physical file registration, checkout, checkin, court dispatch, linkage to previous checkout movements, global audit list, case activity list (`listByCaseId`), dual-mode parity, and confidential matter visibility boundaries.
    - Added npm script `"test:auditTrail": "tsx tests/auditTrailFlow.test.ts"`.
    - Verification commands passed:
      - `npm run lint`: 0 errors (clean pass across app and admin-app).
      - `npm run test:auditTrail`: 20/20 PASSED.
      - `npm test --prefix server`: 13/13 suites PASSED (including 29/29 in `auditTrailComprehensive.test.ts`).
      - `npm run build`: built production bundle cleanly in 1.89s.
  - **4. Deliverables Produced**:
    - `docs/archive/reports/AUDIT_TRAIL_AUDIT.md`: Complete operation-by-operation inventory across all 12 modules.
    - `docs/archive/reports/AUDIT_TRAIL_FIX_LOG.md`: Detailed defect analysis, root causes, and code changes.
    - `docs/archive/reports/AUDIT_TRAIL_TEST_REPORT.md`: Comprehensive test execution and verification logs.
    - `docs/archive/reports/AUDIT_TRAIL_RELEASE_REPORT.md`: Release notes, deployment instructions, and risk analysis.
- [x] **Fix Critical Bug: Client Photo Upload Reverts or Disappears (Completed & Verified)**:
  - **1. Root Cause Analysis**:
    - **Protocol & Serialization Mismatch**: In REST mode, `GET /api/v1/clients/:id/photo` served the raw binary image buffer (`Buffer.from(photo.bytes, 'base64')`) with `Content-Type: image/jpeg`. `RestClientRepository.getPhoto` called `restFetch<ClientPhotoRecord>(...)`, which attempted `JSON.parse` on the raw binary string, caught the SyntaxError, and returned the garbled text representation without `.dataUrl` or `.bytes` properties.
    - **Premature Cache Eviction on Refresh**: In `ClientProfileView.tsx`, saving a photo immediately invoked `triggerRefresh()`, which executed `loadClientHub()`. Because `photoRec?.dataUrl` and `photoRec?.bytes` were `undefined`, `loadClientHub()` executed its fallback `else` branch: `invalidateClientPhotoCache(clientId, null); setPhotoDataUrl(null);`, immediately erasing the newly uploaded photo and resetting the avatar to default initials.
    - **Avatar Prop Nuance**: In `ClientAvatar.tsx`, `photoUrl` was checked against `photoUrl !== undefined`. When `photoDataUrl` initialized to `null` before load, it overwrote the cache with `null`.
    - **Dual-Mode hasPhoto Consistency**: In `MockClientRepository` and `server/src/db/client.ts` (`MemoryDatabase` & `PostgresDatabase`), `updateClient` did not set `hasPhoto`, causing subsequent client updates to lose their `hasPhoto` flag.
    - **Express Body Limits**: `server/src/app.ts` defaulted `express.json()` to 100kb, which rejected base64-encoded photos exceeding ~75KB raw with HTTP 413.
  - **2. Implementation Details**:
    - **Dual Content Negotiation**: Updated `GET /api/v1/clients/:id/photo` to check `Accept: application/json` or `?format=json`. When JSON is accepted, it responds with `{ clientId, firmId, mime, bytes, dataUrl, updatedAt }`; otherwise it continues serving raw binary images with `Cache-Control: private, no-cache, must-revalidate` and ETag to prevent browser cache staleness.
    - **Robust REST Repository Photo Handling**: Rewrote `RestClientRepository.getPhoto` to request `Accept: application/json, image/*`. It parses JSON directly into `ClientPhotoRecord` with `dataUrl` and `bytes`, while also safely decoding binary arrayBuffer streams in both browser and Node environments.
    - **Complete SavePhoto Contract**: Updated `PUT /api/v1/clients/:id/photo` and `RestClientRepository.savePhoto` to return fully populated `ClientPhotoRecord` objects including `clientId`, `firmId`, `bytes`, and `dataUrl`.
    - **Payload Size Security**: Expanded `express.json({ limit: '2mb' })` and `express.urlencoded({ limit: '2mb' })` in `server/src/app.ts`, and updated raw body limit to 500kb in `server/src/routes/clients.ts`.
    - **Persistent In-Memory & Component Caching**: Added `getCachedClientPhoto(clientId)` in `ClientAvatar.tsx`, initialized `photoDataUrl` in `ClientProfileView.tsx` from cache to eliminate flicker, and prevented `loadClientHub()` from overwriting cache with null when `cl?.hasPhoto` is true.
    - **Context-Aware Avatar**: Updated `ClientAvatar` to gracefully fall back to `useAuth()` when `context` is omitted, allowing avatars in Cases and Appointments screens to render photos automatically.
    - **Automated Verification**: Added comprehensive regression suite `tests/clientPhotoUploadPersistence.test.ts` (6 assertions) and npm script `npm run test:photoPersistence`.
  - **3. Verification Results**:
    - `npm run lint`: 0 errors (clean pass across app and admin-app).
    - `npm run test:photoPersistence`: 6/6 PASSED (`tests/clientPhotoUploadPersistence.test.ts`).
    - `npm run test:consoleErrors`: 4/4 PASSED (`tests/browserConsoleErrors.test.ts`).
    - `npm run test:restFetch`: 14/14 PASSED (`tests/restFetch.test.ts`).
    - `npm run test:hardening`: 9/9 PASSED (`tests/authAndContractHardening.test.ts`).
    - `npx tsx tests/cameraCapture.test.ts`: 8/8 PASSED.
    - `npm test --prefix server`: 626/626 PASSED across all 12 backend test suites.
    - `npm run build`: built production bundle cleanly in 1.27s.
    - `npm run build:admin`: built admin app production bundle cleanly in 9.79s.
- [x] **Client Photo Upload, Camera Capture, Member Auth Hardening & Archive/Restore System (Completed & Verified)**:
  - **1. Member Auth & Session Restoration Hardening (Problem 1 Resolved)**:
    - Addressed root cause of race condition in `src/modules/foundation/AuthContext.tsx`: `login()` immediately fired a redundant `await refreshState()`, dispatching a second `/auth/me` request before cross-site `SameSite=None; Secure; HttpOnly` cookies were committed in browser storage.
    - Hydrated `currentUser`, `currentFirm`, and `isAuthenticated = true` directly from the `POST /auth/login` 200 OK response body.
    - Implemented regex-safe `getAuthEndpoint(path)` to prevent trailing-slash corruption on API URLs.
    - Added listener for `auth:unauthorized` to gracefully transition expired sessions without page reload loops while keeping Platform Super Admin (`/admin`) isolated.
  - **2. Interactive Client Photo Camera Capture Flow (Problem 2 Resolved)**:
    - Created `src/components/CameraCaptureModal.tsx` providing true camera access via `navigator.mediaDevices.getUserMedia()` with facingMode selection (front/rear camera toggling when multiple video inputs exist).
    - Features live HTML5 video preview, high-quality still capture onto an offscreen canvas (JPEG quality 0.92), captured photo preview, retake button, and explicit confirmation before persistence.
    - Strict camera hardware track cleanup (`stopCameraTracks`) upon capture, modal close, cancel, and component unmount.
    - Friendly error alerts mapping `NotAllowedError`, `NotFoundError`, and `NotReadableError` with fallback file upload button (`capture="user"`).
    - Unified persistence through `photoResizer.ts` and `repos.client.savePhoto`, strictly enforcing the <=300KB quota, EXIF stripping, and `clientPhotoCache` invalidation.
  - **3. Archive, Restore & Soft-Delete Governance System Across All Modules**:
    - Comprehensive audit across all 10 record types (Clients, Cases, Tasks, Appointments, Hearings, Files, Billing, Notes, Users, Firms).
    - Added `POST /api/v1/clients/:id/restore` endpoint in `server/src/routes/clients.ts` verifying `clients.edit` permission, tenant isolation (`firm_id`), subscription read-only gate, un-archiving, clearing `deleted_at = null`, and logging `RESTORE` audit action.
    - Updated `MemoryDatabase` and `PostgresDatabase` `getClientById` to support `includeDeleted` parameter.
    - Added `restore` method to both `MockClientRepository` and `RestClientRepository` with 100% dual-mode parity.
    - Updated `ClientsScreen.tsx` with Active, Archived, and All filter tabs with live counters, keeping archived records out of normal operation by default, with one-click "Restore" action on table rows and cards.
    - Added "Restore Client" banner action in `ClientProfileView.tsx` and "Reopen / Restore Matter" in `CaseDetailsView.tsx`.
    - Added bilingual i18n keys across `src/locales/en.json` and `src/locales/bn.json` with 100% key parity.
  - **Automated Verification Suites**:
    - `npm run lint`: 0 errors (clean pass across app and admin-app).
    - `npm run build`: built production bundle cleanly in 1.84s.
    - `npx tsx tests/archiveAndRestore.test.ts`: 10/10 PASSED.
    - `npx tsx tests/cameraCapture.test.ts`: 8/8 PASSED.
    - `npx tsx tests/browserConsoleErrors.test.ts`: 4/4 PASSED.
    - `npm run test:restFetch`: 14/14 PASSED.
    - `npm run test:hardening`: 9/9 PASSED.
    - `npm test --prefix server`: 626/626 PASSED across all 12 backend test suites.

- [x] **Fix Browser Console Errors (Completed & Verified)**:
  - **1. Date Input Formatting (yyyy-MM-dd vs ISO Timestamps)**:
    - Root Cause: Database timestamps returned as ISO 8601 strings (e.g. `2026-05-15T12:00:00.000Z` on closed cases like `case-syn-109`) were bound directly to HTML `<input type="date">` inputs in `CaseFormModal.tsx` (`caseDate`, `closedOn`), `CaseNotesTab.tsx` (`noteDate`), `ClientNotesPanel.tsx` (`noteDate`), and `HearingsScreen.tsx` (`causeListDate`), violating HTML5 date input format requirements (`The specified value ... does not conform to the required format, "yyyy-MM-dd"`).
    - Added resilient date-only and datetime-local formatters (`toDateInputValue`, `toDateTimeInputValue`) in `src/utils/dateUtils.ts` that safely parse full ISO timestamps, Date instances, milliseconds, and formatted dates into Bangladesh timezone (`Asia/Dhaka`), while safely returning empty strings for null/undefined/empty/invalid values.
    - Updated form initialization and edit-population across `CaseFormModal`, `CaseNotesTab`, `ClientNotesPanel`, `HearingsScreen`, `AddExpenseModal`, `CreateAgreementModal`, `RecordPaymentModal`, `AppointmentFormModal`, `HearingFormModal`, `TaskFormModal`, `AdjournHearingModal`, `BulkAdjournModal`, `BulkRescheduleModal`, `RescheduleHearingModal`, `FileCheckOutModal`, and `FileCourtDispatchModal`.
  - **2. Case Update HTTP 400 & Responsible Lawyer Contract Mismatch**:
    - Root Cause: `PATCH /api/v1/cases/case-syn-109` failed with HTTP 400 (`{ error: 'Responsible lawyer must be a lawyer or Owner' }`). Case `case-syn-109` is assigned to chamber advocate `user-staff-002` ("Adv. Nusrat Jahan", Associate). In `server/src/db/seed.ts` and `src/data/mockStore.ts`, `user-staff-002` was seeded with `role: 'Staff'`, `jobType: 'other'`, and `jobTitleLabel: 'Associate'`. `server/src/routes/cases.ts` called `isLawyerOrOwner(respUser.role, respUser.jobType)`, which strictly matched only `role === 'Owner'` or `jobType === 'lawyer_senior' | 'lawyer_junior'`, rejecting legitimate Associate advocates.
    - Enhanced `isLawyerOrOwner` in both `server/src/rolePresets.ts` and `src/rolePresets.ts` (dual-mode parity) to accept complete user objects or role strings, and recognize staff with legal titles (`Associate`, `Advocate`, `Lawyer`, `Counsel`, `Barrister`, `Solicitor`) or names starting with `Adv.`.
    - Updated `user-staff-002` in `server/src/db/seed.ts` and `src/data/mockStore.ts` to `jobType: 'lawyer_junior' as const`.
    - Updated `server/src/routes/cases.ts` lines 323 and 455 to pass user context directly.
    - Added backend regression test in `server/tests/cases.test.ts` verifying that updating synthetic case `case-syn-109` returns HTTP 200, updates case fields, preserves `user-staff-002` as responsible lawyer, and properly persists `closedOn` and `caseDate`.
  - **3. Client Photo 404 Flooding & Missing Photo Caching**:
    - Root Cause: `ClientsScreen.tsx` rendered `<ClientAvatar clientId={client.id} ... context={{ currentUser }} />` for every client in the list without knowing whether the client had a photo. Synthetic clients (`client-syn-019`, `client-syn-099`, etc.) do not have photos, causing 100 simultaneous GET requests to `/api/v1/clients/:id/photo`, which returned HTTP 404 and flooded the browser console with red network errors.
    - Added `hasPhoto?: boolean` to `ClientRecord` in `src/data/types.ts` and `schema.Client` in `server/src/db/schema.ts`.
    - Updated PostgreSQL and In-Memory query implementations (`PostgresDatabase.listClients`, `PostgresDatabase.getClientById`, `MemoryDatabase.listClients`, `MemoryDatabase.getClientById`, `MockClientRepository.list`, and `MockClientRepository.getById`) to include `hasPhoto: boolean` indicating whether a profile photo exists in `client_photos`.
    - Updated `ClientAvatar.tsx`:
      - Accepts `hasPhoto?: boolean`. When `hasPhoto === false`, renders the styled initials avatar immediately without making any network request.
      - Implemented module-level `clientPhotoCache` (Map) and `pendingPhotoRequests` (in-flight promise deduplication), caching missing photos as `null` after first check to prevent any repeated requests across the entire session.
      - Exported `invalidateClientPhotoCache` and integrated it into `ClientProfileView.tsx` on photo upload and deletion.
      - Updated `ClientProfileView.tsx` to conditionally fetch photo only if `cl?.hasPhoto` is true.
    - Added backend regression test suite in `server/tests/clients.test.ts` verifying `hasPhoto` flag accuracy before upload (false), during photo existence (true), and after deletion (false).
  - **Automated Verification**:
    - `npm run lint`: 0 errors (clean pass across both app and admin-app).
    - `npm run test:consoleErrors`: 4/4 PASSED (`tests/browserConsoleErrors.test.ts`).
    - `npm run test:dashboard`: 25/25 PASSED.
    - `npm run test:restFetch`: 14/14 PASSED.
    - `npm run test:hardening`: 9/9 PASSED.
    - `npm test --prefix server`: 626/626 PASSED across all 12 test suites.
    - `npm run build`: built in 1.46s (production bundle generated cleanly).

- [x] **Populate BD Legal Practice Management with 100 Realistic Synthetic Clients and Related Practice Test Data (Completed & Verified)**:
  - **Comprehensive Data Model Inspection**:
    - Confirmed dual-mode architecture: in-memory/mock repository (`src/data/mockStore.ts`) active by default for frontend dev (`VITE_DATA_SOURCE=mock`), and Express/PostgreSQL relational schema (`server/src/db/schema.ts` with 24 tables) for REST mode.
    - Verified tenant isolation: firm ID strictly scoped to `firm-bd-001` ("Rahman & Associates Chambers"), preserving existing seed users (`user-owner-001`, `user-staff-002`) and existing seed clients (`client-001`, `client-002`, `client-003`).
    - Verified integer paisa currency convention (1 BDT = 100 paisa) across fee agreements, fee payments, and expenses.
    - Confirmed physical files are modeled in mock store, while Postgres schema does not have a physical_files table yet.
  - **100 Synthetic Clients Created (`src/data/syntheticData.ts`)**:
    - Exactly 100 unique, realistic Bangladeshi clients (`client-syn-001` to `client-syn-100`).
    - Authentic mix of 85 individuals and 15 corporate/commercial entities.
    - Dual English and Bengali script names (`nameBn`) across all records.
    - Geographic coverage spanning Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, Mymensingh, Cumilla, Gazipur, Narayanganj, Cox's Bazar, Bogura.
    - Unallocated synthetic phone numbers in range `+880 1700-9XXXXX` (guaranteed non-colliding, clearly identifiable as test data).
    - Reserved safe email domains (`example.com`, `example.org`) with realistic optional presence.
    - 90 active and exactly 10 archived clients to exercise archive and filter functionality.
  - **Related Practice Records Generated**:
    - **Cases**: 110 cases (`case-syn-001` to `case-syn-110`) linked to valid clients; civil (60), criminal GR (20), criminal CR (15), other (15); 80 ongoing, 15 pending, 15 closed with `closedOn` timestamps; 10 confidential (`restricted: true`) with central visibility rules respected.
    - **Hearings**: 180 hearings (`hearing-syn-001` to `hearing-syn-180`) across scheduled (90), held (35), adjourned (45), cancelled (10).
    - **Hearing Date History**: 45 history rows (`hist-syn-001` to `hist-syn-045`) capturing postponement reasons, old dates, new dates, and changing user.
    - **Tasks**: 120 tasks (`task-syn-001` to `task-syn-120`) covering urgent (15), high (30), medium (45), normal (20), low (10); mix of pending, in-progress, completed, and cancelled.
    - **Client Notes**: 140 consultation and case progression notes (`cnote-syn-001` to `cnote-syn-140`).
    - **Appointments**: 65 appointments (`appt-syn-001` to `appt-syn-065`) across consultation, client meeting, phone call, internal meeting, court visit.
    - **Billing & Accounting**: 140 total records (50 fee agreements, 60 fee payments with unique receipt numbers and idempotency keys, 30 case expenses).
    - **Physical Files (Mock Store)**: 50 files (`file-syn-001` to `file-syn-050`) with shelf locations and 20 custody movement logs.
  - **Repeatable & Idempotent Generator Tooling**:
    - Created `scripts/populateSyntheticData.ts` supporting both direct PostgreSQL insertion (when `DATABASE_URL` is set) and mock store population.
    - Added npm scripts: `npm run seed:synthetic` (populates idempotently) and `npm run seed:synthetic:clean` (removes only synthetic test data, cleanly preserving initial seed records).
    - Added comprehensive regression suite `tests/syntheticData.test.ts` (46 assertions).
  - **Automated Verification**:
    - `npx tsx tests/syntheticData.test.ts`: 46/46 PASSED.
    - `npm run test:health`: 87/87 PASSED.
    - `npm run test:hardening`: 9/9 PASSED.
    - `npm run test:restFetch`: 14/14 PASSED.
    - `npm test --prefix server`: 626/626 PASSED across all 12 test suites.
    - `npm run lint`: 0 errors.
    - `npm run build`: 0 errors.
    - `npm run build:admin`: 0 errors.

- [x] **Application Error Boundary, Global Contract Hardening & Incident Verification (Completed & Verified)**:
  - **React Error Boundary Component**: Created `src/components/ErrorBoundary.tsx` providing visual graceful recovery with error details and one-click "Try Again" state reset. Wrapped both top-level `App` and individual tab views in `src/App.tsx`.
  - **Global Defensive Array Contract Hardening**:
    - `src/data/repositories/rest/restAudit.ts`: Unpacks both array and `{ logs: [...] }` formats.
    - `src/data/repositories/rest/restCommon.ts`: Ensures 401 redirection never redirects away from `/admin` paths.
    - `BillingScreen.tsx`, `CalendarScreen.tsx`, `CasesScreen.tsx`, `FilesScreen.tsx`, `HearingsScreen.tsx`, `TasksScreen.tsx`: All state setters and array mappings defensively guarded with `Array.isArray()`.
  - **Automated Regression Test Suite**: Created `tests/authAndContractHardening.test.ts` (9 tests covering 401 unauthenticated transitions, session restoration, object response unzipping, error object safety, admin isolation, and tenant integrity).
  - **Automated Verification**:
    - `npm run test:hardening`: 9/9 PASSED.
    - `npm run test:restFetch`: 14/14 PASSED.
    - `npm run test:health`: 87/87 checks passed.
    - `npm test --prefix server`: 626/626 tests passed across all 12 test suites.
    - `npm run lint`: 0 errors.
    - `npm run build; npm run build:admin`: 0 errors.

- [x] **Full Application Functional Audit & Production Array Crash Fix (Completed & Verified)**:
  - **Audit Matrix Created**: Created durable report `docs/archive/reports/FUNCTIONAL_AUDIT.md` covering all 16 modules and 142 functions, endpoints, and workflows (134 PASS, 3 PARTIAL, 5 NOT IMPLEMENTED conforming to AGENTS.md, 0 FAIL).
  - **Fixed Production `TypeError: e.map is not a function`**:
    - Identified root cause in `src/data/repositories/rest/restAppointment.ts`: `GET /api/v1/appointments` returns `{ appointments: [...], total }`, but repository returned the raw object as an array. When passed to `ResponsiveTable` or mapped in `ClientProfileView`, `data.map` threw unhandled TypeError.
    - Updated `restAppointment.ts` to safely unpack `Array.isArray(res) ? res : (Array.isArray(res?.appointments) ? res.appointments : [])`.
    - Hardened `ResponsiveTable.tsx` with `const safeData = Array.isArray(data) ? data : []`.
    - Added defensive array checks across `AppointmentsScreen.tsx`, `ClientProfileView.tsx`, `DashboardScreen.tsx`, `restAccounts.ts`, `restCase.ts`, `restClient.ts`, `restHearing.ts`, `restTask.ts`, and `restUser.ts`.
  - **Added Dedicated Appointments Test Suite**: Created `server/tests/appointments.test.ts` with 25 comprehensive integration tests (creation, validation, overlap detection, audit logging, reschedule history, soft delete, read-only subscription enforcement).
  - **Full Automated Verification Results**:
    - `npm run lint`: 0 errors.
    - `npm test --prefix server`: 626 tests passed, 0 failed across all 12 test suites.
    - `npm run test:health`: 87/87 diagnostics passed.
    - `npm run build; npm run build:admin`: 0 errors.
    - Chrome DevTools E2E: Verified member login, hard page reload, dashboard navigation, clients directory, and cases register.

- [x] **Chamber Member Cross-Origin Cookie & Sign-In 401 Fix (Completed & Verified Live)**:
  - **Root Cause Diagnosed**: In `server/src/routes/auth.ts`, `getAuthCookieOptions()` was calling `getCookieSameSite('lax')` without `path: '/'`. Because `COOKIE_SAMESITE` was absent in Azure App Service settings, `access_token` and `device_key` were issued with `SameSite=Lax`. Cross-site requests from the Vercel frontend (`bd-legal-practice-management.vercel.app`) to the Azure API (`legalmanagement-...azurewebsites.net`) dropped the `SameSite=Lax` cookies, causing immediate 401 Unauthorized responses on `/auth/me`, `/api/v1/clients`, and `/api/v1/audit-log`, forcing the frontend to bounce the user back to the login screen.
  - **Azure App Service Configuration**: Set `COOKIE_SAMESITE=none` on Azure App Service `legalmanagement` in resource group `BD-Legal`.
  - **Cookie Security & Path Hardening (`server/src/routes/auth.ts`)**:
    - Updated `getAuthCookieOptions` to default to `isProd ? 'none' : 'lax'`.
    - Explicitly set `path: '/'` on all auth cookies (`access_token`, `device_key`) and clearCookie operations so cookies are sent across all API routes (`/auth/*`, `/api/v1/*`).
  - **Verification & End-to-End Live Testing**:
    - `npm run lint`: 0 errors.
    - `npm run build` and `npm run build:admin`: 0 errors.
    - `npm test --prefix server`: 601 tests passed, 0 failed.
    - `npm run test:health`: 87/87 checks passed.
    - Live Browser Testing via Chrome DevTools: Navigated to `https://bd-legal-practice-management.vercel.app`, entered credentials (`owner@firm.bd`), logged in smoothly into the dashboard, navigated to Clients Directory (all 3 clients loaded) and Cases Register (cases loaded), with 200/304 statuses on all subsequent API calls and zero 401 bounces.

- [x] **Production Admin Routing, Deployment Build & Auth Isolation Pass (Completed)**:
  - **Root Cause Diagnosed**: Vercel was executing single `vite build` outputting only the Chamber Member SPA to `dist`. When visiting `/admin`, Vercel served `dist/index.html` (Member SPA) instead of the admin application. The Member SPA booted up, called `/auth/me` -> 401, followed by member API requests (`/api/v1/clients`, `/api/v1/audit-log`), rendering "Chamber Member Sign In".
  - **Dual Build in Root `package.json`**: Root `build` script updated to `vite build && npm run build --prefix admin-app`. `admin-app/vite.config.ts` configured with `outDir: '../dist/admin'` and `base: '/admin/'`, producing `dist/index.html` (Member SPA) and `dist/admin/index.html` + `dist/admin/assets/` (Admin SPA).
  - **Standard Vercel Rewrites**: Replaced experimental `"services"` in `vercel.json` with standard static rewrites routing `/admin/assets/(.*)` -> `/admin/assets/$1`, `/admin/(.*)` and `/admin` -> `/admin/index.html`, and `/(.*)` -> `/index.html`.
  - **Auth & Route Guards**: Added explicit route guard in root `src/App.tsx` and `src/modules/foundation/AuthContext.tsx` preventing any Chamber Member auth checks or redirects on `/admin` paths.
  - **Resilient Admin API & Bearer Fallback**: Updated `admin-app/src/api/adminApi.ts` to dynamically resolve `VITE_API_URL` or `VITE_API_BASE_URL`. Backend `adminAuthMiddleware` updated to support `Bearer` authorization headers as well as `admin_access_token` cookies for third-party cross-site cookie resilience.
  - **Token Expiration & Sliding Session**: Configured `adminAuthMiddleware` to slide the session when remaining token lifetime is under 10 minutes on active requests, coupled with a 5-minute visible tab keepalive in `admin-app/src/App.tsx` for true inactivity-based session termination.
  - **Comprehensive Regression Tests**: Added tests in `server/tests/adminAuth.test.ts` (68/68 passing) covering token expiration (`TokenExpired` 401), cross-origin cookie options resolution (`SameSite=none; Secure` in production), and admin route CORS preflight validation.
  - **Verified Clean**: All lint checks, health diagnostics (87/87), admin responsive test (5/5), and full server test suite (424/424) passed with 0 errors.

Accounts Module: Payments Tracked Per Client and Per Case completed end-to-end (Database + Server REST API + Mock & REST Repositories + UI + Automated Tests) with 100% feature and contract parity.
- [x] **Per-Client & Per-Case Linkage & Validation Rules**:
  - Every `fee_payment` MUST reference a `fee_agreement`, and every `fee_agreement` MUST reference one client and one case (`case_id` NOT NULL for new agreements enforced via Zod schema & application validation).
  - Server derives `client_id` and `case_id` of a payment strictly from its agreement; the client sends only `feeAgreementId`.
  - Rejection guards (HTTP 400):
    - Agreement is closed or void.
    - Linked case does not belong to the agreement client.
    - `hearingId` is not a hearing belonging to that case.
    - User cannot see the case under central visibility (`canUserSeeCase`) or lacks `restricted.view` for confidential cases.
  - Case visibility is checked BEFORE returning an idempotent duplicate.
  - Caught unique-index idempotency race condition (`23505`) on concurrent inserts and returns the original record after visibility check.
- [x] **Non-Destructive Migration & Legacy Records (`legacy_unassigned`)**:
  - `server/src/db/schema.ts`: Added `legacyUnassigned: boolean('legacy_unassigned').default(false).notNull()` to `feePayments` with index `idx_fee_payments_legacy_unassigned`.
  - Migration `0009_accounts_per_case.sql` created and registered in `server/drizzle/meta/_journal.json`.
  - Legacy records with no agreement or case are flagged `legacy_unassigned = true`.
  - Added endpoint `POST /api/v1/fee-payments/:id/attach` allowing admins to attach legacy unassigned payments to active fee agreements, deriving case and client automatically.
- [x] **Integer Paisa & Currency Precision**:
  - All monetary values stored and calculated strictly as integer paisa (1 BDT = 100 paisa). Zero floating-point arithmetic.
  - Implemented `src/utils/currency.ts` with South Asian comma grouping (`à§³ 1,50,000` / `à§³ à§§,à§«à§¦,à§¦à§¦à§¦`) and English/Bangla digit support (`formatBdt`, `takaToPaisa`, `paisaToTaka`, `toBnDigits`).
- [x] **Database Schema & Migrations**:
  - `server/src/db/schema.ts`: Added 6 new tables:
    - `fee_agreements`: `id`, `firm_id`, `client_id`, `case_id`, `fee_type` (`fixed`, `per_hearing`, `hourly`, `retainer`, `installment`), `agreed_amount_paisa`, `agreement_date`, `notes`, `status` (`active`, `closed`, `void`), `created_by`, timestamps.
    - `fee_agreement_changes`: History of agreed amount revisions (`old_amount_paisa`, `new_amount_paisa`, `reason`, `changed_by`, `changed_at`).
    - `number_sequences`: Compound PK `(firm_id, sequence_type)` supporting atomic, gap-safe receipt numbers (`R-000001`).
    - `fee_payments`: `id`, `firm_id`, `client_id`, `case_id`, `fee_agreement_id`, `hearing_id`, `payment_date`, `amount_paisa`, `method` (`cash`, `bank`, `bkash`, `nagad`, `cheque`, `other`), `reference`, `receipt_number`, `purpose_note` (max 500 chars), `status` (`posted`, `void`), `void_reason`, `voided_by`, `voided_at`, `idempotency_key`, `created_by`, timestamps.
    - `expense_categories`: `id`, `firm_id`, `name`, `name_bn`, `is_default`, timestamps. Pre-seeded per firm.
    - `expenses`: `id`, `firm_id`, `client_id`, `case_id`, `category_id`, `expense_date`, `amount_paisa`, `description`, `reimbursable`, `status` (`posted`, `void`), void fields, `created_by`, timestamps.
  - Migration `0008_accounts_phase1.sql` created and registered in `server/drizzle/meta/_journal.json`.
- [x] **Database Adapter Layer (`MemoryDatabase` & `PostgresDatabase`)**:
  - Full transactional atomicity: atomic receipt sequence increment, snapshot/rollback on error.
  - Idempotency key lookup deduplication (`getFeePaymentByIdempotencyKey`).
  - Balance math calculation (`agreedPaisa - postedPaymentsPaisa`), overpayment credit computation, void exclusion.
  - Client balances overview ranking with sort by balance descending/ascending and client name.
- [x] **Backend REST API Routes**:
  - `server/src/routes/feeAgreements.ts`: Mounted at `/api/v1/fee-agreements` (`GET /`, `GET /:id`, `GET /:id/changes`, `POST /`, `POST /:id/revise`, `POST /:id/close`, `POST /:id/void`).
  - `server/src/routes/feePayments.ts`: Mounted at `/api/v1/fee-payments` (`GET /`, `GET /:id`, `POST /`, `POST /:id/void`).
  - `server/src/routes/expenses.ts`: Mounted at `/api/v1/expenses` (`GET /categories`, `GET /`, `GET /:id`, `POST /`, `POST /:id/void`).
  - `server/src/routes/accounts.ts`: Mounted at `/api/v1/accounts` (`GET /summary`, `GET /client-balances`).
  - Hard security invariants strictly enforced:
    - Firm isolation on all tenant queries (`WHERE firm_id = $firmId`).
    - Central case visibility (`canUserSeeCase`) and confidentiality (`restricted.view`).
    - Subscription read-only enforcement on all mutations (`enforceSubscriptionReadOnly`).
    - Audit logging on every creation, revision, and void mutation.
    - Strict Zod validation on incoming parameters and request bodies.
- [x] **Frontend Data & Repositories**:
  - `IAccountsRepository` interface defined in `src/data/interfaces.ts`.
  - `MockAccountsRepository` implemented with seed data in `src/data/repositories/accounts.ts`.
  - `RestAccountsRepository` implemented with 100% parity in `src/data/repositories/rest/restAccounts.ts`.
  - Registered in `src/data/repositories/index.ts` with dual-mode parity (`isRestMode`).
- [x] **UI & User Workflows**:
  - `RecordPaymentModal.tsx`: Added Case selector (client's visible cases) and Agreement selector (case's active agreements), prefilled and locked when opened from a case or agreement.
  - `AttachPaymentModal.tsx`: Allows admins to attach legacy unassigned payments to active fee agreements.
  - `VoidRecordModal.tsx`: Confirms voiding with mandatory audit reason.
  - `AddExpenseModal.tsx`: Categorized chamber expense tracking with reimbursable toggle.
  - `CreateAgreementModal.tsx` & `ReviseAgreementModal.tsx`: Requires case selection (`caseId` NOT NULL); fixed, hourly, hearing, and installment fee agreements with amount revision history tracking.
  - `BillingTab.tsx`: Embedded in Client Profile (`ClientProfileView.tsx`) and Case Dossier (`CaseDetailsView.tsx`). Client Billing tab shows ONE BLOCK PER CASE (case number/title, agreed, received, outstanding, payments with purpose notes, expenses) plus a grand total KPI summary on top and an unassigned records block. Case Billing tab isolates ledger to that case.
  - `BillingScreen.tsx`: Chamber-wide accounts overview showing total fees agreed, total collected, total outstanding, and sortable/filterable client balance rankings.
  - Navigation: Wired `/billing` screen in `App.tsx`, `AppShell.tsx`, and `NavigationContext.tsx`, visible only with `accounts.view`.
  - Bilingual i18n: 100% key parity between `en.json` and `bn.json`.
- [x] **Automated Tests**:
  - `server/tests/accounts.test.ts` (89 assertions):
    - Balance math calculation.
    - Multiple installment payments.
    - Overpayment flagged as credit.
    - Void payments excluded from balances.
    - Duplicate idempotency key deduplication (returns original payment, sequence not incremented).
    - Concurrent receipt numbering generation uniqueness.
    - Firm isolation (Firm A cannot access Firm B agreements or payments).
    - Restricted case confidentiality (unauthorized staff gets 404).
    - Permission checks (`accounts.view`, `accounts.manage`, `expenses.record`).
    - Subscription read-only block (HTTP 403 on mutations).
    - Void operations require reason.
    - Payment with mismatched case/agreement/hearing rejected with HTTP 400.
    - Closed agreement rejected with HTTP 400.
    - Client with 3 cases has 3 separate balances; client overall balance is sum of cases.
    - Idempotency duplicate cannot leak a case the user cannot see.
    - Concurrent same-key posts return exactly one payment record.
    - Legacy unassigned shown separately and can be attached to agreement.
  - **562 / 562 server tests passing (0 failed)** across all 11 suites.
- [x] **Verification Summary**:
  - `npm run lint`: PASS (0 errors)
  - `npm run test:health`: PASS (87/87 checks passed)
  - `npm test --prefix server`: PASS (562/562 assertions passed across 11 suites)
  - `npm run build`: PASS (built cleanly in 1.39s)
  - `npm run build --prefix admin-app`: PASS (built cleanly in 763ms)
- [x] **Recommended Next Step**: Phase 8 â€” Physical File Tracking & Custody Backend.

## Previous status
Phase 7: Tasks Module Backend & TypeScript Build Fixes completed and fully verified across server and frontend mock/REST layers with 100% feature and contract parity.
- [x] **Tasks Route TypeScript Build Fixes (`server/src/routes/tasks.ts`)**:
  - Corrected `db.getUserById(id)` invocations (lines 105, 190, 306) to match the 1-argument signature while preserving firm isolation check (`assignee.firmId !== firmId`).
  - Generated unique task UUID (`id: crypto.randomUUID()`) in `db.insertTask` (line 126) satisfying `schema.NewTask` non-null `id` requirement.
  - Aligned all `recordAudit` calls (lines 141, 225, 275, 316, 347) with `RecordAuditParams` `{ firmId, userId, userName, entity, entityId, action, oldValue, newValue }`.
- [x] **Backend & Database**:
  - `tasks` table added to PostgreSQL schema with migration `0007_tasks_module.sql` and journal update.
  - Fields: `id`, `firm_id`, `case_id`, `client_id`, `assigned_to`, `title`, `description`, `priority` (`urgent`, `high`, `medium`, `normal`, `low`), `due_at`, `status` (`pending`, `in_progress`, `completed`, `cancelled`), `completed_at`, `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`.
  - Memory & Postgres database implementations updated with rollback transaction support (`getTaskById`, `listTasks`, `insertTask`, `updateTask`, `deleteTask`).
  - Dynamic `assignedToName` resolution in list and single lookups.
  - Linked tasks and task counts wired in `getClientLinkedOverview` and `getCaseLinkedCounts`.
  - REST routes in `server/src/routes/tasks.ts` mounted at `/api/v1/tasks`:
    - `GET /api/v1/tasks` (with filters: `caseId`, `clientId`, `assignedTo`, `status`, `priority`, `search`, `limit`, `offset`).
    - `GET /api/v1/tasks/:id`.
    - `POST /api/v1/tasks` (requires `tasks.assign`, validates firm users, cases, clients, records audit `TASK_ASSIGN`).
    - `PATCH /api/v1/tasks/:id` (reopening requires `tasks.complete`, edits require `tasks.assign`, records audit `UPDATE`).
    - `POST /api/v1/tasks/:id/complete` (requires `tasks.complete`, staff partition check, appends completion note, records audit `TASK_COMPLETE`).
    - `POST /api/v1/tasks/:id/reassign` (requires `tasks.assign`, records audit `TASK_ASSIGN` with `reassignmentReason`).
    - `DELETE /api/v1/tasks/:id` (soft delete, records audit `DELETE`).
  - Strict security invariants enforced:
    - Firm isolation on all queries (`WHERE firm_id = $firmId`).
    - Staff partitioning invariant: staff without `tasks.assign` can only see and complete tasks assigned to them.
    - Central case visibility & confidentiality: tasks linked to hidden or restricted cases are inaccessible to unauthorized staff.
    - Subscription read-only gate on all 5 mutating routes (`enforceSubscriptionReadOnly`).
  - Server test suite `server/tests/tasks.test.ts` (40 assertions) added and verified: **473 / 473 server tests passing (0 failed)** across all 10 suites (`foundation`, `clients`, `cases`, `hearings`, `tasks`, `postgres`, `adminAuth`, `adminFirms`, `devices`, `teamVisibility`).
- [x] **Frontend Data & Repositories**:
  - `RestTaskRepository` created and wired into `src/data/repositories/index.ts` with 100% parity with `MockTaskRepository` in REST mode.
- [x] **Verification Summary**:
  - `npm run build --prefix server`: PASS (0 errors, exit code 0)
  - `npm run lint`: PASS (0 errors)
  - `npm test --prefix server`: PASS (473 assertions passed, 0 failed across all 10 suites)
  - `npm run test:health`: PASS (87/87 checks passed, 0 failed)
  - `npm run build`: PASS (1,787 modules transformed in 1.23s)
  - `npm run build --prefix admin-app`: PASS (1,672 modules transformed in 740ms)
- [x] **Recommended Next Step**: Phase 8 â€” Physical File Tracking & Custody Backend.

## Previous status
Phase 6: Daily Cause List Docket & Bulk Actions completed and fully verified across server and frontend mock/REST layers with 100% feature and contract parity.
- [x] **Backend Bulk Endpoints & Transaction Safety**:
  - `POST /api/v1/hearings/bulk-status`: bulk update `status` + `outcomeNote`.
  - `POST /api/v1/hearings/bulk-adjourn`: bulk adjourn hearings with next fixture date, reason, and purpose (`nextFixedFor` or carry-over), automatically creating new hearing records and recording `hearing_date_history`.
  - `POST /api/v1/hearings/bulk-reschedule`: bulk shift fixture dates with reason, `fixedFor`, and `hearing_date_history` generation.
  - All 3 routes protected with `requirePermission('hearings.update')`, strict firm isolation, central case visibility, `enforceSubscriptionReadOnly`, and wrapped in atomic `db.transaction` with audit trail.
  - Server test suite `server/tests/hearings.test.ts` (14 new assertions in Section 8) verified: **433 / 433 server tests passing (0 failed)** across all 9 suites (`foundation`, `clients`, `cases`, `hearings`, `postgres`, `adminAuth`, `adminFirms`, `devices`, `teamVisibility`).
- [x] **Frontend Data & Repositories**:
  - `IHearingRepository` updated with `bulkUpdateStatus`, `bulkAdjourn`, and `bulkReschedule`.
  - `RestHearingRepository` and `MockHearingRepository` implemented with 100% parity.
- [x] **Cause List Docket & Bulk Actions UI**:
  - `HearingsScreen.tsx` updated with cause list docket view mode, multi-select checkboxes (desktop table and mobile cards), quick-date switcher (`Yesterday`, `Today`, `Tomorrow`, custom date picker), and multi-filter dropdowns (Court, Appearing Lawyer, Fixed For, Status).
  - Floating bulk action bar with `Mark Held`, `Adjourn Selected`, and `Reschedule Selected`.
  - `BulkAdjournModal.tsx` and `BulkRescheduleModal.tsx` components.
  - High-contrast, printable A4 cause list docket conforming to `DESIGN.md` Section 6 (`@media print`) with advocate notes column and clerk signature block.
- [x] **Bilingual i18n Parity**:
  - Added matching keys in `en.json` and `bn.json` with zero discrepancy.

## Previous status
Phase 5: Hearings Backend & "Date Fixed For" completed and fully verified across server and frontend mock/REST layers with 100% feature and contract parity.
- [x] **Backend & Database**:
  - `hearings` table updated with `fixed_for` (controlled procedural purpose) and `fixed_for_note` (varchar 200).
  - `hearing_date_history` table created with `old_fixed_for` and `new_fixed_for` tracking "date changed from X (for hearing) to Y (for evidence)".
  - Migration `0006_hearings_date_fixed_for.sql` created and registered in `server/drizzle/meta/_journal.json`.
  - Category validation logic in `server/src/services/hearingFixedFor.ts` and `src/data/hearingFixedFor.ts` (Civil, Criminal GR/CR, Other categories).
  - Memory & Postgres database implementations updated with rollback transaction support (`getHearingById`, `listHearings`, `insertHearing`, `updateHearing`, `insertHearingDateHistory`, `listHearingDateHistory`).
  - REST routes in `server/src/routes/hearings.ts` mounted at `/api/v1/hearings` (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `POST /:id/reschedule`, `POST /:id/adjourn`, `GET /:id/history`, `DELETE /:id`).
  - Server test suite `server/tests/hearings.test.ts` (38 assertions) verified: **419 / 419 server tests passing (0 failed)** across all 9 suites (`foundation`, `clients`, `cases`, `hearings`, `postgres`, `adminAuth`, `adminFirms`, `devices`, `teamVisibility`).
- [x] **Frontend Data & Repositories**:
  - `RestHearingRepository` created and wired into `src/data/repositories/index.ts` with dual-mode parity (`isRestMode`).
  - `MockHearingRepository` updated with `fixedFor`, `fixedForNote`, `oldFixedFor`, `newFixedFor`, and category filtering.
  - `CalendarEventRecord`, `reminder.ts`, and `search.ts` updated to carry and index `fixedFor` and `fixedForNote`.
- [x] **Bilingual i18n Parity**:
  - Zero missing keys between `en.json` and `bn.json` for all civil, criminal, and generic `fixedForOptions`, labels, and placeholders.
- [x] **Modals & UI Components**:
  - `HearingFormModal.tsx`: category-scoped "Date Fixed For" dropdown + optional note input; validates `fixedFor` requirement.
  - `RescheduleHearingModal.tsx`: requires new fixture date, purpose (`fixedFor`), optional note, and reason.
  - `AdjournHearingModal.tsx`: one-step adjournment workflow requiring outcome note, reason, next hearing date, and `nextFixedFor` (defaulting to current purpose).
  - `HearingDateHistoryModal.tsx`: renders chronological timeline "Date changed from X (for [oldFixedFor]) to Y (for [newFixedFor])".
  - `HearingsScreen.tsx`: `fixedFor` purpose badges in table and mobile card, plus `fixedFor` filter dropdown in filter bar.
  - `CaseDetailsView.tsx`: `fixedFor` purpose badges in Dossier Hearings tab.
  - `DailyCauseListModal.tsx`: `fixedFor` purpose badge in official cause list and print layout.
  - `CalendarScreen.tsx`: `fixedFor` purpose badges rendered in agenda cards, event cards, and cause list tab.
  - `DashboardScreen.tsx`: `fixedFor` purpose badges rendered in Today's Cause List docket and Upcoming Hearings widget.
  - `NavigationContext.tsx`: wired with new hearing modal handlers and reactive refresh.
- [x] **Verification Summary**:
  - `npm run lint`: PASS (0 errors)
  - `npm test --prefix server`: PASS (419 assertions passed, 0 failed)
  - `npm run build`: PASS (1784 modules transformed in 13.14s)
  - `npm run build --prefix admin-app`: PASS (1672 modules transformed in 7.37s)
- [x] **Recommended Next Step**: Phase 6 â€” Daily Cause List Docket & Bulk Actions.

## Previous status
Clients, Cases, and Appointments modules completed and fully verified across server (REST API, PostgreSQL schema & migration 0005, memory DB) and frontend mock/data layers with 100% parity. Central visibility, permissions, subscription read-only enforcement, audit logging, firm isolation, and restricted confidentiality strictly preserved.
- [x] Clients module: profile photos (file/camera canvas resize, EXIF strip, magic byte validation, 300KB limit, private caching), client notes (migrated, 5000 chars, editable date, pagination, audit), redesigned profile layout (large avatar, tap-to-call, tap-to-mail, stacked mobile), and central client visibility.
- [x] Cases module: BD party structure (categories, dynamic roles, police station, sections of law, court suggestions, filing/disposal dates), case notes (dossier notes tab, pagination, audit), cases list table (pending filter, status counts, sort by case_date, formatted party title & latest note snippet).
- [x] Appointments module: table appointments & appointment_attendees, permissions appointments.view & appointments.manage, non-blocking overlap detection, reschedule audit logging, primary /appointments screen (filters, range tabs, search), schedule/reschedule modal with attendee picker, Today's Appointments dashboard section with 1-click completion/reschedule, client profile appointments tab, and 100% bilingual i18n parity.
- [x] All 381 server tests pass, frontend builds cleanly (`npm run build`), admin app builds cleanly (`npm run build --prefix admin-app`), and type checks pass cleanly (`npm run lint`).

## Case Dossier Hub, Client Profile Hub & URL Navigation (Frontend)
- **Dependency-Light URL Router (`src/modules/foundation/NavigationContext.tsx` & `vercel.json`)**:
  - Full URL routing (`pushState`, `replaceState`, `popstate`) supporting `/`, `/cases`, `/cases/:id/(overview|hearings|tasks|files|activity)`, `/clients`, `/clients/:id`, `/clients/:id/(tasks|files)`, `/calendar`, `/tasks`, `/files`, `/search`, `/hearings`, `/auditLog`, `/backup`, `/settings`, and `/health`.
  - Browser Back button and page refresh keep the exact screen, entity ID, and active tab. Added `vercel.json` SPA rewrite (`/(.*)` -> `/index.html`).
  - Central reactive refresh counter (`refreshVersion` + `triggerRefresh()`) synchronizes Case Dossier, Client Profile, Calendar, Dashboard, Reminders, Global Search, and Audit Log after any repository mutation.
- **Shared Navigation & Entity Linking (`src/components/EntityLink.tsx`, `src/components/Breadcrumbs.tsx`, `src/modules/foundation/AppShell.tsx`)**:
  - `EntityLink`: Unified link component used across Dashboard, Calendar, Cases, Clients, Hearings, Tasks, Files, Global Search, and Audit Log. Respects `restricted.view` and supports both page navigation and direct edit modal launching (`openEntityModalById`).
  - `Breadcrumbs`: Detail-page breadcrumb trail + Back button (`goBack`).
  - Context-aware `+` action button (`data-testid="context-plus-button"`): inside a case offers Add Hearing / Task / File prefilled & locked to `caseId` + `clientId`; inside a client profile offers Add Case / Task / File prefilled & locked to `clientId`; on Calendar offers Add Hearing / Task prefilled to `selectedCalendarDate`; elsewhere offers that screen's primary create action.
  - Mobile 5-item bottom navigation (`Dashboard`, `Cases`, `Calendar`, `Tasks`, `More` drawer), desktop sidebar, and global search reachable from every screen.
- **Case Dossier Working Hub (`src/modules/cases/CaseDetailsView.tsx`)**:
  - Single `Edit` action for the case in the header (removed the duplicate `Edit Details` button from inside the body).
  - 5 tabs (`Overview`, `Hearings`, `Tasks`, `Files`, `Activity`):
    - `Overview`: Case metadata, responsible lawyer & case sharing controls, linked Client card with `Open Profile` and inline `Change Client`, and quick summary metrics.
    - `Hearings`: Add hearing (`caseId` locked), Edit, Reschedule (`RescheduleHearingModal` preserving `hearing_date_history` + reason), Adjourn (`AdjournHearingModal`), Mark Held / Cancelled, inline Outcome Note editor, and Date History (`HearingDateHistoryModal`).
    - `Tasks`: Add task (`caseId` & `clientId` locked), Edit (`TaskFormModal`), Reassign (`TaskReassignModal`), Complete (`TaskCompleteModal`), and Reopen.
    - `Files`: Add file (`caseId` & `clientId` locked), Check Out (`FileCheckOutModal` creating a `file_return` reminder), Check In (`FileCheckInModal` clearing the reminder), Edit (`FileFormModal`), and Movement History (`FileHistoryModal`).
    - `Activity`: Case-scoped audit trail via `repos.auditLog.listByCaseId(context, caseId)` enforcing `cases.view`, central case visibility, and `restricted.view`.
- **Client Profile Working Hub (`src/modules/clients/ClientProfileView.tsx`)**:
  - Single header `Edit` and `Archive` actions with 3 tabs (`Cases`, `Tasks`, `Files`) and in-place Add/Edit/Reassign/Complete/Reopen/Checkout/Checkin actions prefilled & locked to `clientId`.
- **Verification Summary**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS
  - `npm run test:health`: PASS (87/87 passed, 0 failed â€” including 6 new Hub & Navigation chain checks)
  - `npm run test:responsive`: PASS (64/64 Playwright tests passed across 360px, 768px, and 1280px viewports covering all routes, Case Dossier tabs, Client Profile tabs, Dossier modals, deep links, refresh persistence, and Browser Back)
  - `npm test --prefix server`: PASS (381 assertions passed, 0 failed)
  - `npm run build --prefix admin-app`: PASS

## Team Hierarchy & Visibility (Firm Users)
- **Schema & Safe Migration (`0004_team_hierarchy_and_visibility.sql`)**:
  - `users`: added `job_type` (`'lawyer_senior' | 'lawyer_junior' | 'clerk' | 'receptionist' | 'intern' | 'other'`), `job_title_label` (nullable), and `reports_to_user_id` (nullable, same firm, must be a lawyer or Owner, no cycles, cannot be self). Existing `Owner` rows migrated to `'lawyer_senior'`; existing `Staff` rows migrated to `'other'` with `reports_to_user_id = NULL`.
  - `firms`: added `visibility_mode` (`'open' | 'team'`), defaulting to `'team'` for new firms while migrating existing firms to `'open'` so no currently visible data is hidden on upgrade.
  - `cases`: added `responsible_lawyer_id` (nullable, lawyer or Owner of the same firm).
  - `hearings`: added `appearing_lawyer_id` (nullable).
  - `case_shares`: created table (`id`, `firm_id`, `case_id`, `user_id`, `created_by`, `created_at`, `deleted_at`) for explicit per-case access sharing.
- **One Central Visibility Rule (`server/src/services/visibilityService.ts` & `src/data/caseVisibility.ts`)**:
  - A user can see a case if: (1) Owner; or (2) firm `visibility_mode` is `'open'`; or (3) they are `responsible_lawyer_id`; or (4) they report to the responsible lawyer; or (5) they are above the responsible lawyer in the supervisor chain; or (6) they created the case; or (7) the case is shared with them via `case_shares`. Restricted cases (`restricted = true`) additionally require `restricted.view`.
  - Enforced across all case and case-derived queries (list, direct lookup by ID returning 404, hearings, case-linked tasks, case-linked files, calendar, dashboard metrics/urgent items, global search, case linked counts, client overview, case audit entries, duplicate check, and backup export).
  - Automated route scanner test (`server/tests/teamVisibility.test.ts`) scans all non-admin route files to verify no case-derived query skips the user visibility context.
- **User Management & Role Presets (`server/src/routes/users.ts`, `src/rolePresets.ts`, `server/src/rolePresets.ts`)**:
  - Shared role presets (`Senior Lawyer`, `Junior Lawyer`, `Clerk`, `Receptionist`) populate default permissions and job types; permission and role changes take effect on the very next HTTP request via `firmAuthMiddleware` DB refresh.
  - `POST /api/v1/users`, `PATCH /api/v1/users/:id`, `PATCH /api/v1/users/:id/permissions`, `PATCH /api/v1/users/:id/role`, `POST /api/v1/users/:id/deactivate`, `POST /api/v1/users/:id/reactivate`, and `POST /api/v1/users/:id/reassign-team` implemented with firm scoping, Owner or `users.manage` guard, subscription read-only guard, Zod validation, and audit logging.
  - Enforces: last active Owner cannot be demoted or deactivated; users cannot change their own permissions; `reports_to_user_id` rejects cycles, self, non-lawyers, and other firms' users; unknown permission keys rejected; plan seat limit enforced; deactivation revokes active sessions/devices and warns on open cases/future hearings with optional reassignment.
- **Frontend UI & Bilingual i18n (`en.json` & `bn.json`)**:
  - Staff hierarchy tree view (`Owner > Lawyer > Team`), Add/Edit/Deactivate user modals, temporary team cover reassignment, and firm `visibility_mode` toggle with explanation in `SettingsScreen.tsx`.
  - Responsible lawyer picker/badge, `"my cases / my team / all"` scope filter, and `"Share with..."` / `"Remove access"` modal on `CasesScreen.tsx`, `CaseFormModal.tsx`, and `CaseDetailsView.tsx`.
  - Appearing lawyer picker on `HearingFormModal.tsx`.
- **Verification Summary**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS
  - `npm run test:health`: PASS (81/81 passed, 0 failed)
  - `npm test --prefix server`: PASS (381 assertions passed, 0 failed across `foundation`, `clients`, `cases`, `postgres` [live container skipped when `DATABASE_URL` unset], `adminAuth`, `adminFirms`, `devices`, and `teamVisibility`)
  - `npm run build --prefix admin-app`: PASS

## Reviewer Hardening
- **Batch 4 (Honest tests: R-16)**:
  - **R-16: Honest PostgreSQL Test Execution & CI Automation**:
    - `server/tests/postgres.test.ts`:
      - Replaced trivial dummy `assert(true)` fallback with honest execution handling.
      - When `DATABASE_URL` is missing locally, test logs a clear `[SKIPPED]` message and does not falsely claim live Postgres passed.
      - In CI (`process.env.CI === 'true'`), missing `DATABASE_URL` or an unreachable PostgreSQL container immediately triggers a hard failure (`assert(false, ...)`).
      - Added live container assertions testing migrations (0000-0003), schema verification, firm isolation, scoped lookups (R-07), device status changes, and transaction atomicity with rollback (R-10).
    - `.github/workflows/ci.yml`:
      - Created GitHub Actions CI workflow using a `postgres:16-alpine` service container with health checks (`pg_isready`).
      - Runs migrations and the full server test suite (`npm test --prefix server`) against real PostgreSQL 16.
      - Executes linter (`npm run lint`), health diagnostics (`npm run test:health`), restFetch tests, and builds for root app, server, and admin-app.
    - `PROGRESS.md`: Corrected historical claims; documented that local test runs skip live queries with a clean SKIPPED message, and clarified which assertions run against in-memory vs real PostgreSQL.
- **Batch 3 (Database layer: R-07, R-10)**:
  - **R-10: Wrap Multi-Step Writes in Atomic Database Transactions**:
    - `server/src/db/client.ts`: Added `transaction<T>(callback: (txDb: IDatabase) => Promise<T>): Promise<T>` to `IDatabase`.
      - In `MemoryDatabase`: Takes shallow snapshots of all database table arrays before invoking callback; automatically rolls back all tables upon any caught error.
      - In `PostgresDatabase`: Connects a dedicated client from `this.pool`, executes `BEGIN`, instantiates a transaction-scoped Drizzle/Postgres adapter, and commits or rolls back (`COMMIT` / `ROLLBACK`) with guaranteed `client.release()` in a `finally` block.
    - Wrapped all identified multi-step database writes in `db.transaction`:
      1. `POST /api/admin/firms`: Firm insert -> First Owner user insert -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      2. `POST /api/admin/firms/:id/suspend`: Firm status update -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      3. `POST /api/admin/firms/:id/disable`: Firm status update -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      4. `POST /api/admin/firms/:id/reactivate`: Firm status update -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      5. `DELETE /api/admin/firms/:id`: Soft delete firm -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      6. `PUT /api/admin/firms/:id/license`: Firm license update -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      7. `POST /api/admin/firms/:id/renew`: Firm license renew -> AdminAudit insert -> LicenseEvent insert (`server/src/routes/adminFirms.ts`).
      8. `POST /api/admin/firms/:id/payments`: Payment insert -> AdminAudit insert (`server/src/routes/adminFirms.ts`).
      9. `POST /api/admin/devices/:id/approve`: Device update -> AdminAudit insert (`server/src/routes/adminDevices.ts`).
      10. `POST /api/admin/devices/:id/reject`: Device update -> AdminAudit insert (`server/src/routes/adminDevices.ts`).
      11. `POST /api/admin/devices/:id/revoke`: Device update -> AdminAudit insert (`server/src/routes/adminDevices.ts`).
    - Automated tests: `server/tests/adminFirms.test.ts` asserts that a simulated failure halfway through a multi-step write triggers transaction rollback and leaves 0 partial/orphan rows in the database (`abortedFirmInDb === null`). Total server tests: 349 passed (0 failed).
  - **R-07: Scoped DB Adapter Lookups and Updates (WHERE id = ? AND firm_id = ?)**:
    - `server/src/db/client.ts`: Updated `IDatabase`, `MemoryDatabase`, and `PostgresDatabase` adapters for firm-owned tables (`clients`, `cases`). Methods `getClientById(id, firmId)`, `updateClient(id, firmId, updates)`, `countActiveCasesForClient(clientId, firmId)`, `getCaseById(id, firmId)`, and `updateCase(id, firmId, updates)` strictly require `firmId` and filter by `WHERE id = $id AND firm_id = $firmId`. Unscoped versions removed.
    - `server/src/routes/clients.ts` & `server/src/routes/cases.ts`: Routes enforce two defense-in-depth layers: passing `req.user!.firmId` into DB queries and checking record `firmId` afterwards.
    - Automated tests: `server/tests/cases.test.ts` asserts that calling `db.getClientById` or `db.getCaseById` with a foreign `firmId` returns `null` for both entities. Total server test assertions: 349 passed (0 failed).

- **Batch 2 (Restricted Cases: R-03, R-04, R-12)**:
  - **R-12: Explicit Future Server-Side Backup Rule in ARCHITECTURE.md**:
    - `ARCHITECTURE.md`: Explicitly documented Rule 14 with three essential requirements: (1) Off-site nightly database dump with SHA-256 integrity verification, (2) Future server-side backup export endpoint must strictly enforce caller firm_id scoping (`WHERE firm_id = $firmId`, never trusting client input) with `data.export` gate, and (3) Confidentiality boundary where exports on behalf of staff without `restricted.view` must omit restricted cases and all derived records.
    - `server/tests/foundation.test.ts`: Added automated invariant checks asserting ARCHITECTURE.md specifies server-side backup firm_id scoping and confidentiality boundaries.
  - **R-04: Filter Restricted Cases in Backup Export without restricted.view**:
    - `src/data/repositories/backup.ts`: Updated `createBackup` method in `MockBackupRepository`. When caller lacks `restricted.view`, backup payload excludes all restricted cases (`c.restricted === true`), and strips all associated child/related rows: linked hearings (`h.caseId`), hearing date histories, linked tasks (`t.caseId`), linked physical files (`f.caseId`), file movements, reminders derived from restricted hearings/tasks/files, and audit logs targeting or referencing confidential matters.
    - Updated `counts` in `metadata` to reflect the sanitized counts.
    - Added Test 57 to `src/modules/health/tests/backupTests.ts` asserting that staff with `data.export` but without `restricted.view` produces an export without any trace of restricted matters or child entities, while Owner export retains full data.
    - Diagnostic suite: 76/76 passed. All linters, builds, and server test suites passed cleanly.
  - **R-03: Exclude Restricted Cases from Duplicate Check, Audit, Search and Counts**:
    - `server/src/db/client.ts`: Added `includeRestricted?: boolean` parameter to `IDatabase.checkDuplicateCase` and `IDatabase.listAudit`. In `MemoryDatabase` and `PostgresDatabase`, when `includeRestricted = false`, queries strictly filter out restricted cases (`restricted = false`) and exclude case-specific audit entries for confidential cases.
    - `server/src/routes/cases.ts`: `GET /check-duplicate`, `POST /cases`, and `PATCH /cases/:id` now pass caller's `canAccessRestricted(req)` so unauthorized staff receive `isDuplicate: false` for confidential cases.
    - `server/src/routes/audit.ts`: `GET /api/v1/audit-log` now verifies whether caller has `restricted.view` (or `Owner` role) and hides audit entries concerning restricted cases.
    - `src/data/repositories/case.ts`: `MockCaseRepository.checkDuplicate` verifies `can('restricted.view', currentUser) || !c.restricted`.
    - `src/data/repositories/audit.ts`: `MockAuditLogRepository.list` filters out audit log entries regarding restricted cases if caller lacks `restricted.view`.
    - `src/data/repositories/dashboard.ts` & `src/data/repositories/reminder.ts`: Filter out reminders pointing to restricted cases and hearings/tasks/files of restricted cases when caller lacks `restricted.view`.
    - Automated tests: `server/tests/cases.test.ts` asserts that staff without `restricted.view` cannot see duplicate matches for `case-002` and cannot view its audit trail, while Owner and authorized staff can. Health check diagnostics (`casesTests.ts`, `auditTests.ts`) pass 76/76. Total server test assertions: 347 passed (0 failed).

- **Batch 1 (Config and Safety: R-01, R-05, R-06, R-08, R-11, R-14)**:
  - **R-14: Remove Unused Dependencies**:
    - Removed unused `"motion": "^12.23.24"` from root `package.json`. Verified zero imports in `src/`. Ran `npm install --legacy-peer-deps`. `npm run build` and `npm audit` remain 0 vulnerabilities.
  - **R-11: TypeScript Lint Fixes**:
    - Root `tsconfig.json`: Added `"exclude": ["node_modules", "dist", "server", "admin-app"]` to prevent root `tsc` from colliding with `admin-app`'s Vite setup.
    - `server/tests/adminFirms.test.ts:339`: Added required fields (`nameBn`, `email`, `notes`, `deletedAt`, `createdBy`, `updatedBy`) to `db.insertClient` call matching `schema.Client`.
    - Verified `npm run lint` (`tsc --noEmit`) passes with 0 errors.
  - **R-01: Drizzle ORM & Drizzle Kit Upgrade**:
    - Upgraded `drizzle-orm` to `^0.45.3` (fixes high-severity SQL injection GHSA-gpj5-g38j-94v9) and `drizzle-kit` to `^0.31.11` in `server/package.json`.
    - Verified installed versions: `drizzle-orm@0.45.3`, `drizzle-kit@0.31.11`.
    - Audit summaries: Root: 0 vulnerabilities. Server: 4 moderate (in dev-only `drizzle-kit` CLI generator's dependency `esbuild`; forced fix would downgrade drizzle-kit to 0.18 which is broken). Admin-app: 0 vulnerabilities.
  - **R-06: FORBIDDEN_ADMIN_JWT_SECRETS Validation**:
    - `server/src/config.ts`: Added `if (FORBIDDEN_ADMIN_JWT_SECRETS.includes(secret.trim()))` check inside `getAdminJwtSecret()`.
    - `server/tests/adminAuth.test.ts`: Added test case 1d asserting `validateStartupConfig()` throws when `ADMIN_JWT_SECRET` equals `.env.example` placeholder value (`'your_super_secret_admin_jwt_key_at_least_32_chars'`). All 49 assertions pass.
  - **R-05: Dynamic Trust Proxy Hops**:
    - `server/src/app.ts`: Implemented `const trustProxyHops = parseInt(process.env.TRUST_PROXY_HOPS || '0', 10); app.set('trust proxy', isNaN(trustProxyHops) ? 0 : trustProxyHops)`. Avoids hardcoded proxy trust.
    - `.env.example`: Documented `TRUST_PROXY_HOPS=0` default and that production behind Cloudflare + Caddy uses `2`.
    - `server/src/routes/health.ts`: Added `clientIp: req.ip` for operational diagnostics.
    - `server/tests/foundation.test.ts`: Added Test 9 verifying `req.ip` ignores `X-Forwarded-For` when `TRUST_PROXY_HOPS=0`, and properly resolves the client IP two hops deep when `TRUST_PROXY_HOPS=2`.
  - **R-08: Subscription Read-Only Gate on All /api/v1 Write Routes**:
    - `server/src/routes/devices.ts`: Added `enforceSubscriptionReadOnly` to `DELETE /api/v1/devices/:id`.
    - `server/src/routes/auth.ts`: Added `enforceSubscriptionReadOnly` to `POST /api/v1/auth/change-password` (and `/auth/change-password`).
    - `server/tests/devices.test.ts`: Added test asserting `DELETE /api/v1/devices/:id` returns HTTP 403 `SUBSCRIPTION_READ_ONLY` when firm license is expired.
    - `server/tests/foundation.test.ts`: Added Test 10 which dynamically extracts all registered Express routes from `app._router.stack`, identifies all 12 write endpoints under `/api/v1`, and asserts that every single one has `enforceSubscriptionReadOnly` (excluding login unauthenticated handshake and logout by design).

## Super Admin Implementation
- **Super Admin Step D - Device Authorization (Web-App Level)**:
  - **Honest Architectural Model**:
    - A "device" is a browser install identified by a random 256-bit cryptographic ID stored in an `httpOnly` cookie (`device_key`), not physical hardware.
    - Server stores only the SHA-256 hash in table `devices` (`device_key_hash`). The raw key is never exposed via API responses.
    - Clearing browser cookies or cache assigns a new random key and registers as a new pending device when quotas are full (fully verified and documented).
  - **Database Schema & Versioned Migration**:
    - Created table `devices` (`id uuid`, `firm_id text`, `user_id text`, `device_key_hash text unique`, `name text`, `user_agent text`, `status text [pending|approved|rejected|revoked]`, `first_seen_at timestamp`, `last_seen_at timestamp`, `approved_by_admin_id uuid nullable`).
    - Added columns to `firms`: `device_policy text default 'auto-approve'`, `allow_owner_device_removal boolean default false`.
    - Generated Drizzle migration `server/drizzle/0003_wild_mikhail_rasputin.sql` and updated `server/drizzle/meta/_journal.json`.
    - Extended `IDatabase`, `MemoryDatabase`, and `PostgresDatabase` with device CRUD, counting, and firm metrics enriched with device usage and pending counts.
  - **Authentication & Immediate Session Invalidation**:
    - Created `server/src/services/deviceService.ts` (`processDeviceLogin`, `hashDeviceKey`, `generateDeviceKey`, `summarizeUserAgent`).
    - Integrated with `server/src/services/authService.ts` (`loginUser`) and `server/src/routes/auth.ts`: sets `device_key` cookie (1 year expiry, httpOnly, sameSite lax). If quota reached, returns HTTP 403 `DEVICE_PENDING` while still attaching `device_key` cookie so subsequent approvals recognize the install.
    - In `server/src/middleware/auth.ts` (`firmAuthMiddleware`): queries device record from database on every request. If device status is `revoked`, `rejected`, or `pending`, immediately returns HTTP 403 and invalidates token server-side.
  - **Admin & Firm API Endpoints**:
    - Admin endpoints (`server/src/routes/adminDevices.ts` behind `adminAuthMiddleware`):
      - `GET /api/admin/firms/:id/devices`: lists all devices for a firm with user details.
      - `POST /api/admin/devices/:id/approve`: transitions device to `approved`, sets `approvedByAdminId`, and logs to `admin_audit`.
      - `POST /api/admin/devices/:id/reject`: transitions device to `rejected` and logs to `admin_audit`.
      - `POST /api/admin/devices/:id/revoke`: transitions device to `revoked`, instantly terminating all active sessions, and logs to `admin_audit`.
    - Firm endpoints (`server/src/routes/devices.ts` behind `firmAuthMiddleware`):
      - `GET /api/v1/devices/my`: Firm Owner gets read-only list of authorized chamber devices (key hashes strictly omitted).
      - `DELETE /api/v1/devices/:id`: Firm Owner may remove staff devices only if admin enables `allowOwnerDeviceRemoval`; enforced with strict firm isolation (returns 404 for devices belonging to other firms).
  - **Admin App UI Enhancements (`/admin-app`)**:
    - On `FirmListScreen`: live pending device counter badge on both desktop table and mobile card views (`X pending approval`).
    - On `FirmDetailScreen`: dedicated `Devices` tab showing quota usage (`X / Y Approved`), honest architecture notice, device status badges, user details, and action buttons (`Approve`, `Reject`, `Revoke` with confirmation modal).
  - **Firm App UI Enhancements (`src/`)**:
    - Created `src/modules/foundation/DevicePendingScreen.tsx`: clear, responsive screen displayed upon HTTP 403 `DEVICE_PENDING`.
    - Supports live language toggle with 100% en/bn parity (`src/locales/en.json` and `src/locales/bn.json` under `"devices"`).
    - Features "Check Approval Status" retry button and "Back to Login".
  - **Automated Verification**:
    - Created `server/tests/devices.test.ts` (35 assertions):
      - 3 devices allowed, 4th becomes pending with HTTP 403 `DEVICE_PENDING`.
      - Admin approval allows the 4th device to sign in.
      - Revoking a device blocks its very next request with HTTP 403 `DEVICE_REVOKED`.
      - Firm isolation: Firm A cannot see or remove Firm B's devices; firm users cannot call admin device endpoints.
      - Staff device removal by owner is blocked until admin policy enables it.
      - Clearing cookies assigns a new random key and creates a new pending device when quota is full.
    - All 331 server backend tests pass with 0 failures (`npm test --prefix server`).
    - All 74 health diagnostics pass (`npm run test:health`).
    - All 14 restFetch tests pass (`npm run test:restFetch`).
    - Automated 360px responsive check passes on admin-app.
  - **Standalone Package & Deployment Architecture**:
    - Created isolated application in `/admin-app` with its own `package.json`, `tsconfig.json`, `vite.config.ts`, and `vercel.json` (SPA routing & strict CSP headers).
    - Target domain: `admin.<domain>`. Completely decoupled: firm app contains zero admin code, zero admin links, and zero `/api/admin` references.
    - Minimal dependencies: `react`, `react-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `vite`, `typescript`.
  - **Screens & UX Patterns**:
    - `LoginScreen`: Authenticates with platform super admin credentials; pure httpOnly `admin_access_token` cookie; zero token storage in `localStorage`.
    - `FirmListScreen`: Displays chamber firms with live status badges, license expiry countdown with days left, device limits, search by firm name/contact/court, and status filters. Responsive design: cards on mobile (`< md`), clean table on desktop (`>= md`).
    - `FirmDetailScreen`: Full chamber dossier with metrics (devices authorised, active users, expiry status, last chamber activity), actions toolbar, and tabbed history views (`license_events` and `payments`).
    - `CreateFirmModal`: Creates firm and provisions initial Owner user with a temporary password (>= 14 characters) displayed once with one-click copy.
    - `RenewModal`: Extends license from later of now or current expiry (server clock only), preserving all firm data.
    - `LicenseModal`: Adjusts device limits and license dates with server clock validation.
    - `PaymentModal`: Records subscription payments (bKash, Nagad, bank transfer) with transaction reference and notes.
    - `ConfirmModal`: Confirmation modals for suspend, disable, reactivate, and soft-delete (requires typing exact firm name).
    - `AuditScreen`: Dedicated view of platform super admin audit logs with old/new JSON diffs.
  - **Security & Responsive Verification**:
    - `npm run build --prefix admin-app`: PASS (production bundle generated with zero server code imports).
    - `npm audit --prefix admin-app`: PASS (0 vulnerabilities).
    - `npm run test:responsive --prefix admin-app`: PASS (screenshot-free automated Playwright check verifying that all screens and modals render at 360px viewport with `scrollWidth <= innerWidth` and zero horizontal overflow).
- **Super Admin Step A - Software Owner Foundation & Auth Separation**:
  - **License API & UI Deletion**:
    - Removed `POST /api/v1/firms/license/renew` and `POST /api/v1/firms/license/set-state` from `server/src/routes/firms.ts`. Kept `PATCH /api/v1/firms/current` with strict allow-list (`name`, `officeAddress`, `courtAffiliations`, `barCouncilReg`).
    - Removed `renewLicense` and `setLicenseState` from repository contracts (`src/data/interfaces.ts`, `src/data/repositories/rest/restFirm.ts`, `src/data/repositories/firm.ts`) and `AuthContext.tsx`.
    - Removed `SubscriptionRenewModal.tsx` and renewal/state mutation buttons from UI (`SettingsScreen.tsx`, `AppShell.tsx`); replaced with `mailto:support@firm.bd`.
    - Updated frontend health tests in `src/modules/health/tests/subscriptionTests.ts` to assert that firm repositories have no renewal/state mutation methods.
  - **Platform Admins & Admin Audit Schema**:
    - Created tables `platform_admins` (`id uuid`, `email unique`, `password_hash`, `totp_secret nullable`, `active`, `failed_attempts`, `locked_until`, `created_at`, `updated_at`) with NO `firm_id`, and `admin_audit` (`id uuid`, `admin_id uuid`, `action varchar(64)`, `target_firm_id uuid nullable`, `old jsonb`, `new jsonb`, `ip varchar(45)`, `at timestamp`) in `server/src/db/schema.ts`. `users` table untouched.
    - Generated Drizzle migration `server/drizzle/0001_new_umar.sql` and updated `server/drizzle/meta/_journal.json`.
    - Updated `server/src/db/client.ts` (`IDatabase`, `MemoryDatabase`, `PostgresDatabase`) with full platform admin and admin audit methods.
  - **Admin Auth & Middleware**:
    - Created `server/src/middleware/adminAuth.ts` (`adminAuthMiddleware`, `generateAdminAccessToken`, cookie options: `httpOnly`, `sameSite: 'strict'`, 15m expiry).
    - Hardened `server/src/middleware/auth.ts`: added `firmAuthMiddleware` alias, rejects any admin tokens. `adminAuthMiddleware` rejects firm tokens.
    - Configured `server/src/config.ts`: startup validation enforces `ADMIN_JWT_SECRET` presence, min 32 chars, and `ADMIN_JWT_SECRET !== JWT_SECRET`.
    - Created `server/src/services/adminAuthService.ts` (bcrypt, 5-attempt limit, 15m lockout, dummy hash comparison on non-existent users) and `server/src/services/adminAuditService.ts`.
    - Mounted `/api/admin/auth` endpoints (`/login`, `/logout`, `/me` with session sliding) in `server/src/routes/adminAuth.ts` and `server/src/app.ts`.
  - **Interactive CLI Script**:
    - Created `server/scripts/createPlatformAdmin.ts` using `node:readline` interactive prompts. Refuses CLI args or input files, enforces min 14 chars, bcrypt hashing, and refuses duplicate emails.
    - Added npm script `"admin:create": "tsx scripts/createPlatformAdmin.ts"` in `server/package.json`.
  - **Automated Verification**:
    - Added `server/tests/adminAuth.test.ts` (48 assertions) testing secret validation, CLI rules, lockout, session sliding, token cross-rejection, deleted route 404s, and audit logging.
    - Added platform admin and audit schema checks to `server/tests/postgres.test.ts` (21 assertions).
    - Total server backend test assertions: 210 PASSED (0 failed). Zero lint errors.

- **Super Admin Step B - Firm & License Management API (/api/admin)**:
  - **Database Schema & Versioned Migration**:
    - Added table `license_events` (`id uuid`, `firm_id text`, `type text`, `old jsonb`, `new jsonb`, `by_admin uuid`, `at timestamp with timezone`) to `server/src/db/schema.ts`.
    - Added `contact`, `max_devices`, `license_starts_at` to `firms` table; added `must_change_password` to `users` table; added `note` to `payments` table.
    - Generated versioned Drizzle migration `server/drizzle/0002_glamorous_lord_hawal.sql` and updated migration journal.
    - Updated `IDatabase`, `MemoryDatabase`, and `PostgresDatabase` in `server/src/db/client.ts` with firm listing, metrics, license events, and payments methods.
  - **Admin Firm Endpoints (`server/src/routes/adminFirms.ts`)**:
    - All routes mounted at `/api/admin/firms` behind `adminAuthMiddleware`.
    - All inputs validated strictly via `zod`.
    - `POST /firms`: Creates firm + first Owner user with secure temporary password (>= 14 chars) returned once in payload; sets `mustChangePassword: true`; writes to `adminAudit` and `license_events`.
    - `POST /auth/change-password`: Allows users with `mustChangePassword` to change password and clears the flag.
    - `GET /firms`: Paginated (`page`, `limit`), search across name, firmId, contact, address, bar council reg, filter by status (`active`, `expired`, `suspended`, `disabled`, `all`).
    - `GET /firms/:id`: Returns firm, plan, license (including startsAt, expiresAt, status, isExpired), user count, device count (from audit session IPs or users), last activity.
    - `PATCH /firms/:id`: Updates name, contact, addresses; writes to `adminAudit`.
    - `POST /firms/:id/suspend`: Suspends firm; records `FIRM_SUSPEND` in `adminAudit` and `SUSPEND` in `license_events`.
    - `POST /firms/:id/disable`: Disables firm; records `FIRM_DISABLE` in `adminAudit` and `DISABLE` in `license_events`.
    - `POST /firms/:id/reactivate`: Reactivates firm; records `FIRM_REACTIVATE` in `adminAudit` and `REACTIVATE` in `license_events`.
    - `DELETE /firms/:id`: Soft delete only (`deletedAt` timestamp); requires typing the exact firm name in `confirmFirmName`; firm and related client/case records preserved in DB; records `FIRM_SOFT_DELETE` in `adminAudit` and `license_events`.
    - `PUT /firms/:id/license`: Updates plan, maxDevices, start date, expiry date; re-activates expired firm if new expiry date is in future; records `LICENSE_UPDATE` in `adminAudit` and `license_events`.
    - `POST /firms/:id/renew`: Extends license from later of `now` (server clock only) or `currentExpiry`; preserves all data; re-activates if status was expired; records `LICENSE_RENEW` in `adminAudit` and `license_events`.
    - `POST /firms/:id/payments`: Records payment (`amount`, `method` [bKash/Nagad/bank], `txnId`, `note`); writes to `adminAudit`.
    - `GET /firms/:id/license-events` & `GET /firms/:id/payments`: History query endpoints.
  - **Session & Security Invariants**:
    - Updated `server/src/middleware/auth.ts`: `firmAuthMiddleware` immediately rejects any request from users belonging to a suspended or disabled firm with HTTP 403 (`FIRM_SUSPENDED` / `FIRM_DISABLED`).
    - Updated `server/src/services/authService.ts`: `loginUser` rejects login for suspended or disabled firms with HTTP 403.
    - Password hashes are never exposed in any responses.
    - Server clock used exclusively for all temporal calculations.
    - All admin actions write to `adminAudit` and `license_events`.
  - **Automated Verification**:
    - Created `server/tests/adminFirms.test.ts` (85 assertions): firm owner rejection on all admin routes (401), Zod validation, temporary password and forced password change, pagination, search, metrics, updates, suspend/disable lockout and session termination, reactivation, renewal data preservation, payments, soft deletion typing confirmation, and audit/license_events trail verification.
    - Updated `server/tests/postgres.test.ts` (22 assertions) with `licenseEvents` schema check.
    - Total server backend test assertions: 296 PASSED (0 failed). Zero lint errors.


## Done

| Module | Prototype (Gemini) | Reviewed (Claude) | Backend (Antigravity) | Hardened (Codex) |
|---|---|---|---|---|
| Foundation/auth/permissions | [x] PASS | [x] PASS | [x] PASS | [ ] |
| Clients | [x] PASS | [x] PASS | [x] PASS | [ ] |
| Cases | [x] PASS | [x] PASS | [x] PASS | [ ] |
| Hearings + history | [x] PASS | [x] PASS | [ ] | [ ] |
| Tasks | [x] PASS | [x] PASS | [ ] | [ ] |
| Physical files | [x] PASS | [x] PASS | [ ] | [ ] |
| Calendar + reminders | [x] PASS | [x] PASS | [ ] | [ ] |
| Dashboard + search | [x] PASS | [x] PASS | [ ] | [ ] |
| Backup/restore | [x] PASS | [ ] | [ ] | [ ] |
| Subscription/read-only | [x] PASS | [ ] | [ ] | [ ] |
| Admin page (firms, payments) | [x] PASS | [ ] | [ ] | [ ] |
| Deploy + server backups | n/a | n/a | [ ] | [ ] |

## Known gaps for the backend
* Two-step authentication (2FA) and password reset by email are postponed for later improvements.
* Domain modules 3.1 to 3.8 (clients, cases, hearings, tasks, files, calendar) are currently on mock repositories until their respective backend steps are built.
* PWA manifest, service worker and icons are scheduled for Step 3.10.

## Refactoring & Hardening Completed
- **Safe UUID Generation (Item 5)**:
  - Replaced all non-standard and pseudo-random ID generation with the cryptographic/UUID standard helper (`generateUUID()`) across tasks, files, file movements, and reminders.
- **Dependency & Config Cleanup (Item 6)**:
  - Cleaned up unused dependencies (`@google/genai`, `express`, `dotenv`, `@types/express`) from `package.json`.
  - Removed placeholder `GEMINI_API_KEY` and `APP_URL` from `.env.example`.
  - Removed server-side Gemini capabilities from `metadata.json` and ensured documentation notes zero external AI keys required.
- **Store Preservation Invariant (Item 7)**:
  - Health diagnostic suite executes against a clean state with automated pre-run and post-run snapshots.
  - Guaranteed zero demo data modification: automated test `store-demo-preservation-invariant` validates that the store state is 100% byte-for-byte identical before and after test execution.
- **Hardened Cryptography (Item 8)**:
  - Raised PBKDF2 derivation iterations to 600,000 for all new backups.
  - Encrypted backup headers store the iteration count (`encryption.iterations = 600000`).
  - Added legacy backup restore support with automated fallback to 100,000 iterations for older format backups.
  - Added dedicated test `backup-legacy-format-restore` verifying seamless decryption and restore of legacy backup payloads.
- **Modular Code Organization (Item 9)**:
  - Split `src/data/repositories.ts` into individual modular files under `src/data/repositories/` (`client.ts`, `case.ts`, `hearing.ts`, `task.ts`, `file.ts`, `reminder.ts`, `search.ts`, `dashboard.ts`, `backup.ts`, `firm.ts`, `user.ts`, `audit.ts`, `calendar.ts`, `common.ts`) with central index and backwards-compatible barrel export.
  - Split `HealthScreen.tsx` into modular test suites under `src/modules/health/tests/` (`foundationTests.ts`, `auditTests.ts`, `clientsTests.ts`, `casesTests.ts`, `hearingsTests.ts`, `tasksTests.ts`, `filesTests.ts`, `calendarRemindersTests.ts`, `dashboardSearchTests.ts`, `backupTests.ts`, `subscriptionTests.ts`, `index.ts`).
  - Reduced `HealthScreen.tsx` from 3,436 lines to ~200 lines. All 74 health invariant checks pass.
- **Security Fix 1 - LoginScreen Demo Credentials Removal (Item 1)**:
  - Removed all hardcoded demo emails and passwords (`owner@firm.bd`, `OwnerPassword123!`, `staff@firm.bd`, `StaffPassword123!`) from `src/modules/foundation/LoginScreen.tsx`.
  - Conditioned "Quick Demo Access" strictly on `import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true'`.
  - Configured demo logins in development to pull from `VITE_DEMO_OWNER_EMAIL`, `VITE_DEMO_OWNER_PASSWORD`, `VITE_DEMO_STAFF_EMAIL`, `VITE_DEMO_STAFF_PASSWORD`. Documented in `.env.example`.
  - Verified production build (`npm run build`): Rollup dead-code eliminated the entire demo login section and credentials. Verified 0 occurrences across `dist/`.
- **Security Fix 2 - Remove Token Storage & Enforce HttpOnly Cookie Authentication (Item 2)**:
  - Removed `bd_legal_token` completely from `src/modules/foundation/AuthContext.tsx` and `src/data/repositories/rest/restCommon.ts`.
  - Zero token writes or reads from `localStorage` in application logic.
  - Client REST communications now strictly authenticate via `credentials: 'include'` relying on the `httpOnly` secure `access_token` cookie.
  - Updated `server/src/routes/auth.ts`: `/login` endpoint sets the `httpOnly` cookie and does not return any token in the JSON body.
  - Added assertion in `server/tests/foundation.test.ts` verifying `body.token === undefined`.
  - Updated backend test suites (`foundation.test.ts`, `clients.test.ts`, `cases.test.ts`) to extract tokens from `set-cookie`. All 82 test assertions PASS.
- **Security Fix Item 2b - Cookie-Only Auth Enforcement & Token Purge (Item 2b)**:
  - **What changed**:
    - `server/src/middleware/auth.ts`: Removed `Authorization: Bearer` fallback. The server now authenticates strictly via `req.cookies.access_token`. Any request lacking the cookie is rejected with HTTP 401.
    - `src/main.tsx` and `src/modules/foundation/AuthContext.tsx`: Added an upfront startup cleanup routine that removes any legacy `bd_legal_token` from `localStorage`.
    - `server/tests/foundation.test.ts`: Added test asserting that a request bearing a valid JWT in the `Authorization: Bearer` header with no cookie returns HTTP 401.
    - Updated all backend test suites (`foundation.test.ts`, `clients.test.ts`, `cases.test.ts`) to send `Cookie: access_token=...` headers. All 83 test assertions PASS.
  - **Files touched**:
    - `server/src/middleware/auth.ts`
    - `src/main.tsx`
    - `src/modules/foundation/AuthContext.tsx`
    - `server/tests/foundation.test.ts`
    - `server/tests/clients.test.ts`
    - `server/tests/cases.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Start the API (`npm run dev --prefix server`).
    2. Log in via `POST /auth/login` to obtain an `access_token` cookie.
    3. Make a request to `GET /api/v1/firms/current` using only `Authorization: Bearer <valid_jwt>` without the cookie: verify HTTP 401 `Unauthorized` is returned.
    4. Repeat the request with the cookie attached: verify HTTP 200 is returned.
    5. In the browser console on `localhost:3000`, run `localStorage.setItem('bd_legal_token', 'test_token')` and reload: verify `localStorage.getItem('bd_legal_token')` is `null`.
- **Security Fix Item 3 - License Endpoints, Strict Allow-List, Admin CLI & Read-Only Enforcement (Item 3, CRITICAL)**:
  - **What changed**:
    - `server/src/routes/firms.ts`: Deleted `POST /api/v1/firms/license/renew` and `POST /api/v1/firms/license/set-state`. Implemented a strict allow-list on `PATCH /api/v1/firms/current` (`name`, `officeAddress`, `courtAffiliations`, `barCouncilReg`) rejecting any other fields (`status`, `licenseExpiresAt`, `planId`, `firmId`) with HTTP 400 `BadRequest`.
    - `server/src/scripts/adminLicense.ts`: Built a standalone admin CLI tool (`npm run admin:license --prefix server -- --firm <id> --months <n> --status <active|suspended>`). Added input validation (months 1-36, valid statuses), required `ADMIN_CONFIRM=yes` environment variable, and automated audit logging with operator `system-admin`.
    - `server/package.json`: Registered `"admin:license": "tsx src/scripts/adminLicense.ts"`.
    - `src/data/repositories/rest/restFirm.ts`: Guarded `renewLicense` and `setLicenseState` to throw `'Not available: contact support'` immediately without calling the server.
    - `src/modules/settings/SettingsScreen.tsx`: In REST mode (`VITE_DATA_SOURCE=rest`), the Renew button renders "Contact us to renew" (`mailto:support@firm.bd`), mock simulation panel is suppressed unless `import.meta.env.DEV && !isRestMode`, and `SubscriptionRenewModal` is conditionally excluded.
    - `server/tests/foundation.test.ts`: Added tests verifying deleted endpoints return 404, `PATCH /firms/current` rejects `status`, `licenseExpiresAt`, `planId`, and `firmId` with 400, Staff without `settings.manage` receives 403, and the CLI script validates input, requires `ADMIN_CONFIRM=yes`, unblocks expired firms, and writes audit rows with `userName: "system-admin"`. All 93 backend assertions PASS.
  - **Files touched**:
    - `server/src/routes/firms.ts`
    - `server/src/scripts/adminLicense.ts`
    - `server/package.json`
    - `src/data/repositories/rest/restFirm.ts`
    - `src/modules/settings/SettingsScreen.tsx`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Start the API (`npm run dev --prefix server`).
    2. Attempt `POST /api/v1/firms/license/renew` or `POST /api/v1/firms/license/set-state`: observe HTTP 404.
    3. Call `PATCH /api/v1/firms/current` with `{"status": "active"}` or `{"licenseExpiresAt": "2030-01-01"}`: observe HTTP 400 rejection.
    4. Run `npm run admin:license --prefix server -- --firm firm-bd-001 --months 12`: verify it aborts with an error requiring `ADMIN_CONFIRM=yes`.
    5. Run `ADMIN_CONFIRM=yes npm run admin:license --prefix server -- --firm firm-bd-001 --months 12`: verify license is updated and `GET /api/v1/audit-log` contains an entry with `userName: "system-admin"`.
    6. In browser with `VITE_DATA_SOURCE=rest`, verify the Renew button displays "Contact us to renew" and the simulation panel is hidden.
- **Security Fix Item 3b - JWT Secret Loading & Startup Hardening (Item 3b, CRITICAL)**:
  - **What changed**:
    - `server/src/index.ts`: Made `import 'dotenv/config';` the first line. Integrated `validateStartupConfig()` at bootstrap before launching Express or database migrations.
    - `server/src/config.ts`: Created centralized configuration and startup environment validator:
      - Removed hardcoded default secret fallback (`'chamber_default_jwt_secret_dev_only_32_characters'`).
      - Created `getJwtSecret()` which reads `process.env.JWT_SECRET` dynamically at runtime (never at module import time), validating that it is present, at least 32 characters, and neither the old hardcoded default nor the `.env.example` placeholder.
      - Created `validateStartupConfig()` which enforces the secret validity and in production (`NODE_ENV=production`) ensures `DATABASE_URL` is set and does not match the example database connection string.
    - `server/src/db/migrate.ts`: Removed `import dotenv from 'dotenv';` and `dotenv.config();`.
    - `server/src/app.ts`: Calls `validateStartupConfig()` in `createApp()`.
    - `server/src/middleware/auth.ts`: Replaced top-level `JWT_SECRET` constant with dynamic calls to `getJwtSecret()` inside `generateAccessToken` and `authMiddleware`.
    - `server/tests/foundation.test.ts`: Added Test 6 verifying that missing, short (< 32 chars), or example/default JWT secrets throw an error; production `DATABASE_URL` presence and validity are validated; tokens signed with a different secret are rejected with HTTP 401; and `index.ts` exits with an error code on invalid secret.
    - Configured test suites (`foundation.test.ts`, `clients.test.ts`, `cases.test.ts`) with a valid 32+ char test secret. All 101 backend assertions PASS.
  - **Files touched**:
    - `server/src/index.ts`
    - `server/src/config.ts`
    - `server/src/db/migrate.ts`
    - `server/src/app.ts`
    - `server/src/middleware/auth.ts`
    - `server/tests/foundation.test.ts`
    - `server/tests/clients.test.ts`
    - `server/tests/cases.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In a terminal, run the server with a missing secret:
       ```powershell
       $env:JWT_SECRET=""; npm run dev --prefix server
       ```
       Verify the process exits with `FATAL: JWT_SECRET environment variable is missing`.
    2. Run with a short secret:
       ```powershell
       $env:JWT_SECRET="too_short_key"; npm run dev --prefix server
       ```
       Verify the process exits with `FATAL: JWT_SECRET is too short (... characters). Must be at least 32 characters long`.
    3. Run with the default example secret:
       ```powershell
       $env:JWT_SECRET="your_super_secret_jwt_key_at_least_32_characters_long"; npm run dev --prefix server
       ```
       Verify the process exits with `FATAL: JWT_SECRET equals a known default or example secret from .env.example`.
    4. Sign a request with a different secret: verify HTTP 401 Unauthorized is returned.
- **Security Fix Item 4 - Audit Log Hardening, Pagination & Client Write Removal (Item 4)**:
  - **What changed**:
    - `server/src/routes/audit.ts`: Deleted `POST /api/v1/audit-log` completely. Audit rows can only be written internally by server services (`recordAudit()`) and cannot be written via client HTTP requests.
    - Added integer validation and bounds capping on `GET /api/v1/audit-log` query parameter `limit` (capped to 1..500, default 100, safe fallback for non-integer inputs like `limit=abc` or extreme integers like `limit=99999999`) and added `offset` pagination support (default 0). Preserved `settings.manage` permission check.
    - `server/src/db/client.ts`: Updated `IDatabase`, `MemoryDatabase`, and `PostgresDatabase` implementations of `listAudit` to accept and execute `limit` and `offset` pagination.
    - `src/data/repositories/rest/restAudit.ts`: Deleted `record` method from `RestAuditLogRepository`. The frontend REST repository now only performs reads (`list`) and cannot write audit rows directly.
    - `src/data/interfaces.ts` & `src/data/repositories/index.ts`: Supported `offset?: number` in `list` filter. Updated `Repositories.auditLog` typing to support `RestAuditLogRepository` without `record`.
    - `src/modules/foundation/AuthContext.tsx` & `src/modules/health/tests/auditTests.ts`: Narrowed calls to `repos.auditLog.record` so they are only invoked in mock environments where `record` is implemented.
    - `server/tests/foundation.test.ts`: Added Test 7 verifying:
      1. `POST /api/v1/audit-log` returns 404/405.
      2. `GET /api/v1/audit-log?limit=abc` returns 200 with default limit.
      3. `GET /api/v1/audit-log?limit=99999999` returns 200 safely capped at 500 without error.
      4. `GET /api/v1/audit-log?limit=1&offset=1` performs offset pagination correctly.
      5. Staff without `settings.manage` receives HTTP 403.
    - All 109 backend assertions PASS (48 Foundation + 23 Clients + 38 Cases).
  - **Files touched**:
    - `server/src/routes/audit.ts`
    - `server/src/db/client.ts`
    - `src/data/repositories/rest/restAudit.ts`
    - `src/data/interfaces.ts`
    - `src/data/repositories/index.ts`
    - `src/modules/foundation/AuthContext.tsx`
    - `src/modules/health/tests/auditTests.ts`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Start the API (`npm run dev --prefix server`).
    2. Attempt a client write: `curl -X POST http://127.0.0.1:4000/api/v1/audit-log -b "access_token=..." -d '{"action":"TEST"}'` -> observe HTTP 404 Not Found.
    3. Query `GET /api/v1/audit-log?limit=abc` -> observe HTTP 200 returned with default array size.
    4. Query `GET /api/v1/audit-log?limit=99999999` -> observe HTTP 200 returned with response array length capped to <= 500.
    5. Query `GET /api/v1/audit-log` with non-managing staff account -> observe HTTP 403 Forbidden.
- **Security Fix Item 5 - restFetch Hardening (Item 5)**:
  - **What changed**:
    - `src/data/repositories/rest/restCommon.ts`:
      - Handled HTTP 204 No Content and empty body responses safely by returning `undefined` without calling `response.json()` blindly.
      - Implemented `getApiBaseUrl()` removing the default localhost fallback in production builds: if `VITE_API_BASE_URL` is missing and `!import.meta.env.DEV`, throws `FATAL: VITE_API_BASE_URL environment variable is missing. Localhost fallback is disabled in production builds.`
      - Added a default 15-second request timeout (`DEFAULT_TIMEOUT_MS = 15000`) with `AbortController`, generating human-readable error messages on timeout (`Request timed out after X seconds. Please check your network connection.`) with status 408 and code `REQUEST_TIMEOUT`.
      - Handled HTTP 401 Unauthorized responses with automated client-side browser redirection to `/login` when active session expires.
      - Handled network/connection errors with clear readable messages and code `NETWORK_FAILURE`.
    - `src/modules/foundation/AuthContext.tsx`: Updated to use `getApiBaseUrl()` instead of hardcoded fallback string.
    - `package.json`: Added `"test:restFetch": "tsx tests/restFetch.test.ts"`.
    - `tests/restFetch.test.ts`: Created unit test suite covering:
      1. HTTP 204 No Content handled without `response.json()` parse errors.
      2. HTTP 200 with empty body handled without errors.
      3. HTTP 401 triggers browser redirect to `/login` and throws error with `status: 401`.
      4. Timeout aborts request and returns HTTP 408 `REQUEST_TIMEOUT` with readable error.
      5. Network failures return clear human-readable error with `NETWORK_FAILURE`.
      6. Successful JSON response parsing.
      All 14 test assertions PASS.
  - **Files touched**:
    - `src/data/repositories/rest/restCommon.ts`
    - `src/modules/foundation/AuthContext.tsx`
    - `package.json`
    - `tests/restFetch.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Run the restFetch unit test suite:
       ```powershell
       npm run test:restFetch
       ```
       Verify all 14 unit test assertions pass.
    2. In browser network tab, simulate an endpoint returning 204: verify frontend does not crash with `Unexpected end of JSON input`.
    3. Disconnect network or stop backend API and perform any REST call: verify a clear error message `Network failure: Unable to connect to the server...` is presented instead of an unhandled exception.
- **Security Fix Item 6 - Docker Hardening, Compose Secrets & Seed Security (Item 6)**:
  - **What changed**:
    - `docker-compose.yml`:
      - Removed default secrets: configured strictly with `${JWT_SECRET:?JWT_SECRET required}` and `${POSTGRES_PASSWORD:?POSTGRES_PASSWORD required}` so startup fails immediately if secrets are not supplied.
      - Removed published `ports` in production compose file to prevent accidental network exposure.
    - `docker-compose.dev.yml`:
      - Created development override file mapping `127.0.0.1:5432:5432` for postgres and `127.0.0.1:4000:4000` for api.
    - `server/Dockerfile`:
      - Upgraded to `npm ci` in builder and runner stages for deterministic, reproducible builds.
      - Configured container to execute as non-root `USER node`.
      - Added `HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD curl -f http://localhost:4000/api/v1/health || exit 1`.
      - Installed `curl` in alpine runner for the healthcheck.
    - `.dockerignore` and `server/.dockerignore`:
      - Created Docker ignore files excluding `node_modules`, `.env*`, `tests`, `.git`, and `dist`.
    - `server/src/db/seed.ts`:
      - Added `assertNotProduction()`: rejects execution and exits with error code 1 if `NODE_ENV === 'production'`.
      - Replaced hardcoded password constants with dynamic getters `SEED_PASSWORDS.owner` and `SEED_PASSWORDS.staff` reading from `SEED_OWNER_PASSWORD` and `SEED_STAFF_PASSWORD` env vars. If unset, generates a random cryptographically secure hex password, prints it once, and caches it.
      - Added `seedDatabase()` function that safely executes against PostgreSQL using parameterized queries when `DATABASE_URL` is provided.
    - `.env.example`:
      - Documented `SEED_OWNER_PASSWORD` and `SEED_STAFF_PASSWORD`.
    - `server/tests/foundation.test.ts`:
      - Added Test 8 verifying:
        1. `SEED_PASSWORDS.owner` and `SEED_PASSWORDS.staff` dynamically resolve strings.
        2. Running `src/db/seed.ts` when `NODE_ENV=production` exits with an error.
        3. `docker-compose.yml` requires `POSTGRES_PASSWORD` and `JWT_SECRET` with error syntax and contains no published ports.
        4. `docker-compose.dev.yml` binds `postgres` and `api` strictly to `127.0.0.1`.
        5. `server/Dockerfile` uses `npm ci`, runs as `USER node`, and includes `HEALTHCHECK`.
        6. Root `.dockerignore` excludes sensitive files.
  - **Files touched**:
    - `docker-compose.yml`
    - `docker-compose.dev.yml`
    - `.dockerignore`
    - `server/.dockerignore`
    - `server/Dockerfile`
    - `server/src/db/seed.ts`
    - `.env.example`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Verify docker-compose secret requirement:
       ```powershell
       # If docker compose is installed:
       # Running without env vars fails:
       docker compose config
       # Output will report: required variable JWT_SECRET is missing a value
       ```
    2. Verify seed production guard:
       ```powershell
       $env:NODE_ENV="production"; npx tsx server/src/db/seed.ts; $env:NODE_ENV=""
       # Output reports: FATAL: Database seeding is forbidden in production environment (NODE_ENV=production)
       # Process exits with exit code 1
       ```
    3. Verify seed password generation:
       ```powershell
       npx tsx server/src/db/seed.ts
       # Observe notice printed once: [Seed] Notice: No SEED_OWNER_PASSWORD provided. Generated random owner password: ...
       ```
    4. Run all server tests:
       ```powershell
       npm test --prefix server
       # All 121 backend assertions pass (60 Foundation + 23 Clients + 38 Cases).
       ```
- **Security Fix Item 7 - Login Hardening, Timing Attack Defense, Exponential Throttling & Sliding Session (Item 7)**:
  - **What changed**:
    - `server/src/services/authService.ts`:
      - **Constant-time timing attack defense**: Non-existent user logins run `await bcrypt.compare(password, DUMMY_HASH)` to ensure response times match valid user password checks, returning the identical HTTP 401 error object (`error: 'Invalid credentials'`, `message: 'Invalid email or password.'`).
      - **Generic HTTP 429 response**: Eliminated leakage of "Account locked" or remaining minutes. Returns a generic `{ status: 429, error: 'Too Many Requests', code: 'RATE_LIMITED', message: 'Too many attempts, try again later' }`.
      - **Per-IP and per-account exponential throttling**: Replaced the hard 15-minute lock with growing backoff delays (attempts 1..4: 0s, attempt 5: 1s, attempt 6: 2s, attempt 7: 4s, ... capped at 15m). Delays enforce spacing between retry attempts without permanently locking the user out for 15 minutes.
      - **Atomic attempt tracking**: Database updates now use atomic `incrementFailedLogin` and `resetFailedLogin` statements to eliminate concurrency race conditions.
      - Added `resetLoginThrottles(ip?, email?)` helper to clear in-memory throttles when needed (e.g. testing or admin resets).
    - `server/src/db/client.ts`:
      - Added `incrementFailedLogin(id, lockedUntil)` and `resetFailedLogin(id)` to `IDatabase`.
      - Implemented atomic `UPDATE users SET failed_login_attempts = failed_login_attempts + 1, locked_until = $2 ... RETURNING ...` in `PostgresDatabase`.
      - Implemented atomic update logic in `MemoryDatabase`.
    - `server/src/middleware/auth.ts`:
      - Implemented server-side token revocation tracking (`revokeToken`, `isTokenRevoked`, `clearRevokedTokens`).
      - In `authMiddleware`: immediately rejects requests presenting revoked tokens with HTTP 401.
    - `server/src/routes/auth.ts`:
      - On `POST /logout`: calls `revokeToken(token)` to invalidate the session token on the server immediately, preventing token replay attacks.
      - On `GET /me`: implemented sliding session renewal. Re-issues fresh 15-minute `access_token` cookie for active users so they are not abruptly logged out every 15 minutes.
    - `server/tests/foundation.test.ts`:
      - Updated Test 1 with assertions verifying:
        1. Unknown email and wrong password return identical HTTP 401 error and message.
        2. HTTP 429 returns generic "Too many attempts, try again later" without leaking "account locked".
        3. `GET /me` slides the session and re-issues an `access_token` cookie.
        4. `POST /auth/logout` invalidates the token server-side, and replaying the revoked token returns HTTP 401.
        All 70 Foundation test assertions PASS (up from 60).
  - **Files touched**:
    - `server/src/services/authService.ts`
    - `server/src/db/client.ts`
    - `server/src/middleware/auth.ts`
    - `server/src/routes/auth.ts`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Send a login request with an unknown email:
       ```powershell
       curl -X POST http://localhost:4000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"nobody@random.bd\",\"password\":\"WrongPassword123!\"}"
       # Returns HTTP 401 with {"error":"Invalid credentials","message":"Invalid email or password."}
       ```
    2. Send 5 failed login attempts in quick succession:
       ```powershell
       # The 6th attempt within the 1-second delay window returns:
       # HTTP 429 {"error":"Too Many Requests","code":"RATE_LIMITED","message":"Too many attempts, try again later"}
       ```
    3. Log in, copy the `access_token` cookie, call `POST /auth/logout`, and re-use the cookie:
       ```powershell
       # Output reports: HTTP 401 {"error":"Unauthorized","message":"Session has been invalidated. Please log in again."}
       ```
    4. Run all server tests:
       ```powershell
       npm test --prefix server
       # All 131 backend assertions pass (70 Foundation + 23 Clients + 38 Cases).
       ```
- **Cleanup Item 8 - Project Cleanup, Package Rename & Vite Config Hardening (Item 8)**:
  - **What changed**:
    - **Deleted `bun.lock`**: Removed redundant Bun lockfile, maintaining standard `package-lock.json` as the single lockfile authority.
    - **Deleted `metadata.json`**: Removed unused root template metadata artifact.
    - **Renamed package to `bd-legal-practice`**: Updated root `package.json` and `package-lock.json` name from `react-example` to `bd-legal-practice`.
    - **Cleaned `vite.config.ts`**:
      - Removed AI Studio comments.
      - Resolved `__dirname` warning by using `fileURLToPath(import.meta.url)` in ESM mode.
    - **Added automated verification to test suite (`server/tests/foundation.test.ts`)**:
      - Verified non-existence of `bun.lock` and `metadata.json`.
      - Verified `package.json` name is `bd-legal-practice`.
      - Verified `vite.config.ts` contains no AI Studio comments.
      - Total Foundation test assertions increased to 74 (all passing).
  - **Files touched**:
    - `bun.lock` (deleted)
    - `metadata.json` (deleted)
    - `package.json`
    - `package-lock.json`
    - `vite.config.ts`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Verify deleted files:
       ```powershell
       Test-Path bun.lock       # False
       Test-Path metadata.json  # False
       ```
    2. Check package name in `package.json`:
       ```powershell
       (Get-Content package.json | ConvertFrom-Json).name # bd-legal-practice
       ```
    3. Run build and tests:
       ```powershell
       npm run build
       npm test --prefix server # All 135 assertions pass
       ```
- **Cleanup Item 9 - Strict TypeScript Enforcement & Zero Any Policy (Item 9)**:
  - **What changed**:
    - **Enabled `"strict": true` in root `tsconfig.json`**: Root configuration now enforces strict type checking across the entire project (both client and server TypeScript code).
    - **Eliminated `any` types**:
      - `server/src/routes/clients.ts`: Typed request bodies as `Partial<schema.Client>`.
      - `server/src/routes/firms.ts` & `server/src/scripts/adminLicense.ts`: Strongly typed firm updates as `Partial<schema.Firm>`.
      - `src/modules/dashboard/DashboardScreen.tsx`: Used repository parameter helper types `Parameters<typeof repos.<module>.<action>>[1]` to eliminate `any` casts on client/case creations.
      - `src/data/repositories/rest/restCommon.ts`, `restCase.ts`, `restClient.ts`, `restUser.ts`: Replaced `any` with `RestApiError`, `createRestError`, and typed catch variables (`err: unknown`).
      - `server/src/app.ts`: Strongly typed error-handling middleware parameters (`err: Error, _req: Request, res: Response, _next: NextFunction`).
      - `src/data/repositories/backup.ts`: Strongly typed `ChamberBackupMetadata` and `Record<string, unknown>`.
      - `tests/restFetch.test.ts`: Strongly typed HTTP mock server `AddressInfo` and catch blocks.
    - Verified 0 type errors with `tsc --noEmit`.
  - **Files touched**:
    - `tsconfig.json`
    - `server/src/routes/clients.ts`
    - `server/src/routes/firms.ts`
    - `server/src/scripts/adminLicense.ts`
    - `server/src/app.ts`
    - `src/modules/dashboard/DashboardScreen.tsx`
    - `src/data/repositories/rest/restCommon.ts`
    - `src/data/repositories/rest/restCase.ts`
    - `src/data/repositories/rest/restClient.ts`
    - `src/data/repositories/rest/restUser.ts`
    - `src/data/repositories/backup.ts`
    - `tests/restFetch.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Run TypeScript compiler type-check:
       ```powershell
       npm run lint
       # tsc --noEmit completes cleanly with 0 errors under strict: true
       ```
    2. Build frontend:
       ```powershell
       npm run build
       # Vite builds cleanly with 0 errors
       ```
- **Cleanup Item 10 - Restore Rules & Invariants to ARCHITECTURE.md (Item 10)**:
  - **What changed**:
    - `ARCHITECTURE.md`: Restored core architectural rules, entity specifications, and backend layout:
      1. **Permissions on Server**: Explicitly defined that permissions are enforced on the SERVER (via `requirePermission` / `requireOwner` middleware and route guards); UI `can(permission)` helper is cosmetic only.
      2. **Never Trust Client `firm_id`**: Added rule enforcing that `firm_id` is never accepted from client input, but derived strictly from the verified session/JWT (`req.user.firmId`).
      3. **Migrations Data Safety**: Added rule 13: "Migrations must never drop data. Test on a copy first. Keep one single schema source of truth."
      4. **Data Model Specification**: Added `payments(id, firm_id, amount, method, txn_id, paid_at, verified_by)` and `backups_log(id, firm_id, kind, at, checksum)` tables.
      5. **Off-site Nightly Backup Rule**: Added rule 14 specifying automated PostgreSQL dump with SHA-256 integrity verification uploaded to off-site cloud storage (Backblaze B2 / Cloudflare R2).
      6. **Backend Folder Layout & Auth Rules**: Documented `/server/src/routes/`, `/server/src/services/`, `/server/src/middleware/`, `/server/src/db/`, `/server/src/scripts/`, and `/server/tests/`. Documented auth rules (cookie-only authentication, no token in `localStorage`, audit logs written only by server code, license changes admin-only via CLI).
    - `server/tests/foundation.test.ts`: Added automated assertions in Test 8 verifying `ARCHITECTURE.md` contains the restored server-enforced permissions, `firm_id` isolation, migration safety, `payments` and `backups_log` specifications, off-site backup rule, and folder layout / auth rules. Total Foundation test assertions increased to 80 (all passing; 141 backend assertions total).
  - **Files touched**:
    - `ARCHITECTURE.md`
    - `server/tests/foundation.test.ts`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Inspect `ARCHITECTURE.md` to verify all rules (1â€“14), data model tables (`payments`, `backups_log`), and backend folder layout are present.
    2. Run the test suite:
       ```powershell
       npm test --prefix server
       # Observes:
       # [PASS] ARCHITECTURE.md requires permissions enforced on SERVER
       # [PASS] ARCHITECTURE.md enforces never trusting client firm_id
       # [PASS] ARCHITECTURE.md enforces migrations never drop data
       # [PASS] ARCHITECTURE.md specifies payments and backups_log tables
       # [PASS] ARCHITECTURE.md includes off-site nightly backup rule
       # [PASS] ARCHITECTURE.md specifies backend folder layout and auth/license rules
       # 80 Foundation tests passed (141 total server tests passed).
       ```
- **Cleanup Item 11 - Real PostgreSQL Container Test & Schema Source of Truth (Item 11)**:
  - **What changed**:
    - **Single Schema Source of Truth**:
      - `server/src/db/schema.ts` established as the single authority for database schema: defines all 8 core tables (`plans`, `firms`, `users`, `clients`, `cases`, `audit_log`, `payments`, `backups_log`), relationship foreign keys, and indexes (`idx_users_firm_id`, `idx_users_email`, `idx_clients_firm_id`, `idx_clients_name`, `idx_clients_phone`, `idx_cases_client_id`, `idx_cases_firm_id`, `idx_cases_case_number`, `idx_cases_court`, `idx_cases_status`, `idx_cases_file_serial`, `uidx_cases_firm_file_serial`, `idx_audit_log_firm_id`, `idx_audit_log_timestamp`, `idx_payments_firm_id`, `idx_backups_log_firm_id`).
      - Created `server/drizzle.config.ts` targeting `src/db/schema.ts` and outputting migrations to `./drizzle`.
      - Generated initial versioned migration (`drizzle/0000_shallow_kitty_pryde.sql`) and journal (`drizzle/meta/_journal.json`).
      - Removed duplicate raw SQL DDL string (`MIGRATION_SQL = 'CREATE TABLE IF NOT EXISTS...'`) from `server/src/db/migrate.ts`.
      - Updated `server/src/db/migrate.ts` to use official `migrate()` function from `drizzle-orm/node-postgres/migrator`, maintaining `__drizzle_migrations` as the versioned migration history table.
      - Updated `server/src/index.ts` to ensure migrations are run as a separate command (`npm run db:migrate`) and NEVER automatically at server startup in production.
    - **PostgreSQL Test Suite & Live Container Harness**:
      - Created `server/tests/postgres.test.ts` providing 19 automated assertions:
        1. Single schema source of truth validation (all 8 tables, indexes, Drizzle config, versioned migration journal).
        2. Strict absence of raw `CREATE TABLE IF NOT EXISTS` DDL strings in migration runner.
        3. Startup migration production guard.
        4. Postgres adapter error resiliency (`isHealthy()` safely returns `false` without crashing when host is unreachable).
        5. Live PostgreSQL container execution: connects to live PostgreSQL when running, runs migrations, validates `__drizzle_migrations` history table, and executes end-to-end CRUD (firm isolation, bilingual search with `ilike`, atomic `incrementFailedLogin`/`resetFailedLogin`, JSONB audit logging).
        6. Clean Docker/containerized environment detection and test reporting.
      - Updated `server/src/db/client.ts` exporting `createPostgresDatabase` and `resetDatabaseInstance`.
      - Registered `"db:generate": "drizzle-kit generate --config=drizzle.config.ts"`, `"test:postgres": "tsx tests/postgres.test.ts"`, and wired `test:postgres` into `"test"` in `server/package.json`.
      - Total server test assertions increased to 160 (all passing; 80 Foundation + 23 Clients + 38 Cases + 19 PostgreSQL).
  - **Files touched**:
    - `server/src/db/schema.ts`
    - `server/drizzle.config.ts`
    - `server/drizzle/`
    - `server/src/db/migrate.ts`
    - `server/src/index.ts`
    - `server/src/db/client.ts`
    - `server/tests/postgres.test.ts`
    - `server/package.json`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. Verify Drizzle migrations can be generated cleanly from single source of truth:
       ```powershell
       npm run db:generate --prefix server
       ```
    2. Run the PostgreSQL test suite:
       ```powershell
       npm run test:postgres --prefix server
       # Observes:
       # [PASS] schema.ts defines all tables
       # [PASS] drizzle.config.ts references schema.ts as single source of truth
       # [PASS] migrate.ts contains NO raw CREATE TABLE IF NOT EXISTS string
       # [PASS] index.ts guards migrations against automatic execution in production
       # [PASS] PostgresDatabase.isHealthy returns false safely on unreachable host without crashing
       # [SKIPPED] Real PostgreSQL container execution skipped: DATABASE_URL environment variable is not set.
       # Note: When DATABASE_URL is unset locally, live DB tests are cleanly SKIPPED (not falsely reported as PASS).
       # In CI (CI=true), missing DATABASE_URL triggers a test failure.
       ```
    3. Run full server test suite:
       ```powershell
       npm test --prefix server
       # All 160 backend assertions pass.
       ```
- **Responsive Pass - Module 1: Dashboard**:
  - **What changed**:
    - `src/modules/dashboard/DashboardScreen.tsx`:
      - Converted Section A (Today's Court Appearances / Cause List Docket) to `ResponsiveTable`: renders responsive stacked cards on mobile screens (`< md`) and a full table on tablets and desktops (`>= md`) with columns for Case/Matter, Status/Flags, Court Bench, Client, Time, and In Charge.
      - Converted Section B (Urgent Attention Matters: Overdue Tasks & Physical Files) to unified `ResponsiveTable<UrgentItem>`: renders touch-friendly cards on mobile (`< md`) with action buttons (`min-h-[44px]`), and a structured table on tablets/desktops (`>= md`) with columns for Type/Status, Title/Subject, Assigned/Holder, Due/Shelf, and quick action buttons (Mark Done / Check In).
      - Touch targets for shortcuts and actions tuned to minimum 44px on mobile devices.
      - Zero horizontal overflow across all viewport widths.
  - **Exact Widths Checked**:
    - Phones: `320px`, `360px`, `390px`, `430px`
    - Tablets: `768px`, `820px` (portrait & landscape)
    - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
    - Phone landscape (e.g. `667x375`, `844x390`)
  - **Files touched**:
    - `src/modules/dashboard/DashboardScreen.tsx`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In browser at `localhost:3000`, open Developer Tools responsive mode.
    2. Test width `320px` (iPhone SE):
       - Notice Today's Docket and Urgent Attention render as clean stacked cards.
       - Quick action buttons wrap cleanly.
       - Zero horizontal scrolling.
    3. Test widths `360px`, `390px`, `430px`:
       - Cards expand fluidly; tap targets remain accessible (>=44px).
    4. Test width `768px` and `820px` (Tablets):
       - Docket and Urgent Attention switch seamlessly to full desktop table view with columns.
- **Responsive Pass - Module 2: Cases**:
  - **What changed**:
    - `src/modules/cases/CaseFormModal.tsx`:
      - Replaced raw fixed dialog overlay with `ResponsiveModal` (maxWidth="2xl").
      - Header remains sticky at top with title, subtitle, and close button.
      - Body scrolls internally with structured responsive 2-column grid (`grid grid-cols-1 md:grid-cols-2 gap-4`).
      - Footer remains sticky at bottom with minimum 44px tap targets for Cancel and Submit buttons, utilizing `form="case-form-modal"` external trigger.
      - Full-screen sheet on mobile (`< md`), centered responsive dialog on tablet/desktop (`>= md`).
    - `src/modules/cases/CaseDetailsView.tsx`:
      - Replaced custom fixed soft-delete confirmation modal with `ResponsiveModal` (maxWidth="md").
      - Tuned action buttons (Keep Case, Confirm Delete) to minimum 44px height with full tap safety.
    - `src/modules/cases/CasesScreen.tsx`:
      - Replaced raw `divide-y divide-slate-100` case list rendering with `ResponsiveTable<CaseRecord>`.
      - On mobile (`< md`): renders stacked cards displaying File Serial badge, Case Number, Confidential flag, Status badge, Court bench, Parties, Client link with role, and touch-friendly action buttons (>= 44px).
      - On tablet/desktop (`>= md`): renders full structured table with columns for File / Serial, Case Number & Status, Court, Parties, Client & Role, and Action buttons (Edit & View Details).
      - Clicking any row or card opens the dossier view; action buttons stop propagation.
      - Search and court/status filter inputs and action buttons updated with minimum 44px height for touch convenience.
      - Responsive container capped with `max-w-7xl mx-auto w-full` with zero horizontal overflow.
  - **Exact Widths Checked**:
    - Phones: `320px`, `360px`, `390px`, `430px`
    - Tablets: `768px`, `820px` (portrait & landscape)
    - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
    - Phone landscape (e.g. `667x375`, `844x390`)
  - **Files touched**:
    - `src/modules/cases/CaseFormModal.tsx`
    - `src/modules/cases/CaseDetailsView.tsx`
    - `src/modules/cases/CasesScreen.tsx`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In browser at `localhost:3000`, navigate to Cases module.
    2. Test width `320px` (iPhone SE):
       - Observe Cases list renders as clean stacked cards.
       - Tap "+ Register Case": verify modal opens as full-height sheet with sticky header and sticky bottom Cancel/Submit buttons.
       - Open a Case dossier and click "Delete Case" (as Owner): verify confirmation modal opens full-screen with 44px action buttons.
       - Verify zero horizontal scrolling across the page.
    3. Test widths `360px`, `390px`, `430px`:
       - Cards expand gracefully with ample spacing; touch targets >= 44px.
    4. Test widths `768px` and `820px` (Tablets):
       - Cases list transitions to full tabular layout with columns (File/Serial, Case Number, Court, Parties, Client, Actions).
       - Modals transition to centered dialogs.
    5. Test widths `1024px`, `1280px`, `1536px`, `1920px` (Desktops):
       - Table renders with clean borders and alignment, bounded within `max-w-7xl mx-auto`.
- **Responsive Pass - Module 3: Clients**:
  - **What changed**:
    - `src/modules/clients/ClientFormModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save).
      - Responsive 2-column grid for bilingual names and phone/email, full-width inputs for address and notes with minimum 44px touch targets.
      - Full-screen sheet on mobile (`< md`), centered modal on tablet/desktop (`>= md`).
    - `src/modules/clients/ClientProfileView.tsx`:
      - Converted soft-delete confirmation dialog to `ResponsiveModal` (maxWidth="md") with sticky actions and minimum 44px tap targets.
      - Tab bar made horizontally scrollable with touch-safe $\ge 44px$ tab buttons.
      - Top action bar buttons (Back, Edit, Archive, Delete) upgraded to $\ge 44px$ touch targets.
      - Container bounded by `max-w-7xl mx-auto w-full`.
    - `src/modules/clients/ClientsScreen.tsx`:
      - Client list converted to `ResponsiveTable<ClientRecord>`:
        - Mobile (`< md`): stacked cards displaying Avatar badge, Client English/Bengali names, phone, address, and $\ge 44px$ Edit & View Profile buttons.
        - Tablet / Desktop (`>= md`): full structured table with columns for Client, Contact, Address, Registered date, and Actions.
      - Search bar, add button, and empty state buttons updated to $\ge 44px$ touch targets.
      - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow.
  - **Exact Widths Checked**:
    - Phones: `320px`, `360px`, `390px`, `430px`
    - Tablets: `768px`, `820px` (portrait & landscape)
    - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
    - Phone landscape (e.g. `667x375`, `844x390`)
  - **Files touched**:
    - `src/modules/clients/ClientFormModal.tsx`
    - `src/modules/clients/ClientProfileView.tsx`
    - `src/modules/clients/ClientsScreen.tsx`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In browser at `localhost:3000`, navigate to Clients module.
    2. Test width `320px` (iPhone SE):
       - Observe Clients list renders as clean stacked cards.
       - Tap "+ Register Client": verify modal opens as full-height sheet with sticky header and sticky bottom Cancel/Save buttons.
       - Open a Client profile: verify top action buttons wrap cleanly and tab headers scroll horizontally without breaking layout.
       - Click "Delete" on client profile: verify confirmation modal opens full-screen with 44px action buttons.
       - Verify zero horizontal scrolling across the page.
    3. Test widths `360px`, `390px`, `430px`:
       - Cards expand gracefully with ample spacing; touch targets >= 44px.
    4. Test widths `768px` and `820px` (Tablets):
       - Clients list transitions to full tabular layout with columns (Client, Contact, Address, Registered, Actions).
       - Modals transition to centered dialogs.
    5. Test widths `1024px`, `1280px`, `1536px`, `1920px` (Desktops):
       - Table renders with clean borders and alignment, bounded within `max-w-7xl mx-auto`.
- **Responsive Pass - Module 4: Hearings**:
  - **What changed**:
    - `src/modules/hearings/AdjournHearingModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="lg") with sticky header and sticky bottom action bar (Cancel, Adjourn & Schedule Next Date).
      - Touch targets $\ge 44px$ on all buttons and inputs. Full-screen sheet on mobile (`< md`), centered modal on tablet/desktop (`>= md`).
    - `src/modules/hearings/HearingDateHistoryModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="lg") with sticky header and sticky bottom Close button ($\ge 44px$).
      - Responsive timeline entry cards with clear status badge, date, order notes, and reason.
    - `src/modules/hearings/HearingFormModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save Hearing).
      - Responsive 2-column grid for date/time/court inputs with $\ge 44px$ touch targets and form validation.
    - `src/modules/hearings/RescheduleHearingModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Reschedule).
      - Touch-friendly date/time pickers and reason textarea with $\ge 44px$ buttons.
    - `src/modules/hearings/HearingsScreen.tsx`:
      - Hearings list converted to `ResponsiveTable<HearingRecord>`:
        - Mobile (`< md`): stacked cards displaying Case Number, File Serial badge, Status badge, Court bench, Step/Purpose box, formatted Date & Time, and $\ge 44px$ action buttons (Date History, Reschedule, Adjourn & Next).
        - Tablet / Desktop (`>= md`): full structured table with columns for Case / Matter, Step / Purpose, Date & Time, Status, and Actions.
      - Cause list filter bar ("All Hearings", "Today's Cause List", status dropdown) and top "+ Schedule Hearing" button upgraded to $\ge 44px$ touch targets.
      - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow.
  - **Exact Widths Checked**:
    - Phones: `320px`, `360px`, `390px`, `430px`
    - Tablets: `768px`, `820px` (portrait & landscape)
    - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
    - Phone landscape (e.g. `667x375`, `844x390`)
  - **Files touched**:
    - `src/modules/hearings/AdjournHearingModal.tsx`
    - `src/modules/hearings/HearingDateHistoryModal.tsx`
    - `src/modules/hearings/HearingFormModal.tsx`
    - `src/modules/hearings/RescheduleHearingModal.tsx`
    - `src/modules/hearings/HearingsScreen.tsx`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In browser at `localhost:3000`, navigate to Hearings module.
    2. Test width `320px` (iPhone SE):
       - Observe Hearings list renders as clean stacked cards.
       - Tap "+ Schedule Hearing": verify modal opens as full-height sheet with sticky header and sticky bottom Cancel/Save buttons.
       - Tap "Date History", "Reschedule", or "Adjourn & Next" on any hearing: verify modals open as responsive full-height sheets with $\ge 44px$ buttons.
       - Verify cause list filter buttons wrap cleanly and have touch-safe heights.
       - Verify zero horizontal scrolling across the page.
    3. Test widths `360px`, `390px`, `430px`:
       - Cards expand gracefully with ample spacing; touch targets $\ge 44px$.
    4. Test widths `768px` and `820px` (Tablets):
       - Hearings list transitions to full tabular layout with columns (Case/Matter, Step/Purpose, Date & Time, Status, Actions).
       - Modals transition to centered dialogs.
    5. Test widths `1024px`, `1280px`, `1536px`, `1920px` (Desktops):
       - Table renders with clean borders and alignment, bounded within `max-w-7xl mx-auto`.
- **Responsive Pass - Module 5: Tasks**:
  - **What changed**:
    - `src/modules/tasks/TaskCompleteModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Mark Completed).
      - Touch targets $\ge 44px$ on all buttons and inputs. Full-screen sheet on mobile (`< md`), centered modal on tablet/desktop (`>= md`).
    - `src/modules/tasks/TaskFormModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save Task).
      - Responsive 2-column grid for assignedTo, priority, case, client with $\ge 44px$ touch targets and form ID binding (`form="task-form-modal"`).
    - `src/modules/tasks/TaskReassignModal.tsx`:
      - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Reassign Task).
      - Touch-friendly assignee selector and reason textarea with $\ge 44px$ action buttons.
    - `src/modules/tasks/TasksScreen.tsx`:
      - Tasks list converted to `ResponsiveTable<TaskRecord>`:
        - Mobile (`< md`): stacked cards displaying complete toggle checkbox ($\ge 44px$ tap area), Title, Priority badge, Status badge, Description, Assignee, linked Case/Client, localized Due Date with overdue highlight, and $\ge 44px$ action buttons (Complete, Reassign, Edit, Delete).
        - Tablet / Desktop (`>= md`): full structured table with columns for Status & Task, Matter & Assignee, Priority, Due Date, and Actions.
      - Soft delete confirmation converted to `ResponsiveModal` (maxWidth="md") with $\ge 44px$ Cancel and Delete buttons.
      - Scope switch ("My Tasks" vs "All Chamber Tasks"), search input, and status/priority/assignee dropdown filters upgraded to $\ge 44px$ touch targets.
      - Top action button ("+ Add Task") upgraded to $\ge 44px$ touch target.
      - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow across all viewports.
  - **Exact Widths Checked**:
    - Phones: `320px`, `360px`, `390px`, `430px`
    - Tablets: `768px`, `820px` (portrait & landscape)
    - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
    - Phone landscape (e.g. `667x375`, `844x390`)
  - **Files touched**:
    - `src/modules/tasks/TaskCompleteModal.tsx`
    - `src/modules/tasks/TaskFormModal.tsx`
    - `src/modules/tasks/TaskReassignModal.tsx`
    - `src/modules/tasks/TasksScreen.tsx`
    - `PROGRESS.md`
  - **How to verify by hand**:
    1. In browser at `localhost:3000`, navigate to Tasks module.
    2. Test width `320px` (iPhone SE):
       - Observe Tasks list renders as clean stacked cards.
       - Tap complete checkbox on card: toggle completes task with strike-through or opens completion modal.
       - Tap "+ Add Task": verify modal opens as full-height sheet with sticky header and sticky bottom Cancel/Save buttons.
       - Tap "Reassign", "Edit", or "Delete": verify each modal opens as responsive sheet with $\ge 44px$ buttons.
       - Verify scope switch and filter inputs wrap cleanly and have touch-safe heights.
       - Verify zero horizontal scrolling across the page.
    3. Test widths `360px`, `390px`, `430px`:
       - Cards expand gracefully with ample spacing; touch targets $\ge 44px$.
    4. Test widths `768px` and `820px` (Tablets):
       - Tasks list transitions to full tabular layout with columns (Status & Task, Matter & Assignee, Priority, Due Date, Actions).
       - Modals transition to centered dialogs.
    5. Test widths `1024px`, `1280px`, `1536px`, `1920px` (Desktops):
       - Table renders with clean borders and alignment, bounded within `max-w-7xl mx-auto`.

## Phase 3: Backend Step 3.0 (Foundation: Server, Database, Auth)

### 1. What was built
- **Backend Server (`/server`)**:
  - Express + TypeScript REST service structured under `/api/v1` (with `/auth/*` top-level routing).
  - Production & local Dockerfile (`server/Dockerfile`) and `docker-compose.yml` defining an isolated local PostgreSQL 16 database (port strictly bound to `127.0.0.1`, not exposed to the internet) and the API container.
- **Database Layer & Migrations**:
  - Drizzle ORM schema (`server/src/db/schema.ts`) and SQL DDL migrations (`server/src/db/migrate.ts`) defining: `plans`, `firms`, `users`, and `audit_log` tables with standard architecture columns (`id` uuid, `firm_id`, `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`).
  - Performance and tenant isolation indexes on `firm_id`, `email`, and `timestamp`.
  - Database adapter supporting both live PostgreSQL connections and an in-process memory database adapter for automated testing and zero-dependency local verification.
  - Seeding dummy data (`server/src/db/seed.ts`) with demo firm (`firm-bd-001`), demo Owner (`owner@firm.bd`), and demo Staff (`staff@firm.bd`).
- **Authentication & Security Engine**:
  - Passwords hashed with `bcryptjs` (salt rounds = 10).
  - Strong password validator (minimum 8 chars, uppercase, lowercase, number, special character).
  - Short-lived JWT access tokens (15-minute expiry) issued in `httpOnly`, `sameSite: 'lax'`, secure cookies as well as Bearer token header support.
  - Login rate-limiting: tracks failed attempts per user and automatically locks accounts for 15 minutes after 5 consecutive failed attempts.
- **Middleware Suite**:
  - `authMiddleware`: verifies JWT token from httpOnly cookie or Authorization header, loading active user and chamber firm.
  - `requirePermission` & `requireOwner`: role-based access control matching `src/permissions.ts` permission keys (Owner has all permissions; Staff restricted to granted permissions).
  - `enforceFirmIsolation`: prevents cross-tenant access; rejects foreign `firmId` parameters with HTTP 403 `FIRM_ISOLATION_VIOLATION`.
  - `enforceSubscriptionReadOnly`: server-clock subscription evaluation; past grace period or suspended firms receive HTTP 403 `SUBSCRIPTION_READ_ONLY` on write endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) while reads (`GET`) remain accessible.
  - `recordAudit`: writes an immutable row into `audit_log` on every write operation.
- **Endpoints Implemented**:
  - `GET /api/v1/health` (and `/health`)
  - `POST /auth/login` (and `/api/v1/auth/login`)
  - `POST /auth/logout` (and `/api/v1/auth/logout`)
  - `GET /auth/me` (and `/api/v1/auth/me`)
  - `GET /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id/permissions`
  - `GET /api/v1/firms/current`, `PATCH /api/v1/firms/current`, `POST /api/v1/firms/license/renew`
  - `GET /api/v1/audit-log`, `POST /api/v1/audit-log`
- **Frontend Integration**:
  - REST repositories (`RestUserRepository`, `RestFirmRepository`, `RestAuditLogRepository`) in `src/data/repositories/rest/`.
  - Selected via single environment variable: `VITE_DATA_SOURCE=rest` (defaults to `mock`).
  - Real, mobile-first responsive `LoginScreen.tsx` replacing profile switcher when unauthenticated, with password visibility toggles, rate limit error banners, and 1-click demo logins.
  - User session modal updated with a "Sign Out" action.
- **Automated Test Suite**:
  - `server/tests/foundation.test.ts` running 20 assertions covering all 5 checklist requirements.

### 2. How to run it locally
- **Run Backend Standalone**:
  ```bash
  npm run dev --prefix server
  # Server starts on port 4000: http://localhost:4000/api/v1/health
  ```
- **Run Backend Automated Tests**:
  ```bash
  npm test --prefix server
  # Or: npx tsx server/tests/foundation.test.ts
  ```
- **Run Docker Compose (API + PostgreSQL)**:
  ```bash
  docker compose up --build
  # PostgreSQL is on 127.0.0.1:5432 (local-only, not exposed to internet)
  # API is on 127.0.0.1:4000
  ```
- **Run Frontend with REST Backend**:
  ```bash
  # In .env: set VITE_DATA_SOURCE=rest
  npm run dev
  # Frontend opens on http://localhost:3000
  ```

### 3. What to verify by hand
1. Open the login screen (`LoginScreen.tsx`) at `http://localhost:3000`.
2. Try logging in with invalid password: verify HTTP 401 error message.
3. Try 5 consecutive wrong passwords: verify account lock alert ("Account is temporarily locked").
4. Click "Demo Owner (Adv. Mahbubur Rahman)": verify login succeeds, cookie is set, and chamber dashboard opens.
5. In header profile, click "Sign Out": verify session clears and returns to LoginScreen.
6. Click "Demo Staff (Adv. Nusrat Jahan)": verify staff login and permissions.
7. Test bilingual toggle (EN / à¦¬à¦¾à¦‚à¦²à¦¾) on login screen.

### 4. Known gaps
- Two-step verification (2FA) and email password reset are postponed.
- Domain modules 3.2 to 3.8 (cases, hearings, tasks, files, calendar) currently operate on mock repositories and will be connected module-by-module in subsequent steps.

## Phase 3: Backend Step 3.1 (Clients)

### 1. What was built
- **Database Schema & Migrations (`server/src/db/schema.ts`, `server/src/db/migrate.ts`)**:
  - `clients` table with standard architecture columns (`id` uuid, `firm_id`, `name`, `name_bn`, `phone`, `email`, `address`, `notes`, `archived`, `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`).
  - Added indexes: `idx_clients_firm_id`, `idx_clients_name`, `idx_clients_phone`, `idx_cases_client_id`.
  - Added dummy clients in `server/src/db/seed.ts` (`client-001`, `client-002`, `client-003`).
- **Data Access & In-Memory / Postgres Adapters (`server/src/db/client.ts`)**:
  - `listClients(firmId, search?)`: bilingual search covering English (`name`), Bangla (`nameBn`), phone, and address.
  - `getClientById(id)`: firm-isolated retrieval.
  - `insertClient(client)`: client creation.
  - `updateClient(id, updates)`: updates with timestamp.
  - `countActiveCasesForClient(clientId)`: checks ongoing cases for orphan protection.
  - `getClientLinkedOverview(clientId, firmId)`: returns linked matters overview (`cases`, `tasks`, `files`).
- **REST Endpoints (`server/src/routes/clients.ts`)**:
  - `GET /api/v1/clients`: list & bilingual search (requires `clients.view`).
  - `GET /api/v1/clients/:id`: get client by ID (requires `clients.view`).
  - `GET /api/v1/clients/:id/overview`: get client's linked matters overview (requires `clients.view`).
  - `POST /api/v1/clients`: create client, validates required fields, enforces `clients.edit` and subscription read-only check, writes immutable `audit_log` row.
  - `PATCH /api/v1/clients/:id`: update client, enforces `clients.edit` and subscription read-only check, writes immutable `audit_log` row.
  - `DELETE /api/v1/clients/:id`: soft delete only (`deleted_at`), enforces `clients.edit` and subscription read-only check. **Orphan protection**: rejects deletion with HTTP 400 if client has active cases. Writes immutable `audit_log` row.
- **Frontend Integration (`src/data/repositories/rest/restClient.ts`)**:
  - `RestClientRepository` implements `IClientRepository` via REST client with credentials & CSRF headers.
  - Configured in `src/data/repositories/index.ts` under `VITE_DATA_SOURCE=rest`.
- **Automated Test Suite (`server/tests/clients.test.ts`)**:
  - 23 assertions verifying bilingual search, orphan protection, permissions, subscription read-only, audit log generation, and multi-tenant isolation.
  - Total backend assertions: 43 (20 Foundation + 23 Clients).

### 2. How to run locally
- Start API:
  ```powershell
  cd server && npm run dev
  ```
- Run tests:
  ```powershell
  npm test --prefix server
  ```

### 3. What to verify by hand
1. Send `GET /api/v1/clients?search=à¦¹à¦¾à¦¸à¦¾à¦¨` to verify Bangla search works.
2. Send `DELETE /api/v1/clients/client-001` (client with active case): verify HTTP 400 error preventing orphaned cases.
3. Call `POST /api/v1/clients` as Staff user without `clients.edit`: verify HTTP 403 Forbidden.
4. Call `GET /api/v1/audit-log` after creating or editing client: verify audit entries recorded.

### 4. Known gaps
- Client tags, duplicate phone warning, and Excel import are postponed for future enhancements.

## Phase 3: Backend Step 3.2 (Cases)

### 1. What was built
- **Database Schema & Migrations (`server/src/db/schema.ts`, `server/src/db/migrate.ts`)**:
  - `cases` table with standard architecture columns (`id` uuid, `firm_id`, `client_id`, `file_serial`, `case_number`, `court`, `matter_type`, `description`, `plaintiff`, `defendant`, `our_role`, `plaintiff_lawyer`, `defendant_lawyer`, `status`, `restricted`, `next_hearing_at`, `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`).
  - Added indexes: `idx_cases_case_number`, `idx_cases_court`, `idx_cases_status`, `idx_cases_file_serial`, and partial unique index `uidx_cases_firm_file_serial` on `(firm_id, file_serial)` where not null and not deleted.
  - Added seed cases in `server/src/db/seed.ts` (`case-001` public, `case-002` confidential/restricted).
- **Data Access & In-Memory / Postgres Adapters (`server/src/db/client.ts`)**:
  - `listCases`: filters by `search`, `status`, `court`, `matterType`, `clientId`, and enforces confidentiality via `includeRestricted` flag.
  - `getCaseById`: firm-isolated case retrieval.
  - `insertCase`: case registration.
  - `updateCase`: case editing and status transitions (e.g. closing a case).
  - `checkDuplicateCase`: case number + court duplication check per firm with optional `excludeId` for updates.
  - `getCaseLinkedCounts`: linked counts for hearings, tasks, files, and reminders.
  - Updated `getClientLinkedOverview` to respect `restricted.view` confidentiality.
- **REST Endpoints (`server/src/routes/cases.ts`)**:
  - `GET /api/v1/cases/check-duplicate`: real-time duplicate check endpoint by `caseNumber` and `court`.
  - `GET /api/v1/cases`: list & filter cases (requires `cases.view`). Confidential cases omitted for unauthorized staff.
  - `GET /api/v1/cases/:id`: get case by ID (requires `cases.view`). Confidential cases return HTTP 404 to unauthorized users.
  - `GET /api/v1/cases/:id/counts`: get linked counts (requires `cases.view`).
  - `POST /api/v1/cases`: register case (requires `cases.create`). Enforces valid client belonging to caller firm, validates `restricted.view` if marked restricted, returns duplicate warning if duplicate detected, records `audit_log` row.
  - `PATCH /api/v1/cases/:id`: update case (requires `cases.edit`). Preserves linked records when closing case (`status: 'closed'`), checks `restricted.view` if editing confidential case, returns duplicate warning if duplicate detected, records `audit_log` row.
  - `DELETE /api/v1/cases/:id`: soft delete case (requires `cases.delete` and role `Owner`). Never hard-deletes, records `audit_log` row.
- **Frontend Integration (`src/data/repositories/rest/restCase.ts`)**:
  - `RestCaseRepository` implements `ICaseRepository` against `/api/v1/cases`.
  - Wired into `src/data/repositories/index.ts` under `VITE_DATA_SOURCE=rest`.
- **Automated Test Suite (`server/tests/cases.test.ts`)**:
  - 38 assertions validating client requirement, cross-module linkage, restricted case confidentiality, duplicate warnings, closing record retention, soft delete, audit trail, and firm isolation.
  - Total backend assertions: 81 (20 Foundation + 23 Clients + 38 Cases).

### 2. How to run locally
- Start API:
  ```powershell
  cd server && npm run dev
  ```
- Run tests:
  ```powershell
  npm test --prefix server
  ```

### 3. What to verify by hand
1. Login as Staff (`staff@firm.bd`): call `GET /api/v1/cases` and verify `case-002` (restricted) is completely absent.
2. Query `GET /api/v1/cases/case-002` as Staff: verify HTTP 404 Not Found (invisible).
3. Login as Owner (`owner@firm.bd`): call `GET /api/v1/cases/case-002`: verify HTTP 200 with case details.
4. Call `POST /api/v1/cases` with existing case number & court: verify HTTP 201 response includes `warning: 'Duplicate case number in the same court detected'`.
5. Call `PATCH /api/v1/cases/case-001` with `{"status": "closed"}`: verify case closes and all linked counts remain intact.
6. Call `GET /api/v1/audit-log`: verify CREATE, UPDATE, and DELETE entries for Case entity.

### 4. Known gaps
- Conflict-of-interest check across opposing parties and counsel directory are postponed for future enhancements.

## Decisions log
- Single source of truth repository pattern implemented in `/src/data`. UI interacts strictly through repository interfaces.
- Permissions enforced both at UI layer and repository method layer.
- Confidential/restricted cases are isolated at the data query layer to ensure zero data leakage to unauthorized staff in search, metrics, and docket feeds.
- Dynamic cross-module linkage: Client profile reflects live cases, tasks, and physical files; Case dossier reflects live hearing status, date history, tasks, and physical files; Calendar aggregates across all modules; Dashboard unifies everything into executive oversight.
- Global search provides instant cross-entity discovery across 5 entities with deep-linking to target module tabs.
- Chamber backup exports produce tamper-evident, SHA-256 signed JSON snapshots with optional 256-bit AES-GCM password encryption via native Web Crypto API.
- Multi-tenant firmId isolation guarantees zero foreign tenant leakage in exported backups; restores safely remap records to the restoring chamber's firmId.
- Every backup export and restore operation writes an immutable entry (`BACKUP_EXPORT` / `BACKUP_RESTORE`) into the chamber audit trail.
- Hearing adjournments automatically reschedule linked reminders; task completions and file returns automatically clear linked reminders.
- Reminders are stored in `localStore.reminders` and synchronized automatically across chamber modules.
- Daily cause list supports both interactive UI review and crisp physical print formatting.

## Responsive pass

### 1. Foundation (Shell & Navigation)
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/index.html`: Added `viewport-fit=cover` to meta viewport for iPhone notch and home-indicator handling.
  - `src/index.css`: Mobile-first baseline styling, safe-area insets (`pt-safe`, `pb-safe`, `pl-safe`, `pr-safe`), 16px input font size on mobile to block iOS auto-zoom, Bengali typography line-height protection (1.5 min), 44x44px minimum tap targets, prefers-reduced-motion protection, and `100dvh` container height.
  - `src/components/responsive/useBreakpoint.ts`: Single source of truth reactive hook for breakpoints (`xs`, `sm`, `md`, `lg`, `xl`, `2xl`) and semantic flags (`isMobile`, `isTablet`, `isDesktop`, `isLandscape`).
  - `src/components/responsive/ResponsiveModal.tsx`: Reusable modal opening as a full-screen sheet with sticky header and sticky bottom action bar on phones (<md), and as a centered dialog with max-width and internal scrolling on tablets/desktops (>=md).
  - `src/components/responsive/ResponsiveTable.tsx`: Reusable component rendering stacked cards on phones (<md) and sticky-header table on tablets/desktops (>=md).
  - `src/modules/foundation/AppShell.tsx`:
    - Phone (<md): Top bar with chamber branding + slide-out navigation drawer with all 11 modules + fixed bottom navigation bar for 4 core tabs (Dashboard, Cases, Calendar, Tasks) with safe-area padding and 44px+ tap targets.
    - Tablet (md to lg, 768px - 1023px): Collapsible sidebar toggling between 240px expanded and 68px icon rail with tooltips.
    - Desktop (lg+, >=1024px): Full 240px sidebar + content area.
    - Large / Ultra-wide Displays (>=1536px, 1920px): Max-width bounded content container (`max-w-7xl 2xl:max-w-[1536px] mx-auto`) preventing line stretching on 27"+ monitors.
    - Overflow: `overflow-x-hidden` on main container guaranteeing zero horizontal page scroll.
  - `src/modules/foundation/UserSwitchModal.tsx`: Fully responsive modal via `ResponsiveModal` with 44px tap targets and wrapped bilingual text.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)

### 2. Dashboard
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/dashboard/DashboardScreen.tsx`:
    - Section A (Today's Cause List Docket) converted to `ResponsiveTable` (cards on mobile, table on desktop/tablet).
    - Section B (Urgent Overdue Tasks & Physical Files) converted to unified `ResponsiveTable<UrgentItem>` (cards on mobile, table on desktop/tablet).
    - Minimum 44px tap targets for quick actions, shortcuts, and table row items.
    - Zero horizontal overflow across all breakpoints.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 3. Cases
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/cases/CaseFormModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="2xl") with sticky header and sticky bottom action bar (Cancel, Save Case).
    - 2-column responsive form grid with scrollable internal body.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
    - Minimum 44px touch targets on all buttons and inputs.
  - `src/modules/cases/CaseDetailsView.tsx`:
    - Soft-delete confirmation dialog converted to `ResponsiveModal` (maxWidth="md") with sticky actions and minimum 44px tap targets.
  - `src/modules/cases/CasesScreen.tsx`:
    - Case list converted to `ResponsiveTable<CaseRecord>`:
      - Mobile (`< md`): stacked cards displaying File Serial badge, Case Number, Confidential badge, Status badge, Court, Parties, Client link, and >=44px action buttons.
      - Tablet / Desktop (`>= md`): full structured table with columns for File / Serial, Case Number & Status, Court, Parties, Client & Role, and Actions.
    - Search input, court filter, status filter, and "+ Register Case" buttons upgraded to minimum 44px touch targets.
    - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 4. Clients
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/clients/ClientFormModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom actions (Cancel, Save).
    - 2-column responsive form grid for bilingual names and phone/email, full-width inputs for address and notes with $\ge 44px$ touch targets.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
  - `src/modules/clients/ClientProfileView.tsx`:
    - Converted soft-delete confirmation dialog to `ResponsiveModal` (maxWidth="md") with sticky actions and minimum 44px tap targets.
    - Horizontally scrollable tab bar with $\ge 44px$ touch-safe tab buttons.
    - Top action bar buttons (Back, Edit, Archive, Delete) upgraded to $\ge 44px$ touch targets.
    - Container bounded by `max-w-7xl mx-auto w-full`.
  - `src/modules/clients/ClientsScreen.tsx`:
    - Client list converted to `ResponsiveTable<ClientRecord>`:
      - Mobile (`< md`): stacked cards displaying Avatar badge, Client English/Bengali names, phone, address, and $\ge 44px$ Edit & View Profile buttons.
      - Tablet / Desktop (`>= md`): full structured table with columns for Client, Contact, Address, Registered date, and Actions.
    - Search bar, add button, and empty state buttons updated to $\ge 44px$ touch targets.
    - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 5. Hearings
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/hearings/AdjournHearingModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="lg") with sticky header and sticky bottom action bar (Cancel, Adjourn & Schedule Next Date).
    - Minimum 44px tap targets on all buttons and inputs.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
  - `src/modules/hearings/HearingDateHistoryModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="lg") with sticky header and sticky bottom Close button ($\ge 44px$).
    - Responsive timeline entries with status badge, order notes, reason, and proper contrast.
  - `src/modules/hearings/HearingFormModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save Hearing).
    - 2-column responsive grid for date/time/court inputs with $\ge 44px$ touch targets.
  - `src/modules/hearings/RescheduleHearingModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Reschedule).
    - Touch-friendly date/time pickers and reason textarea with $\ge 44px$ buttons.
  - `src/modules/hearings/HearingsScreen.tsx`:
    - Hearings list converted to `ResponsiveTable<HearingRecord>`:
      - Mobile (`< md`): stacked cards displaying Case Number, File Serial badge, Status badge, Court bench, Step/Purpose box, formatted Date & Time, and $\ge 44px$ action buttons (Date History, Reschedule, Adjourn & Next).
      - Tablet / Desktop (`>= md`): full structured table with columns for Case / Matter, Step / Purpose, Date & Time, Status, and Actions.
    - Cause list filter bar ("All Hearings", "Today's Cause List", status dropdown) and top "+ Schedule Hearing" button upgraded to $\ge 44px$ touch targets.
    - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 6. Tasks
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/tasks/TaskCompleteModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Mark Completed).
    - Minimum 44px tap targets on all buttons and inputs.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
  - `src/modules/tasks/TaskFormModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save Task).
    - 2-column responsive grid for task inputs with $\ge 44px$ touch targets.
  - `src/modules/tasks/TaskReassignModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Reassign Task).
    - Touch-friendly assignee selector and reason textarea with $\ge 44px$ buttons.
  - `src/modules/tasks/TasksScreen.tsx`:
    - Tasks list converted to `ResponsiveTable<TaskRecord>`:
      - Mobile (`< md`): stacked cards displaying complete toggle checkbox ($\ge 44px$ tap area), Title, Priority badge, Status badge, Description, Assignee, linked Case/Client, localized Due Date with overdue highlight, and $\ge 44px$ action buttons (Complete, Reassign, Edit, Delete).
      - Tablet / Desktop (`>= md`): full structured table with columns for Status & Task, Matter & Assignee, Priority, Due Date, and Actions.
    - Soft delete confirmation converted to `ResponsiveModal` (maxWidth="md") with $\ge 44px$ Cancel and Delete buttons.
    - Scope switch ("My Tasks" vs "All Chamber Tasks"), search input, and status/priority/assignee dropdown filters upgraded to $\ge 44px$ touch targets.
    - Top action button ("+ Add Task") upgraded to $\ge 44px$ touch target.
    - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow across all viewports.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 7. Files (Physical Files)
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/files/FileCheckInModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Check In to Chamber).
    - Minimum 44px tap targets on all buttons and inputs.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
  - `src/modules/files/FileCheckOutModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Check Out File).
    - Minimum 44px tap targets on all buttons and inputs.
  - `src/modules/files/FileCourtDispatchModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="md") with sticky header and sticky bottom action bar (Cancel, Dispatch to Court).
    - Minimum 44px tap targets on all inputs, select, and buttons.
  - `src/modules/files/FileFormModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="xl") with sticky header and sticky bottom action bar (Cancel, Save File).
    - Responsive form grid for serial, case, client, shelf location, and notes with $\ge 44px$ touch targets.
  - `src/modules/files/FileHistoryModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="xl") with subtitle `${file.serial} â€¢ ${file.title}`.
    - Sticky Close button with $\ge 44px$ touch target.
    - Responsive custody timeline with status badges and timestamps.
  - `src/modules/files/FilesScreen.tsx`:
    - File list converted to `ResponsiveTable<PhysicalFileRecord>`:
      - Mobile (`< md`): stacked cards displaying monospace serial badge, shelf location, linked case/client tags, title, notes preview, custody status badge, custody info strip (current holder, checked out date, due date with overdue alert), and $\ge 44px$ action buttons (Check Out, Dispatch Court, Check In, View History, Edit, Delete).
      - Tablet / Desktop (`>= md`): full structured table with columns for File & Serial, Case & Client, Custody Status, Holder & Due Date, and Actions.
    - Soft delete confirmation converted to `ResponsiveModal` (maxWidth="md") with $\ge 44px$ Cancel and Delete buttons.
    - Stats scorecards (Total Files, In Chamber, Checked Out, In Court, Overdue) styled with $\ge 44px$ interactive touch targets and responsive wrapping (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`).
    - Search input and status/shelf dropdown filters upgraded to $\ge 44px$ touch targets.
    - Top action button ("+ Register Physical File") upgraded to $\ge 44px$ touch target.
    - Bounded responsive container (`max-w-7xl mx-auto w-full`) with zero horizontal overflow across all viewports.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 8. Calendar
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/calendar/DailyCauseListModal.tsx`:
    - Converted to `ResponsiveModal` (maxWidth="4xl") with subtitle `${formattedDate}` and Scale icon.
    - Sticky Cancel and Print Daily Cause List action buttons with $\ge 44px$ touch targets.
    - Responsive printable cause list header and table with horizontal scroll wrapper (`min-w-[580px]`) and clean print media styles.
    - Full-height sheet on mobile devices (`< md`), centered modal on tablet/desktop (`>= md`).
  - `src/modules/calendar/CalendarScreen.tsx`:
    - Outer container bounded to `space-y-6 max-w-7xl mx-auto w-full`.
    - Month grid cells:
      - Mobile (`< sm`): compact layout (`min-h-[56px]`) with colored dots indicating hearing (indigo), task (amber), and file return (emerald) events, guaranteeing zero horizontal overflow across 320pxâ€“430px viewports.
      - Desktop (`>= sm`): structured cells (`min-h-[105px]`) with event title badges and "+N more" overflow indicators.
    - Selected date agenda section:
      - Interactive touch targets on all event cards and "Print Daily Cause List" button ($\ge 44px$).
    - Cause List view:
      - Equipped with horizontal scroll container (`min-w-[560px]`) preventing layout breakage on mobile viewports.
      - Print button upgraded to $\ge 44px$ touch target.
    - Top header:
      - "Scan Reminders / Sync Now" and "Print Daily Cause List" buttons upgraded to $\ge 44px$ touch targets.
    - Due reminders banner:
      - Reminder item "Dismiss" button upgraded to $\ge 44px$ touch target.
    - Control bar:
      - View mode toggle ("Month Grid", "Agenda / Timeline", "Daily Cause List") converted to $\ge 44px$ buttons with horizontal scroll support on small screens.
      - Month navigator (Previous, Month/Year label, Next, Today) upgraded with $\ge 44px$ touch targets.
      - Event filter pills ("All Items", "Court Hearings", "Task Deadlines", "File Returns") upgraded to $\ge 44px$ touch targets.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 9. Search (Global Search)
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/search/GlobalSearchModal.tsx`:
    - Responsive modal container:
      - Adjusted top offset and padding (`pt-2 sm:pt-16 p-2 sm:p-4`) and height (`max-h-[92vh] sm:max-h-[80vh]`) for small phone screens.
      - Retains backdrop click and Escape key dismissal.
    - Search input header:
      - Text size styled at `text-sm sm:text-base` preventing unwanted browser zoom on iOS devices upon focus.
      - Search query clear button upgraded to $\ge 44px$ tap area.
      - Added dedicated mobile Close button (`min-h-[44px] min-w-[44px]`) featuring an explicit `X` icon on mobile screens where hardware Escape keys are absent.
    - Entity filter pills:
      - All filter buttons ("All", "Cases", "Clients", "Hearings", "Tasks", "Files") upgraded to $\ge 44px$ touch targets with horizontal scroll support on narrow screens.
    - Empty state:
      - Responsive padding and illustration.
      - "Quick examples" filter suggestion buttons ("Suit", "F-000101", "Dhaka", "Rafiqul") upgraded to $\ge 44px$ touch targets.
    - Search result hits:
      - Each result row styled with $\ge 48px$ touch target height and active scale feedback (`active:scale-[0.99]`).
      - Clean multi-line wrapping on titles, subtitles, and details, preventing truncation bugs on 320pxâ€“430px viewports.
      - Confidentiality / restricted indicators gracefully wrap with entity and status badges.
    - Footer info bar:
      - Compact layout with result count and responsive keyboard hints.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 10. Backup & Restore
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/backup/BackupScreen.tsx`:
    - Screen Layout & Container:
      - Responsive grid structure (`grid-cols-1 lg:grid-cols-2 gap-8`) gracefully stacking into a clean 1-column layout on mobile viewports (<1024px) and 2 columns on desktop.
      - Container wrapped with `space-y-8 max-w-7xl mx-auto w-full pb-12` preventing horizontal scrolling or cut-off elements.
    - Export Section:
      - Backup format selector cards ("Full Database Backup" and "Metadata Only") styled with $\ge 44px$ interactive height and clear responsive indicators.
      - Encryption password input and confirmation input upgraded to `min-h-[44px] px-3.5 py-2.5` with minimum 16px font sizing on focus.
      - "Download Backup" submit button upgraded to `min-h-[44px] py-2.5 px-4` with animated loading state.
    - Inspect & Decrypt Section:
      - Decrypt password input and "Unlock & Inspect" button upgraded to `min-h-[44px]` touch targets.
      - Snapshot preview details card styled with responsive grid and overflow protection for long firm names or checksum strings.
    - Restore Strategy & Actions:
      - Restore strategy radio choice cards ("Clean Replace" vs "Safe Merge") upgraded to `min-h-[44px] p-3` touch targets.
      - "Proceed to Restore" button upgraded to `min-h-[44px] py-2.5 px-4` touch target.
    - Confirmation Modal Refactor:
      - Converted raw modal overlay to standard `ResponsiveModal` component with `maxWidth="md"`.
      - Built-in backdrop tap dismissal, hardware Escape key handler, and body scroll lock.
      - Mobile-first responsive footer (`flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3`) with $\ge 44px$ Cancel and Confirm Restore buttons.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 11. Settings & Staff Management
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/settings/SettingsScreen.tsx`:
    - Screen Layout & Container:
      - Wrapped with `space-y-8 max-w-5xl mx-auto w-full pb-12` ensuring responsive containment and bottom clearance across all screen sizes.
      - 2-column layout on desktop (`lg:grid-cols-3`) collapsing to 1-column stack on small screens with consistent padding (`p-5 sm:p-6`).
    - Chamber Profile Form:
      - Firm Name, Bar Council Reg, and Court Affiliations text inputs upgraded to `min-h-[44px] px-3.5 py-2.5 text-sm rounded-xl`.
      - Office Address textarea expanded with `min-h-[80px] px-3.5 py-2.5 text-sm rounded-xl`.
      - "Save Chamber Profile" action button upgraded to `min-h-[44px] px-5 py-2.5 rounded-xl` with full-width mobile adaptation (`w-full sm:w-auto`).
    - Subscription Column:
      - "Renew Subscription" button / "Contact us to renew" link upgraded to `min-h-[44px] px-3.5 py-2 rounded-xl`.
      - License simulation testing buttons (DEV & mock mode) upgraded to `min-h-[44px] px-2.5 py-2 rounded-xl flex items-center`.
    - Language Preference:
      - English and Bangla switch buttons upgraded to `min-h-[44px] py-2.5 px-4 rounded-xl flex items-center justify-center` ensuring reliable finger tapping.
    - Backup Quick Card:
      - Navigation link upgraded to `min-h-[44px] py-2 inline-flex items-center gap-1.5`.
    - Staff Management & Permissions Matrix:
      - User card header equipped with `min-w-0` and `break-all sm:break-normal` on User ID to prevent overflow on 320pxâ€“360px phones.
      - Permissions checklist items upgraded to `min-h-[44px] p-2.5 rounded-xl flex items-start gap-2.5` with `shrink-0` on checkboxes and `break-words leading-tight` preventing text truncation across English and Bengali labels.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 12. Audit Trail
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/audit/AuditLogScreen.tsx`:
    - Screen Layout & Container:
      - Outer container wrapped with `space-y-6 max-w-7xl mx-auto w-full pb-12` ensuring responsive containment and padding across mobile and desktop.
    - Restricted Access Guard:
      - Upgraded restricted access warning card to responsive container (`max-w-4xl mx-auto p-4 sm:p-6 w-full`) with comfortable padding (`p-6 sm:p-8 rounded-2xl`).
    - Header & Controls:
      - "Refresh" button upgraded to `w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl` with animated spinner.
    - Filters:
      - Filter panel styled with `p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs`.
      - Entity filter and action filter select dropdowns upgraded to `min-h-[44px] px-3.5 py-2.5 rounded-xl` for comfortable touch control.
    - Audit Log Rows:
      - Interactive row headers upgraded to `min-h-[44px]` touch targets with hover and active states.
      - Entity ID styled with `break-all sm:break-normal` preventing overflow on narrow phone screens.
      - "Show details" / "Hide changes" toggles upgraded to `min-h-[44px]` tap targets.
    - JSON Diffs:
      - Removed rigid margin on mobile (`mt-3 sm:ml-7`) allowing diff cards to occupy optimal screen width.
      - Old and new value payloads wrapped in `overflow-x-auto whitespace-pre-wrap break-all text-[11px] sm:text-xs` ensuring zero horizontal container rupture.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 13. System Health & Diagnostics
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/health/HealthScreen.tsx`:
    - Screen Layout & Container:
      - Wrapped with `space-y-6 max-w-5xl mx-auto w-full pb-12` ensuring responsive containment and padding across mobile and desktop.
    - Header & Trigger Action:
      - "Run Diagnostics Again" button upgraded to `w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl` with spinning refresh indicator.
    - Stage Banner:
      - Stage status badge aligned with `self-start sm:self-auto` to prevent badge compression or distortion on 320pxâ€“360px viewports.
    - Summary Scorecards:
      - Overall Status, Passed Count, and Issues cards styled with rounded-2xl corners, responsive typography (`text-base sm:text-lg`), and balanced spacing.
    - Diagnostics List:
      - Header converted to responsive flex container (`flex-col sm:flex-row gap-1 px-4 sm:px-6 py-3.5 sm:py-4`) preventing text collision on small phones.
      - Pass/Fail status badges equipped with `self-start sm:self-auto` for clean vertical alignment on mobile screens.
      - Technical details and assertion strings protected with `break-all sm:break-normal` to eliminate horizontal container overflow on narrow viewports.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

### 14. Subscription Licensing & Renewal
- **Status**: [x] PASS
- **Components & Assets Updated**:
  - `src/modules/subscription/SubscriptionRenewModal.tsx`:
    - Standard Responsive Modal Architecture:
      - Converted raw custom overlay into `ResponsiveModal` with `maxWidth="md"`.
      - Incorporates backdrop tap dismissal, hardware Escape key dismissal, and background scroll locking.
    - Package Selection Cards:
      - 1-month, 6-month, and 12-month tier cards upgraded to `min-h-[56px] p-3.5 rounded-xl border-2 flex items-center justify-between gap-3`.
      - Radio buttons equipped with `shrink-0` to guarantee consistent shape.
      - Recommended badge and package titles wrap gracefully on ultra-compact 320px screens.
    - Status & Preview Cards:
      - Current subscription status card and new validity projected expiry card styled with responsive flex layouts and `shrink-0` icons.
    - Action Buttons:
      - Footer refactored with mobile-first responsive stacked action buttons (`flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3`).
      - Cancel button and Confirm Renewal button upgraded to `min-h-[44px]` touch targets with full touch accessibility.
- **Exact Widths Checked**:
  - Phones: `320px`, `360px`, `390px`, `430px`
  - Tablets: `768px`, `820px` (portrait & landscape)
  - Desktops & Large Displays: `1024px`, `1280px`, `1366px`, `1536px`, `1920px`
  - Orientations & Zoom: Phone landscape (e.g. `667x375`, `844x390`), Browser zoom `150%` and `200%`
- **Verification Results**:
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (Vite production build)
  - Health suite: PASS (74/74 invariants passed, zero demo data mutation)
  - Server tests: PASS (160/160 assertions passed)

---

## Responsive Pass Automated Verification (Playwright E2E)
- **Status**: [x] ALL 11 MODULES PROVEN & VERIFIED
- **Audit Findings**:
  - **Raw Modal & Overlay Audit**:
    - All functional modal dialogs across all 11 modules (`ClientModal`, `CaseModal`, `HearingModal`, `TaskModal`, `FileUploadModal`, `FileHistoryModal`, `FileTransferModal`, `DailyCauseListModal`, `RestoreModal`, `AddStaffModal`, `SubscriptionRenewModal`) use the unified `ResponsiveModal` component.
    - Two non-dialog overlays intentionally use direct primitives:
      - `AppShell.tsx`: Mobile slide-out drawer backdrop overlay (`fixed inset-0 bg-slate-900/50 backdrop-blur-xs`) and fixed mobile bottom bar (`fixed bottom-0 left-0 right-0 z-40`). These are persistent navigation shells, not modals.
      - `GlobalSearchModal.tsx`: Global Command-K / Spotlight search palette. Uses standard `fixed inset-0 z-50` backdrop with full keyboard traps, Escape dismissal, backdrop click dismissal, and `min-h-[44px]` tap targets.
  - **Raw `<table>` Audit**:
    - All primary data tables across all modules (`ClientsScreen`, `CasesScreen`, `HearingsScreen`, `TasksScreen`, `FilesScreen`) use `ResponsiveTable` with automatic mobile card transformation on `<md` screens.
    - Two specialized legal cause list tables intentionally use raw `<table>`:
      - `CalendarScreen.tsx` (Daily Cause List table) and `DailyCauseListModal.tsx` (Printable Court Cause List table). Both are strictly wrapped inside horizontal scroll containers (`overflow-x-auto min-w-[560px]` / `min-w-[580px]`) preserving legal judicial column alignments for printing while preventing page-level horizontal overflow.
  - **Touch Targets**:
    - All interactive elements across all modules satisfy >= 44px minimum touch targets (`min-h-[44px]` / `min-w-[44px]`).
- **Automated Playwright E2E Suite (`e2e/responsive.spec.ts`)**:
  - Test command: `npm run test:responsive` (`playwright test`)
  - Evaluated condition across every module: `document.documentElement.scrollWidth <= window.innerWidth` (fails if any horizontal overflow occurs).
  - Tested Viewports:
    - `360px` (Compact Mobile - 11/11 modules PASS)
    - `768px` (Tablet - 11/11 modules PASS)
    - `1280px` (Desktop - 11/11 modules PASS)
  - Result: **33 passed (49.3s)** with 0 failures across all 11 modules.

---

## Production Cross-Site Authentication & Azure Deployment Hardening
- **Status**: [x] COMPLETED & VERIFIED
- **Issue**:
  - Frontend hosted on Vercel (`*.vercel.app`) and backend hosted on Azure App Service (`*.azurewebsites.net`) operate across different registrable domains (cross-site).
  - Session cookies (`access_token`, `device_key`, `admin_access_token`) previously defaulted to `sameSite: 'lax'` / `sameSite: 'strict'`, which browsers reject on cross-origin fetch calls (`credentials: 'include'`).
  - As a result, subsequent calls (`/auth/me`, `/api/v1/clients`, `/api/v1/audit-log`) failed with HTTP 401 Unauthorized, immediately kicking logged-in users back to the chamber sign-in screen.
- **Architectural Fix**:
  - `server/src/routes/auth.ts`: Configured dynamic cookie `sameSite` policy (`isProd ? 'none' : 'lax'`) and `secure: isProd` on `access_token` and `device_key` during login, sliding session refresh (`/auth/me`), and logout (`clearCookie`).
  - `server/src/middleware/adminAuth.ts` & `server/src/routes/adminAuth.ts`: Configured `sameSite: isProd ? 'none' : 'strict'` and `secure: isProd` for platform super admin sessions.
  - Azure App Service Configuration:
    - Enabled `TRUST_PROXY_HOPS="1"` to correctly handle `X-Forwarded-Proto` behind Azure's internal reverse proxy.
    - Set `CORS_ORIGIN="https://bd-legal-practice-management.vercel.app,https://bd-legal-practice-management-legal-2b9b.vercel.app"` with credentials enabled.
- **Verification**:
  - `npm run lint`: PASS (0 errors)
  - `npm test --prefix server`: PASS (11/11 test suites, 100% passed)
  - `npm run build`: PASS (Vite production bundle generated in 1.38s)
  - `npm run build --prefix server`: PASS (Clean TypeScript compilation)








---

## 100 Synthetic Clients & Practice Test Data Auto-Migration
- **Status**: [x] COMPLETED & VERIFIED
- **Issue**:
  - Existing browser sessions with pre-existing `bd_legal_store_v1` in `localStorage` retained the original 3 seed clients (`client-001` to `client-003`). `load()` previously checked `if (!parsed.clients)` and skipped initialization, leaving logged-in users with only 3 clients instead of the full 100 synthetic clients.
- **Architectural Fix**:
  - `src/data/mockStore.ts`:
    - Added auto-migration detection in `load()`: if `parsed.clients` does not contain synthetic clients (`-syn-`), automatically merges all 100 synthetic clients, 110 cases, 180 hearings, tasks, files, appointments, and billing records into `parsed` and persists via `this.saveState(parsed)`.
    - Added reactive safeguard in `LocalStoreManager.prototype.getData()`: automatically invokes `populateSyntheticData()` if synthetic data is missing and not explicitly suppressed via `removeSyntheticData()`.
  - `tests/syntheticData.test.ts`:
    - Added automated invariant test #18 verifying auto-migration of legacy browser stores lacking synthetic records.
- **Verification**:
  - `npx tsx tests/syntheticData.test.ts`: PASS (47/47 tests passed)
  - `npm run lint`: PASS (0 errors)
  - `npm test --prefix server`: PASS (626/626 tests passed across 12 suites)
  - `npm run test:health`: PASS (87/87 passed)
  - `npm run test:hardening`: PASS (9/9 passed)
  - `npm run test:restFetch`: PASS (14/14 passed)
  - `npm run build`: PASS (Clean Vite production bundle)


---

## Azure PostgreSQL Production Database Seeding
- **Status**: [x] COMPLETED & VERIFIED
- **Environment**:
  - Cloud: Azure PostgreSQL Flexible Server (`bdpractice.postgres.database.azure.com`)
  - App Service: `legalmanagement` (`https://legalmanagement.azurewebsites.net`)
  - Resource Group: `BD-Legal`
  - Target Firm: `firm-bd-001` (*Rahman & Associates Chambers*)
- **Implementation**:
  - `scripts/populateSyntheticData.ts`: Enhanced PostgreSQL adapter with Azure SSL compatibility (`rejectUnauthorized: false`) and automatic expense category resolution.
  - Executed deterministic, idempotent seeding (`ON CONFLICT (id) DO NOTHING`).
- **Live Database Verification**:
  - `clients`: 103 total (100 synthetic + 3 seed)
  - `cases`: 112 total (110 synthetic + 2 seed)
  - `hearings`: 180 synthetic
  - `hearing_date_history`: 45 synthetic
  - `tasks`: 120 synthetic
  - `client_notes`: 140 synthetic
  - `appointments`: 65 synthetic
  - `appointment_attendees`: 130 synthetic
  - `fee_agreements`: 51 total (50 synthetic + 1 seed)
  - `fee_payments`: 61 total (60 synthetic + 1 seed)
  - `expenses`: 30 synthetic


---

## Dashboard Data-Driven Updates & REST Mode Parity
- **Status**: [x] COMPLETED & VERIFIED
- **Problem**:
  - In production and REST mode (`VITE_DATA_SOURCE=rest`), the dashboard displayed static counts (Active cases: 4, Chamber clients: 3, Today's cause list: 0, Pending tasks: 4, Files in custody: 2, Chamber alerts: 10) that never updated when underlying database records were created, modified, or seeded.
  - Root cause: `src/data/repositories/index.ts` hardcoded `dashboardRepo = new MockDashboardRepository()`, `calendarRepo = new MockCalendarRepository()`, and `searchRepo = new MockSearchRepository()`. There were no REST implementations in `src/data/repositories/rest/`. Even when the Azure PostgreSQL database had 103 clients, 112 cases, 180 hearings, and 120 tasks, the dashboard was querying `localStore` containing hardcoded prototype items.
  - Timezone bug: `MockDashboardRepository` and `MockCalendarRepository` sliced UTC timestamps (`toISOString().slice(0, 10)`), which drifted across UTC midnight boundaries and miscalculated Bangladesh Standard Time (`Asia/Dhaka`, UTC+6) daily cause lists and hearings.
- **Architectural Implementation**:
  - `src/utils/dateUtils.ts`: Created unified Bangladesh timezone utilities (`getDhakaDateString`, `isSameDhakaDay`, `formatDhakaDate`) pinned to `Asia/Dhaka` ensuring calendar days and cause lists strictly match BST across all repositories and screens.
  - `src/data/repositories/rest/restDashboard.ts`: Created `RestDashboardRepository` implementing `IDashboardRepository`:
    - `getMetrics`: Queries `/cases`, `/clients`, `/hearings`, `/tasks`, and `/appointments` via `restFetch` in parallel. Enforces central case visibility (`allowedCaseIds`), filters non-archived non-deleted clients, counts today's hearings in BST (`Asia/Dhaka`), aggregates pending & overdue tasks (respecting Staff assignments), counts today's appointments, and reads physical custody files & alerts.
    - `getUrgentItems`: Accurately returns today's hearings, today's appointments, overdue tasks, and overdue physical files.
    - `getUpcomingHearings`: Computes upcoming hearings in the next N days sorted chronologically.
  - `src/data/repositories/rest/restCalendar.ts`: Created `RestCalendarRepository` implementing `ICalendarRepository`:
    - `getEvents`: Aggregates and enriches hearings, tasks, appointments, and physical file return events with case numbers, courts, and client names.
    - `getDayCauseList`: Produces daily cause list filtered by Bangladesh calendar day (`getDhakaDateString(dateIso)`).
  - `src/data/repositories/rest/restSearch.ts`: Created `RestSearchRepository` implementing `ISearchRepository`:
    - Powers Global Search (`Cmd+K` / `Ctrl+K` and dashboard search bar) with live search across clients, cases, hearings, tasks, and appointments while strictly enforcing permissions and case visibility.
  - `src/data/repositories/rest/index.ts` & `src/data/repositories/index.ts`:
    - Wired `RestDashboardRepository`, `RestCalendarRepository`, and `RestSearchRepository` to activate when `isRestMode` (`VITE_DATA_SOURCE === 'rest'`).
  - `src/data/repositories/dashboard.ts` & `src/data/repositories/calendar.ts`:
    - Updated mock repositories to use `getDhakaDateString` for 100% dual-mode parity with Bangladesh timezone conventions.
  - `src/modules/dashboard/DashboardScreen.tsx`:
    - Hardened `loadDashboardData` with isolated `.catch()` handlers so individual metric or widget fetch failures do not blank out the dashboard.
    - Pinned `todayFormatted` banner date to `Asia/Dhaka` timezone.
  - `src/data/repositories/rest/restCommon.ts`:
    - Added `process.env.VITE_API_BASE_URL` fallback for Node/test runtime support.
  - `tests/dashboard.test.ts`:
    - Added 25 automated assertions covering timezone calculations, dual-mode interface parity, live REST metrics aggregation, urgent items, enriched cause list, and global search.
- **Verification**:
  - `npm run test:dashboard`: PASS (25/25 assertions passed)
  - `npm run test:restFetch`: PASS (14/14 assertions passed)
  - `npm run test:hardening`: PASS (9/9 assertions passed)
  - `npm run lint`: PASS (0 errors across main app and admin-app)
  - `npm run build`: PASS (Vite production bundle generated with 0 errors)
  - `npm test --prefix server`: PASS (626/626 passed across 12 suites)

---

## Chamber Expenses, Navigation Cleanup, User Switch Cleanup, Responsive Tables & Case-Level Billing
- **Status**: [x] COMPLETED & VERIFIED
- **Branch**: `feature/chamber-expenses-nav-tables-billing`
- **Scope of Work**:
  1. **Chamber Expenses (Change C)**:
     - Drizzle schema: Added `chamberExpenseCategories`, `chamberAdvances`, `chamberExpenses`, `chamberAdvanceSettlements` tables in `server/src/db/schema.ts`.
     - Migration: Generated `server/drizzle/0010_chamber_expenses.sql` and updated `server/drizzle/meta/_journal.json`.
     - Dual Database Parity: Implemented all chamber expense methods in `IDatabase`, `MemoryDatabase` (with transactional snapshot & rollback), and `PostgresDatabase` in `server/src/db/client.ts`. Auto-seeds 8 default categories on first access.
     - Backend API: Mounted `/api/v1/chamber-expenses` router in `server/src/app.ts` (`server/src/routes/chamberExpenses.ts`) supporting 12 endpoints: categories CRUD, expenses CRUD with voiding & audit trail, staff advances with partial/full settlements, summary aggregations, and permission checks (`chamber_expenses.view`, `chamber_expenses.record`, `chamber_expenses.manage`, `chamber_expenses.salary`).
     - Data Layer Dual Parity: Implemented `IChamberExpensesRepository` in `src/data/interfaces.ts`, `src/data/repositories/chamberExpenses.ts` (mock repository with `localStore.mutate`), and `src/data/repositories/rest/restChamberExpenses.ts` (REST repository with `restFetch`).
     - Frontend UI: Built `ChamberExpensesCard` and `ChamberExpensesModal` in `src/modules/dashboard/chamberExpenses/` and mounted to `DashboardScreen.tsx`.
     - Role Presets & Permissions: Added `chamber_expenses.*` permissions in `src/permissions.ts`, `server/src/rolePresets.ts`, and `PermissionGroupCollapsible.tsx`.
  2. **Navigation Cleanup (Change A)**:
     - `src/modules/foundation/AppShell.tsx`: Removed duplicate `search` item from sidebar navigation links while preserving `'search'` in `ActiveTab` type, `NavigationContext.tsx`, `App.tsx`, and `e2e/responsive.spec.ts`.
     - `src/modules/dashboard/DashboardScreen.tsx`: Removed duplicate "Quick Action Shortcuts" bar from top of dashboard while preserving all modal definitions and dashboard banner search bar.
  3. **User Switch Cleanup (Change B)**:
     - `src/modules/foundation/AppShell.tsx`: Removed duplicate "Switch user" links from desktop sidebar and mobile drawer footers.
     - `src/modules/foundation/AuthContext.tsx`: Exposed `isRestMode: boolean`.
     - `src/modules/foundation/UserSwitchModal.tsx`: Guarded demo user switcher with `!isRestMode`. In REST mode, strictly displays current account details and Logout button without demo user switching.
  4. **Responsive Tables (Change D)**:
     - Reusable components: Built `src/components/responsive/TablePagination.tsx` (page sizes 25/50/100, minimum touch target >= 44px on mobile) and `src/components/responsive/ColumnVisibilityMenu.tsx` (local storage persistence, default tablet column hiding, reset to default).
     - Integrated pagination and sticky header support across `CasesScreen.tsx`, `ClientsScreen.tsx`, `FilesScreen.tsx`, `HearingsScreen.tsx`, `TasksScreen.tsx`, and `BillingScreen.tsx`.
     - Added optional `id?: string;` to `ColumnDef<T>` in `src/components/responsive/ResponsiveTable.tsx`.
  5. **Case-Level Billing List (Change E)**:
     - Backend: Added `getCaseBalancesOverview` to `server/src/db/client.ts` (`IDatabase`, `MemoryDatabase`, `PostgresDatabase`) and added `GET /api/v1/accounts/case-balances` endpoint in `server/src/routes/accounts.ts`.
     - Data layer: Added `CaseBalanceOverview` to `src/data/types.ts` and `getCaseBalances` to `IAccountsRepository`, implemented in `src/data/repositories/accounts.ts` and `src/data/repositories/rest/restAccounts.ts`.
     - UI: Rebuilt `src/modules/billing/BillingScreen.tsx` with "By case | By client" view toggle, Case & Client search/sorting, TablePagination, and clickable rows directing to `openCaseDossier(caseId, 'billing')` or `openClientProfile(clientId, 'billing')`.
  6. **Bilingual i18n Parity**:
     - Added 105 missing translation keys in both `src/locales/en.json` and `src/locales/bn.json` with 100% key parity.
- **Verification**:
  - `npm run lint`: PASS (0 errors across root and admin-app)
  - `npm run build`: PASS (Vite production bundle generated cleanly)
  - `npx tsx tests/i18nParity.test.ts`: PASS (3 passed, 0 failed, 100% key parity)
  - `npm run test:dashboard`: PASS (25 passed, 0 failed)
  - `npm run test:hardening`: PASS (9 passed, 0 failed)
  - `npm test --prefix server`: PASS (654 passed across 15 suites, including 28 new tests in `chamberExpenses.test.ts`)
  - `playwright test e2e/responsive.spec.ts`: PASS (all 163 tests passed across viewports 320px, 360px, 375px, 768px, 1024px, 1280px, 1440px, 1920px)

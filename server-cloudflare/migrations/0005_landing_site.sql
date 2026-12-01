-- Platform-wide Landing Site CMS Tables (intentional firm-agnostic exceptions alongside plans, platform_admins, admin_audit)
CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY NOT NULL,
  value_json text NOT NULL,
  updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
  updated_by text REFERENCES platform_admins(id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_sections (
  id text PRIMARY KEY NOT NULL,
  key text UNIQUE NOT NULL,
  type text NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  visible integer DEFAULT 1 NOT NULL,
  content_en_json text NOT NULL,
  content_bn_json text NOT NULL,
  status text DEFAULT 'draft' NOT NULL,
  deleted_at text,
  updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
  updated_by text REFERENCES platform_admins(id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_site_sections_status_visible_order ON site_sections (status, visible, sort_order);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_updates (
  id text PRIMARY KEY NOT NULL,
  date text NOT NULL,
  tag text NOT NULL,
  title_en text NOT NULL,
  title_bn text NOT NULL,
  body_en text NOT NULL,
  body_bn text NOT NULL,
  pinned integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'draft' NOT NULL,
  published_at text,
  deleted_at text,
  created_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
  updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
  updated_by text REFERENCES platform_admins(id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_site_updates_status_pinned_date ON site_updates (status, pinned, date);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_videos (
  id text PRIMARY KEY NOT NULL,
  kind text NOT NULL,
  title_en text NOT NULL,
  title_bn text NOT NULL,
  description_en text NOT NULL,
  description_bn text NOT NULL,
  youtube_id text NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  visible integer DEFAULT 1 NOT NULL,
  status text DEFAULT 'draft' NOT NULL,
  deleted_at text,
  updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
  updated_by text REFERENCES platform_admins(id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_site_videos_status_visible_order ON site_videos (status, visible, sort_order);

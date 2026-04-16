-- CC 2.0 Foundation Migration
-- Creates CC tables, adds CC columns to users, and seeds cc_capacity
-- All table definitions match shared/schema.ts Drizzle definitions exactly

-- Add CC columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_membership_status VARCHAR DEFAULT 'none' NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_stripe_subscription_id VARCHAR;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_onboarding_status VARCHAR DEFAULT 'not_started' NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_onboarding_checklist JSONB DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_membership_started_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_membership_ends_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_monthly_credits INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cc_invite_token VARCHAR;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_digest_enabled BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP;

-- CC Applications table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_applications (
  id SERIAL PRIMARY KEY,
  email VARCHAR NOT NULL,
  first_name VARCHAR,
  last_name VARCHAR,
  business_name VARCHAR,
  amazon_storefront_url VARCHAR,
  monthly_revenue VARCHAR,
  screening_answers JSONB DEFAULT '{}'::jsonb,
  status VARCHAR NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  reviewed_by VARCHAR,
  reviewed_at TIMESTAMP,
  user_id VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cc_applications_email ON cc_applications(email);
CREATE INDEX IF NOT EXISTS idx_cc_applications_status ON cc_applications(status);

-- CC Access Invites table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_access_invites (
  id SERIAL PRIMARY KEY,
  token VARCHAR NOT NULL UNIQUE,
  email VARCHAR NOT NULL,
  invite_type VARCHAR NOT NULL DEFAULT 'application',
  application_id INTEGER REFERENCES cc_applications(id),
  created_by VARCHAR,
  expires_at TIMESTAMP NOT NULL,
  consumed_at TIMESTAMP,
  consumed_by_user_id VARCHAR,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cc_access_invites_token ON cc_access_invites(token);
CREATE INDEX IF NOT EXISTS idx_cc_access_invites_email ON cc_access_invites(email);

-- CC Reports table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_reports (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  asin VARCHAR NOT NULL,
  marketplace VARCHAR NOT NULL DEFAULT 'US',
  title VARCHAR,
  status VARCHAR NOT NULL DEFAULT 'draft',
  analysis_url VARCHAR,
  brief_url VARCHAR,
  loom_url VARCHAR,
  pdf_url VARCHAR,
  admin_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cc_reports_user_id ON cc_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_cc_reports_status ON cc_reports(status);

-- CC Capacity table (serial PK, singleton enforced, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_capacity (
  id SERIAL PRIMARY KEY,
  max_seats INTEGER NOT NULL DEFAULT 100,
  active_count INTEGER NOT NULL DEFAULT 0 CHECK (active_count >= 0),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- CC Resources table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_resources (
  id SERIAL PRIMARY KEY,
  title VARCHAR NOT NULL,
  resource_type VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  content TEXT,
  external_url VARCHAR,
  thumbnail_url VARCHAR,
  visibility VARCHAR NOT NULL DEFAULT 'members',
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cc_resources_category ON cc_resources(category);
CREATE INDEX IF NOT EXISTS idx_cc_resources_type ON cc_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_cc_resources_visibility ON cc_resources(visibility);

-- CC Bookmarks table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_bookmarks (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  resource_id INTEGER NOT NULL REFERENCES cc_resources(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cc_bookmarks_user_resource ON cc_bookmarks(user_id, resource_id);

-- CC Webhook Events table (serial PK, matches Drizzle schema)
CREATE TABLE IF NOT EXISTS cc_webhook_events (
  id SERIAL PRIMARY KEY,
  stripe_event_id VARCHAR NOT NULL UNIQUE,
  event_type VARCHAR NOT NULL,
  user_id VARCHAR,
  subscription_id VARCHAR,
  payload JSONB DEFAULT '{}'::jsonb,
  processed_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cc_webhook_events_stripe_event ON cc_webhook_events(stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_cc_webhook_events_user ON cc_webhook_events(user_id);

-- Seed cc_capacity with singleton row (100 seats, 0 active)
INSERT INTO cc_capacity (max_seats, active_count, updated_at)
SELECT 100, 0, NOW()
WHERE NOT EXISTS (SELECT 1 FROM cc_capacity LIMIT 1);

-- Enforce singleton row on cc_capacity (prevent additional inserts)
CREATE OR REPLACE FUNCTION enforce_cc_capacity_singleton()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM cc_capacity) >= 1 THEN
    RAISE EXCEPTION 'cc_capacity table must contain exactly one row';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS cc_capacity_singleton_trigger ON cc_capacity;
CREATE TRIGGER cc_capacity_singleton_trigger
  BEFORE INSERT ON cc_capacity
  FOR EACH ROW
  EXECUTE FUNCTION enforce_cc_capacity_singleton();

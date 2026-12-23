-- =============================================================================
-- UGHAM Production Readiness Migration 001: Indexes & Unique Constraints
-- =============================================================================
-- IMPORTANT:
--   DO NOT run directly against production without taking and verifying a backup.
--   Test on a staging/separate database first.
--   If tables already have duplicate values in payment_id, team_code, or
--   checkin_id, resolve them before applying the UNIQUE indexes below.
-- =============================================================================

-- 1. event_registrations — high-frequency lookups & filters
CREATE INDEX IF NOT EXISTS idx_reg_event_name
  ON event_registrations (event_name);

CREATE INDEX IF NOT EXISTS idx_reg_leader_email
  ON event_registrations (LOWER(leader_email));

CREATE INDEX IF NOT EXISTS idx_reg_created_at
  ON event_registrations (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reg_is_past_event
  ON event_registrations (is_past_event);

-- Prevent duplicate Razorpay payment replays, team codes, and check-in IDs
CREATE UNIQUE INDEX IF NOT EXISTS uidx_reg_payment_id
  ON event_registrations (payment_id)
  WHERE payment_id IS NOT NULL AND payment_id <> '';

CREATE UNIQUE INDEX IF NOT EXISTS uidx_reg_team_code
  ON event_registrations (team_code)
  WHERE team_code IS NOT NULL AND team_code <> '';

CREATE UNIQUE INDEX IF NOT EXISTS uidx_reg_checkin_id
  ON event_registrations (checkin_id)
  WHERE checkin_id IS NOT NULL AND checkin_id <> '';

-- 2. team_invites — fast invite/join lookups
CREATE INDEX IF NOT EXISTS idx_invites_target_email
  ON team_invites (LOWER(target_email));

CREATE INDEX IF NOT EXISTS idx_invites_from_email
  ON team_invites (LOWER(from_email));

CREATE INDEX IF NOT EXISTS idx_invites_team_code
  ON team_invites (UPPER(team_code));

-- 3. refund_requests — fast admin & student lookups
CREATE INDEX IF NOT EXISTS idx_refunds_registration_id
  ON refund_requests (registration_id);

CREATE INDEX IF NOT EXISTS idx_refunds_leader_email
  ON refund_requests (LOWER(leader_email));

CREATE INDEX IF NOT EXISTS idx_refunds_status
  ON refund_requests (status);

-- 4. support_queries — event & user filtering
CREATE INDEX IF NOT EXISTS idx_support_user_email
  ON support_queries (LOWER(user_email));

CREATE INDEX IF NOT EXISTS idx_support_event_slug
  ON support_queries (event_slug);

CREATE INDEX IF NOT EXISTS idx_support_status
  ON support_queries (status);

-- 5. student_feedback & student_reviews
CREATE INDEX IF NOT EXISTS idx_feedback_user_email
  ON student_feedback (LOWER(user_email));

CREATE INDEX IF NOT EXISTS idx_feedback_event_slug
  ON student_feedback (event_slug);

CREATE INDEX IF NOT EXISTS idx_reviews_user_email
  ON student_reviews (LOWER(user_email));

CREATE INDEX IF NOT EXISTS idx_reviews_event_slug
  ON student_reviews (event_slug);

-- 6. email_dispatches — real-time Resend & Brevo logs (serverless-safe)
CREATE TABLE IF NOT EXISTS email_dispatches (
  id VARCHAR(80) PRIMARY KEY,
  provider VARCHAR(20) NOT NULL DEFAULT 'brevo',
  recipient_email VARCHAR(180) NOT NULL,
  recipient_name VARCHAR(150) DEFAULT '',
  subject VARCHAR(300) NOT NULL,
  mail_type VARCHAR(80) DEFAULT '',
  event_name VARCHAR(180) DEFAULT '',
  team_name VARCHAR(180) DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'sent',
  message_id VARCHAR(180) DEFAULT '',
  error_text TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_email_dispatches_provider_created
  ON email_dispatches (provider, created_at DESC);

-- 7. college_credentials — moved out of local JSON into PostgreSQL
CREATE TABLE IF NOT EXISTS college_credentials (
  college_name VARCHAR(255) PRIMARY KEY,
  username VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  contact_email VARCHAR(180) DEFAULT '',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. password_otps attempt lockout column (safe if already added)
ALTER TABLE password_otps
  ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;

-- 9. Ensure credential columns can store scrypt hashes (~100 chars)
ALTER TABLE jury_credentials ALTER COLUMN password TYPE TEXT;
ALTER TABLE volunteer_credentials ALTER COLUMN password TYPE TEXT;

-- 10. razorpay_webhook_events — idempotent webhook tracking
CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
  event_id VARCHAR(120) PRIMARY KEY,
  event_type VARCHAR(80) NOT NULL,
  payment_id VARCHAR(120),
  order_id VARCHAR(120),
  amount_paise INTEGER,
  status VARCHAR(40),
  received_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. pending_registrations — browser-close-safe payment-to-registration recovery
CREATE TABLE IF NOT EXISTS pending_registrations (
  order_id VARCHAR(120) PRIMARY KEY,
  amount_paise INTEGER NOT NULL,
  currency VARCHAR(12) NOT NULL DEFAULT 'INR',
  payload JSONB NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  registration_id VARCHAR(64),
  payment_id VARCHAR(120),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP WITH TIME ZONE
);

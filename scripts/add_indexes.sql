-- UGHAM Non-Destructive Performance Indexes (PostgreSQL 14+)
-- Safe & idempotent: uses CREATE INDEX IF NOT EXISTS (does not drop or modify any existing data).
-- Run ONLY after taking a verified database backup.

CREATE INDEX IF NOT EXISTS idx_reg_event_name ON public.event_registrations (lower(event_name));
CREATE INDEX IF NOT EXISTS idx_reg_leader_email ON public.event_registrations (lower(leader_email));
CREATE INDEX IF NOT EXISTS idx_reg_team_code ON public.event_registrations (upper(team_code));
CREATE INDEX IF NOT EXISTS idx_reg_checkin_id ON public.event_registrations (upper(checkin_id));
CREATE INDEX IF NOT EXISTS idx_reg_payment_id ON public.event_registrations (payment_id);
CREATE INDEX IF NOT EXISTS idx_reg_created_at ON public.event_registrations (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reg_members_gin ON public.event_registrations USING gin (members);

CREATE INDEX IF NOT EXISTS idx_invites_team_code ON public.team_invites (upper(team_code));
CREATE INDEX IF NOT EXISTS idx_invites_target_email ON public.team_invites (lower(target_email));
CREATE INDEX IF NOT EXISTS idx_invites_from_email ON public.team_invites (lower(from_email));
CREATE INDEX IF NOT EXISTS idx_invites_status ON public.team_invites (status);

CREATE INDEX IF NOT EXISTS idx_support_user_email ON public.support_queries (lower(user_email));
CREATE INDEX IF NOT EXISTS idx_support_event_slug ON public.support_queries (event_slug);
CREATE INDEX IF NOT EXISTS idx_support_created_at ON public.support_queries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_feedback_user_email ON public.student_feedback (lower(user_email));
CREATE INDEX IF NOT EXISTS idx_feedback_event_slug ON public.student_feedback (event_slug);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.student_feedback (follow_up_status);

CREATE INDEX IF NOT EXISTS idx_reviews_user_email ON public.student_reviews (lower(user_email));
CREATE INDEX IF NOT EXISTS idx_reviews_event_slug ON public.student_reviews (event_slug);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON public.student_reviews (rating);

CREATE INDEX IF NOT EXISTS idx_refunds_reg_id ON public.refund_requests (registration_id);
CREATE INDEX IF NOT EXISTS idx_refunds_leader_email ON public.refund_requests (lower(leader_email));
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refund_requests (status);

CREATE INDEX IF NOT EXISTS idx_juries_event_slug ON public.jury_credentials (event_slug);
CREATE INDEX IF NOT EXISTS idx_volunteers_event_slug ON public.volunteer_credentials (event_slug);

# Conversion Club 2.0 PRD Implementation Appendix

## Purpose
This appendix is the implementation contract that should be attached to `Conversion_Club_2.0_PRD.docx` before handing the project to Replit.

It is written for a greenfield Conversion Club 2.0 build inside standalone Keploscraper. It converts the PRD into deterministic rules for data, routing, billing, notifications, and stage completion.

## Implementation Rules

- Store all timestamps in UTC.
- Display dates in the user's local timezone, but do not use local time for server-side business rules.
- Use Supabase Auth for identity, Supabase Postgres for data, Supabase Storage for uploaded assets, and Supabase Realtime only where explicitly needed.
- Use Resend for transactional email.
- Treat Stripe as the source of truth for billing state.
- Treat Postgres as the source of truth for application, membership, onboarding, report, community, resource, and admin state.

## Appendix A: Canonical Schema And Enums

## A1. Enums

| Enum | Values | Notes |
|---|---|---|
| `profile_role` | `member`, `admin` | No multi-role RBAC in v1 |
| `membership_status` | `invited`, `checkout_pending`, `active`, `past_due`, `canceled`, `suspended`, `removed` | Stripe maps into this enum |
| `onboarding_status` | `pending`, `scheduled`, `complete`, `skipped` | `skipped` only for admin/manual exceptions |
| `application_status` | `pending`, `approved`, `rejected`, `waitlisted`, `offer_sent`, `converted`, `expired` | `converted` means a member account was created from the application |
| `invite_type` | `application_approval`, `migration` | Both feed the same invite-gated signup pattern |
| `report_status` | `submitted`, `in_progress`, `ready`, `viewed` | `viewed` is set the first time the member opens the report |
| `notification_type` | `reply`, `mention`, `upvote`, `announcement`, `report_ready` | Future inbox can reuse these |
| `post_category` | `listing-images`, `copy`, `ab-testing`, `data-analysis`, `general` | Shared by community and resources |
| `resource_type` | `guide`, `template`, `sop`, `recording`, `other` | |
| `flag_reason` | `spam`, `abuse`, `harassment`, `self_promotion`, `off_topic`, `other` | |
| `flag_status` | `open`, `under_review`, `dismissed`, `actioned` | |
| `audit_actor_type` | `system`, `member`, `admin`, `stripe`, `cron` | |

## A2. Core Tables

### `profiles`

Primary member and admin record linked to Supabase Auth.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK, references `auth.users(id)` | |
| `email` | text unique not null | normalized to lowercase before insert |
| `full_name` | text null | |
| `avatar_url` | text null | |
| `amazon_store_url` | text null | optional profile field |
| `role` | `profile_role` not null default `member` | |
| `membership_status` | `membership_status` not null default `invited` | |
| `onboarding_status` | `onboarding_status` not null default `pending` | |
| `stripe_customer_id` | text unique null | |
| `stripe_subscription_id` | text unique null | |
| `membership_started_at` | timestamptz null | |
| `membership_ends_at` | timestamptz null | used for end-of-period cancellation |
| `email_digest_enabled` | boolean not null default true | |
| `last_seen_at` | timestamptz null | used for "What's New" badges |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |

### `applications`

Stores the application and waitlist lifecycle for new prospects.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `email` | text not null | normalized lowercase copy should be indexed |
| `full_name` | text not null | |
| `amazon_store_url` | text not null | |
| `annual_revenue_range` | text not null | use fixed options from UI |
| `why_join` | text not null | max 1000 chars |
| `what_to_learn` | text not null | max 1000 chars |
| `loom_video_url` | text not null | validated URL |
| `status` | `application_status` not null default `pending` | |
| `admin_notes` | text null | internal only |
| `rejection_reason` | text null | shown on status page if rejected |
| `waitlisted_at` | timestamptz null | populated when waitlisted |
| `waitlist_position` | integer null | FIFO snapshot for display/admin sorting |
| `reviewed_at` | timestamptz null | |
| `approved_at` | timestamptz null | |
| `converted_at` | timestamptz null | set when invite is consumed into account creation |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |

Rules:

- Only one open application per email where status is `pending`, `approved`, `waitlisted`, or `offer_sent`.
- Rejected applicants may reapply after 30 days.
- `waitlist_position` is assigned from `waitlisted_at` ordering and can be recalculated if needed.

### `access_invites`

Handles both approved-application signup invites and Stan migration invites.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `invite_type` | `invite_type` not null | |
| `email` | text not null | tied to one email address |
| `application_id` | uuid null references `applications(id)` | required for `application_approval` |
| `token_hash` | text not null unique | never store raw token |
| `expires_at` | timestamptz not null | 72 hours for approval invites, 14 days for migration invites |
| `consumed_at` | timestamptz null | single use |
| `created_by` | uuid null references `profiles(id)` | admin or system |
| `created_at` | timestamptz not null default now() | |

Rules:

- An unconsumed, unexpired `application_approval` invite counts as one live seat reservation for the 100-member cap.
- `migration` invites do not reserve capacity until checkout starts.

### `reports`

One monthly report submission per member.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `member_id` | uuid not null references `profiles(id)` | |
| `report_month` | text not null | UTC calendar month in `YYYY-MM` format |
| `asin` | text not null | 10 chars, starts with `B` |
| `marketplace` | text not null | `US`, `UK`, `DE`, `CA` only |
| `status` | `report_status` not null default `submitted` | |
| `keplo_analysis_url` | text null | |
| `design_brief_url` | text null | |
| `loom_walkthrough_url` | text null | |
| `report_pdf_path` | text null | Supabase Storage path |
| `admin_notes` | text null | internal only |
| `submitted_at` | timestamptz not null default now() | |
| `completed_at` | timestamptz null | |
| `viewed_at` | timestamptz null | |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |

Rules:

- Unique on `member_id + report_month`.
- A member can edit the ASIN only until an admin moves the report to `in_progress`.
- A report is overdue if it is still `submitted` after 5 full UTC days.

### `posts`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `author_id` | uuid not null references `profiles(id)` | |
| `title` | text not null | max 200 chars |
| `body` | text not null | markdown, max 10000 chars |
| `category` | `post_category` not null | |
| `is_pinned` | boolean not null default false | admin only |
| `is_announcement` | boolean not null default false | admin only |
| `reply_count` | integer not null default 0 | cached |
| `upvote_count` | integer not null default 0 | cached |
| `is_removed` | boolean not null default false | soft removal |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |
| `edited_at` | timestamptz null | |

### `replies`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `post_id` | uuid not null references `posts(id)` | |
| `author_id` | uuid not null references `profiles(id)` | |
| `parent_reply_id` | uuid null references `replies(id)` | only one nesting level allowed |
| `body` | text not null | max 5000 chars |
| `is_removed` | boolean not null default false | soft removal |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |
| `edited_at` | timestamptz null | |

### `upvotes`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid not null references `profiles(id)` | |
| `post_id` | uuid null references `posts(id)` | mutually exclusive with `reply_id` |
| `reply_id` | uuid null references `replies(id)` | mutually exclusive with `post_id` |
| `created_at` | timestamptz not null default now() | |

Rules:

- Unique on `user_id + post_id` when `reply_id` is null.
- Unique on `user_id + reply_id` when `post_id` is null.

### `notifications`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid not null references `profiles(id)` | recipient |
| `type` | `notification_type` not null | |
| `reference_table` | text not null | `posts`, `replies`, `reports`, `announcements` |
| `reference_id` | uuid not null | |
| `is_read` | boolean not null default false | |
| `created_at` | timestamptz not null default now() | |

### `push_subscriptions`

Stores browser push endpoints.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid not null references `profiles(id)` | |
| `endpoint` | text not null unique | |
| `p256dh` | text not null | |
| `auth` | text not null | |
| `user_agent` | text null | |
| `last_confirmed_at` | timestamptz null | |
| `created_at` | timestamptz not null default now() | |

### `resources`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `title` | text not null | |
| `description` | text null | max 500 chars |
| `type` | `resource_type` not null | |
| `category` | `post_category` not null | |
| `file_url` | text null | |
| `loom_url` | text null | |
| `external_url` | text null | |
| `thumbnail_url` | text null | |
| `is_featured` | boolean not null default false | |
| `created_by` | uuid not null references `profiles(id)` | admin |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |

### `bookmarks`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid not null references `profiles(id)` | |
| `resource_id` | uuid not null references `resources(id)` | |
| `created_at` | timestamptz not null default now() | |

Rule:

- Unique on `user_id + resource_id`.

### `announcements`

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `author_id` | uuid not null references `profiles(id)` | admin only |
| `title` | text not null | max 200 chars |
| `body` | text not null | markdown, max 5000 chars |
| `is_active` | boolean not null default true | |
| `created_at` | timestamptz not null default now() | |
| `updated_at` | timestamptz not null default now() | |

### `content_flags`

Required for Stage 7 moderation.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `flagged_by` | uuid not null references `profiles(id)` | member or admin |
| `target_table` | text not null | `posts` or `replies` |
| `target_id` | uuid not null | |
| `reason` | `flag_reason` not null | |
| `details` | text null | |
| `status` | `flag_status` not null default `open` | |
| `resolved_by` | uuid null references `profiles(id)` | admin |
| `resolved_at` | timestamptz null | |
| `resolution_notes` | text null | |
| `created_at` | timestamptz not null default now() | |

### `webhook_events`

Required for Stripe idempotency and debugging.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider` | text not null | `stripe` |
| `provider_event_id` | text not null unique | |
| `event_type` | text not null | |
| `processed_at` | timestamptz null | |
| `status` | text not null default `received` | `received`, `processed`, `failed`, `ignored` |
| `error_message` | text null | |
| `payload_json` | jsonb not null | |
| `created_at` | timestamptz not null default now() | |

### `audit_events`

System-wide trail for admin actions and key lifecycle mutations.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `actor_type` | `audit_actor_type` not null | |
| `actor_id` | uuid null | null when source is Stripe or cron |
| `event_type` | text not null | for example `application.approved`, `membership.suspended`, `report.ready` |
| `entity_table` | text not null | |
| `entity_id` | uuid not null | |
| `metadata_json` | jsonb not null default `'{}'::jsonb` | |
| `created_at` | timestamptz not null default now() | |

## A3. Indexes And Constraints

- `profiles(email)` unique.
- `profiles(stripe_customer_id)` unique where not null.
- `profiles(stripe_subscription_id)` unique where not null.
- `applications(lower(email))` indexed.
- Partial unique index on `applications(lower(email))` for open applications where status in `pending`, `approved`, `waitlisted`, `offer_sent`.
- `reports(member_id, report_month)` unique.
- `posts(category, created_at desc)` indexed.
- `replies(post_id, created_at asc)` indexed.
- `notifications(user_id, is_read, created_at desc)` indexed.
- `resources(type, category, created_at desc)` indexed.
- `content_flags(status, created_at desc)` indexed.
- `audit_events(entity_table, entity_id, created_at desc)` indexed.

## A4. RLS Intent

Document this in the PRD so Replit does not invent policy behavior:

- Members can read and update only their own `profiles` row.
- Public application submissions should be handled by a server route or server action, not by giving the browser direct table write access.
- Members can read only their own `reports`, `notifications`, `bookmarks`, and `push_subscriptions`.
- Members can read active `announcements` and published `resources`.
- Members can create and manage only their own posts, replies, upvotes, flags, and bookmarks.
- Admins can read and write all app tables.
- `webhook_events` and `audit_events` are admin-only.
- Public routes must never use service-role credentials in the client.

## Appendix B: Route Map, APIs, Webhooks, And Background Jobs

## B1. Canonical Route Map

| Route | Access | Notes |
|---|---|---|
| `/` | public | landing page with member counter |
| `/terms`, `/privacy`, `/cookies`, `/disclaimer`, `/acceptable-use` | public | Stage 1 |
| `/login` | public | returning users |
| `/signup` | invite-gated only | requires valid `invite_token` |
| `/forgot-password`, `/reset-password` | public | standard auth flow |
| `/apply` | public | new prospects only |
| `/apply/status` | public | status lookup |
| `/migrate` | public with valid migration token | existing Stan members only |
| `/dashboard` | authenticated member | home |
| `/dashboard/submit` | active member | report submission |
| `/dashboard/reports` | active or historical member | report history |
| `/dashboard/reports/:id` | report owner or admin | single report view |
| `/community` | active member | feed |
| `/community/members` | active member | directory |
| `/community/members/:id` | active member | profile |
| `/resources` | active member | library |
| `/news` | active member | announcements |
| `/settings` | authenticated member | profile and billing |
| `/admin` | admin | KPI home |
| `/admin/applications` | admin | queue |
| `/admin/reports` | admin | report pipeline |
| `/admin/members` | admin | member management |
| `/admin/resources` | admin | resource CRUD |
| `/admin/announcements` | admin | announcement CRUD |
| `/admin/community` | admin | moderation |
| `/admin/revenue` | admin | finance charts |
| `/admin/analytics` | admin | engagement analytics |

## B2. Endpoint Or Server-Action Contracts

If Replit prefers server actions over REST for authenticated actions, that is fine. The contract below still applies.

### Public

| Contract | Method | Notes |
|---|---|---|
| `/api/members/count` | GET | returns active member count and remaining spots; cached 5 minutes |
| `/api/applications` | POST | validates fields, creates application, returns `application_id` and `status` |
| `/api/applications/status` | GET | takes `email`, returns public-safe status payload |
| `/api/access-invites/validate` | POST | validates invite token for `/signup` or `/migrate`; never leaks whether a raw email exists without a valid token |

### Authenticated member

| Contract | Method | Notes |
|---|---|---|
| `/api/profile` | GET, PATCH | settings page |
| `/api/stripe/create-checkout` | POST | creates checkout only for valid invite or migration flow |
| `/api/stripe/create-portal` | POST | creates Stripe portal session for logged-in member |
| `/api/reports` | GET | returns member report history |
| `/api/reports/submit` | POST | enforces one report per `report_month` |
| `/api/reports/:id` | GET | report detail |
| `/api/reports/:id/viewed` | PATCH | sets `viewed_at` and `status = viewed` if not already viewed |
| `/api/posts` | GET, POST | feed list and create |
| `/api/posts/:id` | GET, PATCH, DELETE | patch allowed only within 15-minute window for author; delete is soft delete |
| `/api/posts/:id/replies` | POST | create reply |
| `/api/replies/:id` | PATCH, DELETE | same edit-window rule |
| `/api/upvotes/toggle` | POST | accepts `post_id` or `reply_id` |
| `/api/flags` | POST | member flags content |
| `/api/resources` | GET | search and filter |
| `/api/bookmarks/toggle` | POST | bookmark or remove bookmark |
| `/api/announcements` | GET | active announcements list |
| `/api/notifications` | GET | optional lightweight feed if needed |
| `/api/notifications/:id/read` | PATCH | marks read |
| `/api/push-subscriptions` | POST, DELETE | browser push subscribe/unsubscribe |

### Admin

| Contract | Method | Notes |
|---|---|---|
| `/api/admin/applications` | GET | queue list with filters |
| `/api/admin/applications/:id` | GET, PATCH | approve, reject, waitlist, add notes |
| `/api/admin/members` | GET | member list |
| `/api/admin/members/:id` | PATCH | suspend, remove, update notes |
| `/api/admin/reports` | GET | admin report queue |
| `/api/admin/reports/:id` | PATCH | update status, attach links, notes |
| `/api/admin/reports/:id/upload` | POST | upload PDF to Storage |
| `/api/admin/resources` | GET, POST | admin CRUD |
| `/api/admin/resources/:id` | PATCH, DELETE | delete is soft delete if needed |
| `/api/admin/announcements` | GET, POST | admin CRUD |
| `/api/admin/announcements/:id` | PATCH, DELETE | |
| `/api/admin/community/flags` | GET | moderation queue |
| `/api/admin/community/flags/:id` | PATCH | resolve moderation item |
| `/api/admin/revenue` | GET | finance metrics |
| `/api/admin/analytics` | GET | engagement metrics |

## B3. Stripe Contract

### Stripe objects

- One Stripe product: `Conversion Club Membership`.
- One recurring monthly price: `$229`.
- No free trial.
- No annual plan in v1.

### Stripe event mapping

| Stripe event | Local action |
|---|---|
| `checkout.session.completed` | create or update `profiles` billing fields, set `membership_status = active`, set `membership_started_at`, write audit event |
| `customer.subscription.updated` | map Stripe status to `active`, `past_due`, or `canceled` |
| `customer.subscription.deleted` | set `membership_status = canceled` and set `membership_ends_at` if not already set |
| `invoice.paid` | if currently `past_due`, restore `membership_status = active` |
| `invoice.payment_failed` | set `membership_status = past_due`, create notification, send billing recovery email |
| `checkout.session.expired` | if invite still open, keep `membership_status = checkout_pending`; if invite expired, mark invite unusable |

### Idempotency

- Every Stripe webhook event must be recorded in `webhook_events` before mutation.
- If `provider_event_id` already exists, return 200 and do nothing else.
- Each webhook handler should produce one `audit_events` row for traceability.

## B4. Email Contract

Use Resend and define one template per event:

| Event | Email |
|---|---|
| application submitted | confirmation email |
| application approved | invite to sign up and checkout |
| application rejected | rejection email with optional reason |
| moved to waitlist | waitlist confirmation |
| seat offered | spot-opened email with expiry timestamp |
| migration invited | migration email with `/migrate` link |
| report ready | report-ready email |
| payment failed | billing recovery email |
| weekly digest | Monday summary |
| admin removal or suspension | account-status change email |

Rules:

- Transactional emails do not honor marketing unsubscribe.
- Weekly digest respects `email_digest_enabled`.
- Include support contact in every transactional email footer.

## B5. Push And Realtime Contract

### Push

- Web push is opt-in at the browser level.
- Store subscriptions in `push_subscriptions`.
- Send push for `report_ready`, `announcement`, `reply`, and `mention`.
- Do not send push for upvotes in v1.

### Realtime

- Realtime is optional for initial implementation.
- If used, scope it to notifications, community replies, and admin moderation updates.
- Never broadcast private report payloads to shared channels.

## B6. Background Jobs

| Job | Schedule | Purpose |
|---|---|---|
| `weekly-digest` | Monday 09:00 UTC | sends weekly summary to eligible members |
| `expire-access-invites` | hourly | marks expired unused invites and logs audit events |
| `advance-waitlist` | every 15 minutes | sends next seat offer when active seats plus unexpired approval invites are below 100 |
| `report-overdue-check` | daily 06:00 UTC | flags report submissions older than 5 days |
| `past-due-reminder` | daily 10:00 UTC | nudges members with failed payments |

Rules:

- Every job must be idempotent.
- Every job must write to `audit_events`.
- Every job failure must be visible in logs and easy for admin to trace.

## Appendix C: Acceptance Criteria By Stage

Each stage should be considered complete only when all required items in its section are true.

## C1. Stage 1 - Foundation

### Required routes

- `/`
- `/terms`
- `/privacy`
- `/cookies`
- `/disclaimer`
- `/acceptable-use`
- `/login`
- `/signup`
- `/forgot-password`
- `/reset-password`
- `/dashboard`
- `/settings`
- `/admin`
- `/admin/members`
- `/admin/payments`

### Required data

- `profiles`
- `access_invites`
- `webhook_events`
- `audit_events`

### Required integrations

- Supabase Auth
- Stripe checkout and portal
- Stripe webhooks
- Resend for transactional email

### Ship criteria

- Invite-gated `/signup` works and rejects invalid tokens.
- Login, password reset, and logout work end to end.
- Stripe checkout activates membership through webhook processing.
- Public member counter works and respects the 5-minute cache.
- Footer and five legal pages are present.
- Admin can view members and payment states.
- Non-admin users cannot access admin routes.
- RLS blocks cross-user data access.

### Explicit non-goals

- No applications
- No reports
- No community
- No resources
- No push notifications

## C2. Stage 2 - Application And Screening

### Required routes

- `/apply`
- `/apply/status`
- `/admin/applications`

### Required data

- `applications`
- application-related `audit_events`

### Required integrations

- Resend application emails

### Ship criteria

- Public application form validates all required fields.
- Duplicate open applications for the same email are blocked.
- Admin can mark application as approved, rejected, or waitlisted.
- Approval issues a valid signup invite.
- Waitlist ordering is deterministic and auditable.
- Seat-offer expiry works without manual cleanup.
- Public status page shows safe status information only.

### Explicit non-goals

- No automated approval
- No SMS
- No referral logic

## C3. Stage 3 - Member Dashboard And Reports

### Required routes

- `/dashboard`
- `/dashboard/submit`
- `/dashboard/reports`
- `/dashboard/reports/:id`
- `/admin/reports`

### Required data

- `reports`
- report-related `notifications`

### Required integrations

- Storage for PDF uploads
- Resend report-ready email

### Ship criteria

- Active members can submit exactly one ASIN per UTC report month.
- ASIN and marketplace validation is enforced server-side.
- Admin can move reports through `submitted`, `in_progress`, and `ready`.
- Member opening a ready report sets `viewed_at` once.
- Report history is visible to the report owner.
- Overdue submissions are queryable for admin.

### Explicit non-goals

- No auto-generated reports
- No multi-ASIN submissions
- No report comments

## C4. Stage 4 - Community

### Required routes

- `/community`
- `/community/members`
- `/community/members/:id`

### Required data

- `posts`
- `replies`
- `upvotes`
- `notifications`

### Required integrations

- Optional Realtime for replies and mentions

### Ship criteria

- Members can create, edit within 15 minutes, and soft-delete their own posts and replies.
- Feed sorts pinned posts first, then newest first.
- Reply nesting is limited to one level.
- Upvote toggle works for posts and replies.
- Mentions create notifications.
- Suspended members cannot post or reply.

### Explicit non-goals

- No DMs
- No media uploads
- No deep reply nesting
- No search

## C5. Stage 5 - Resources

### Required routes

- `/resources`
- `/admin/resources`

### Required data

- `resources`
- `bookmarks`

### Required integrations

- Storage if file uploads are supported

### Ship criteria

- Members can browse resources by type and category.
- Search works across title and description.
- Bookmark toggle works.
- `?type=recording` view works for workparty archive content.
- Admin can create, edit, and remove resources.

### Explicit non-goals

- No comments or ratings
- No versioning
- No folder tree
- No bulk upload

## C6. Stage 6 - News And Notifications

### Required routes

- `/news`
- `/admin/announcements`

### Required data

- `announcements`
- `push_subscriptions`
- reuse `notifications`

### Required integrations

- Web push
- weekly digest cron

### Ship criteria

- Admin can publish and edit announcements.
- Active announcements appear in `/news`.
- Dashboard shows "What's New" state using `last_seen_at`.
- Members can opt in to browser push.
- Weekly digest sends once per week to eligible members only.

### Explicit non-goals

- No mobile push
- No announcement scheduling
- No full in-app inbox beyond lightweight notifications

## C7. Stage 7 - Admin And Analytics

### Required routes

- `/admin`
- `/admin/members`
- `/admin/revenue`
- `/admin/community`
- `/admin/analytics`

### Required data

- `content_flags`
- analytics from `audit_events`

### Required integrations

- none beyond existing stack

### Ship criteria

- Admin can suspend or remove members with audit logging.
- Admin can review and resolve content flags.
- Revenue dashboard reflects Stripe-backed billing state.
- Report pipeline shows overdue items and supports bulk status updates.
- Analytics page can answer core usage questions with app-owned event data.

### Explicit non-goals

- No CRM
- No marketing campaign builder
- No PDF or Excel exports
- No multi-admin roles

## Final Handoff Guidance

Replit should build against this appendix, not against implied behavior in the original PRD. If anything here conflicts with the original PRD, this appendix should win because it resolves the implementation ambiguity rather than restating it.

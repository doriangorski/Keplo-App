# replit.md

## Overview
This full-stack web application provides AI-powered Amazon product analysis. It allows users to analyze products by ASIN, generate insights, and purchase analysis tokens. The platform aims to optimize Amazon listings through detailed review analysis, content planning, and AI-driven image generation with editing capabilities. The business vision is to become the leading platform for Amazon sellers to gain competitive intelligence and enhance product listings for higher conversion rates.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

**UI/UX Decisions:**
- **Color Scheme (Dual Theme):** Supports dark ("Obsidian Lens") and bright themes via `ThemeProvider` in `client/src/contexts/ThemeContext.tsx`. Theme state persisted to localStorage under `keplo-theme`, defaults to dark. Dark theme applied via `.dark` class on `<html>`. Bright theme: warm off-white surfaces (`#F8F7F5` base, `#FFFFFF` cards, `#F0EDE8` hover), darkened gold accent `#D4A017`, near-black text `#1A1614`. Dark theme: original Obsidian Lens palette (`#131313` base, `#1C1B1B` cards, `#F0C040` gold, `#E5E2E1` text). All colors defined as CSS variables — `:root` = bright, `.dark` = dark overrides. Toggle via sun/moon button in navigation bar. Use `text-on-surface` instead of `text-white` for text on theme backgrounds. Use `text-primary-foreground` for text on accent/primary buttons (adapts: white in bright, black in dark). Tailwind `darkMode: ["class"]` configured in `tailwind.config.ts`.
- **Typography:** Inter font system with consistent sizing via `--keplo-heading-size`, `--keplo-body-size`, etc. Display headings use `letter-spacing: -0.02em`.
- **Component Styling:** Cards use tonal `bg-card` (surface-low) with ambient shadow `shadow-[0_10px_40px_rgba(0,0,0,0.4)]` — no hard borders by default. Dialogs, popovers, dropdowns use glassmorphism: `bg-[rgba(28,27,27,0.6)] backdrop-blur-xl border-[rgba(229,226,225,0.08)]`. Inputs use ghost borders: `border-[rgba(229,226,225,0.1)] bg-[var(--surface-lowest)]` with gold focus glow. Separators use tonal `bg-[var(--surface-high)]`.
- **Button Hierarchy:** Primary actions = gold (`variant="accent"`) with inner-glow on hover, secondary = blue (`variant="blue"`), info/neutral = black (`variant="dark"`). Ghost/outline buttons use `surface-bright` on hover. Additional variants: `variant="success"` (emerald), `variant="purple"` (violet). Prefer shadcn `variant` prop for new code.
- **Interactions:** Delicate gold glow effects, subtle hover animations, and responsive touch targets. Tabs use tonal shift (not bordered) — active tab has `surface-high` bg + gold bottom border.
- **Layout:** Responsive design optimized for a mobile-first experience. Consistent `gap-6` for grids, `p-6 md:p-8` for sections. No inline `style` for theme colors — use Tailwind classes or CSS variables.
- **Page Backgrounds:** All pages use `bg-background` (maps to `--surface-base: #131313`). Never use hardcoded `bg-slate-950` or `bg-[#0F1419]` for page roots.
- **Dialog/Modal Backgrounds:** Use glassmorphism recipe. Never use hardcoded `bg-slate-900` or inline `backgroundColor` styles.
- **Back Navigation:** All inner pages use ghost variant back button: `<Button variant="ghost" size="sm">`.
- **Border Colors:** Use tonal surface differences instead of hard borders where possible. When explicit borders needed, use `border-border` (maps to `--surface-high`).
- **Dashboard:** Features a 7-tab analysis framework (Review Analysis, Raw Reviews, Priority Actions, Deep Research, Content Plan, Demographics, Rufus Analysis).
- **Image Generation UI:** Prominent display of generated images with compact action buttons and streamlined multi-image generation.
- **Image Editor:** Full-screen modal with canvas-based editing, tool palette, transform tools, undo/redo, and download.
- **Master Assistant:** Fixed-position AI chat widget at bottom-right for conversational assistance. Uses Claude tool-use architecture: a compact product summary (~5KB) in the system prompt, with 10 on-demand tools (search_reviews, get_review_stats, get_keyword_data, get_competitor_data, get_rufus_analysis, get_deep_research, get_content_plan, get_demographics, get_priority_actions, get_raw_section) that fetch specific data slices from the full analysis payload in memory. Max 5 tool rounds per conversation turn, with forced final completion if limit reached.

**Technical Implementations:**
- **Frontend:** React 18 with TypeScript, Vite, Wouter for routing, TanStack Query, Tailwind CSS with shadcn/ui.
- **Backend:** Express.js with TypeScript on Node.js, RESTful API.
- **Database:** PostgreSQL with Drizzle ORM.
- **Authentication:** Dual system supporting Replit Auth with session management and token-based (Bearer tokens) for programmatic users (30-day expiration).
- **Payment Processing:** Stripe integration with enhanced reliability - idempotent checkout sessions, customer management, immediate webhook fulfillment (checkout.session.completed), billing portal for invoice access, and double-credit prevention guards.
- **Email Services:** Gmail via Google Workspace integration for transactional emails.
- **Image Storage:** AWS S3 for persistent cloud storage.
- **AI Integration:** OpenAI GPT models (GPT-4o, GPT Image 1) for content analysis and image prompting; Google Gemini (Flash 2.0, Pro 2.5) for advanced image editing.
- **N8N Workflows:** Used for complex multi-step analysis, image generation, and automation, including userId tracking.
- **Session Management:** Robust session handling for user authentication and state persistence.
- **System Reliability:** Consecutive timeout monitoring, background timeout processing, and WebSocket-based real-time status updates.

**Feature Specifications:**
- **Product Analysis:** Analyze Amazon products by ASIN, generating comprehensive 7-section reports. Keyword Research tab supports two data formats: legacy (keyword/searchVolume/relevancy/asinRanks table) and new market intelligence format (keyword_list with search_volume, impressions, CTR, CVR, demand_momentum, seasonality_index, competition_index, and top competitor ASINs by clicks/conversions with expandable competitor panels).
- **Token System:** Users purchase analysis tokens; AI Club members receive 100 monthly tokens.
- **Analysis Retry System:** Users can self-service retry failed/timeout analyses (max 3 attempts, no additional token charge).
- **Analysis Refresh:** Users can refresh completed analyses to get updated review data. Charges 1 token for 100-review analyses and 5 tokens for 500-review analyses. Sends the same N8N webhook payload, resets analysis to processing state, and rolls back tokens on failure.
- **Project Assistant (Beta):** AI-powered chat assistant for all users.
- **Design Briefs:** AI-generated creative briefs for product images and A+ content (10 tokens). Supports multi-image generation and team collaboration. Admin users have unlimited image generation.
- **Image Editor:** AI-powered image editing available to admin users, AI Club members, and image subscription holders (1 token per edit).
- **User Management:** Admin dashboard for user, analysis, and financial management.
- **Marketplace Support:** Supports 11 Amazon marketplaces.
- **Content Revision:** System for revising design brief content via N8N with real-time UI updates.
- **Competitor Search:** AI-powered competitor analysis.
- **Public Sharing:** Generate shareable URLs for analysis reports and design briefs.
- **Admin Features:** User management, financial oversight, system settings, prompt management, error reporting, announcement system, robust moderation system for Keplo Polls, and real-time analysis failure alerts (email to admin + visual flags in admin panel for failed/timeout/missing-data analyses).
- **Demo System:** Specific analysis IDs and design briefs serve as public demos.
- **Custom Image Upload:** Allows users to upload up to 4 custom reference images (10MB max per image) for design briefs, stored on AWS S3.
- **Team Management:** Supports team invitations via email, granting full access to owner's tokens, analyses, and design briefs.
- **Video Generation (Beta):** Admin-only feature for generating AI-powered product videos with storyboards, scene editing, and custom image uploads.
- **CC Resources & Announcements:** Admin-managed resource library (guides, templates, recordings, tools) for Conversion Club members at `/cc/resources`. Members can browse, search, filter, and bookmark resources. Announcements system extended with `targetAudience` (all users vs CC members only) with CC-specific news feed at `/cc/news`. "What's New" indicator in the navigation dropdown shows unread count, cleared when visiting CC pages. Admin manages resources via the "CC Resources" tab in the admin panel.
- **Keplo Polls:** Dedicated dashboard for creating, voting, and managing polls, including SERP polls.
- **CC Community Forum:** Conversion Club members-only community at `/cc/community`. Features: membership-gated forum with 6 categories (Listing Images, Copy & Content, A/B Testing, Data & Analytics, General Discussion, Wins & Case Studies), 15-minute post edit window (admins bypass), member directory at `/cc/community/members` with individual profiles, content flagging system for posts/comments, and admin moderation queue in the admin panel. Schema: `cc_content_flags` table.
- **CC Hub Layout (`CcLayout`):** All `/cc/*` pages are wrapped in a dedicated `CcLayout` component (`client/src/components/layout/CcLayout.tsx`) that provides a left sidebar with links to Dashboard, Submit ASIN, Reports, Community, Resources, News, and Settings. The sidebar shows the member's credit balance, a notification bell, and highlights the active section. On mobile (below `md` breakpoint), the sidebar collapses to a horizontal scrollable tab bar. The main app navigation has a single "Conversion Club" entry linking to `/cc/dashboard`.
- **Brand Guidelines:** Users can define brand guidelines (fonts, style, colors, logo, notes) for design briefs. Guidelines are automatically appended to all creative directions and logos are added to reference images for AI generation. AI Brand Suggestions use Gemini 2.5 Flash with multimodal image analysis — product images are fetched, base64-encoded, and analyzed for visual DNA (color palette extraction from pixels, typography identification, brand archetype classification, and photography direction reverse-engineering). Results include photography direction (lighting, composition, styling, mood, always-include/avoid rules). Brand guidelines are now auto-generated during brief creation — product images are analyzed and guidelines applied to all elements before the user sees the brief. The "Brand Guidelines Applied" popup informs users they can adjust the auto-extracted settings.
- **Custom KW Research:** Users can upload keyword research CSV files with AI instructions, choose which listing areas to update (main image, listing images, A+ content), and the AI will revise creative directions accordingly. Previous directions are preserved as version history, and users can navigate between versions using the existing direction history arrows. Version sources are labeled (KW Research, Feedback, Manual Edit). AI prompts enforce Amazon listing image best practices: mobile-first design, one message per image, max 3 text elements, slot-based strategy (Slots 2-7), scannable bullet-point format, and designer-actionable output.
- **Hero Optimiser:** Allows users to preview and optimize generated hero images on search results, with inline Master Assistant chat and real-time generation updates.
- **Project Folders:** Users can create color-coded project folders to organize analyses and content plans. Items can be assigned to folders, moved between folders, and filtered by folder on the dashboard. Folders can be archived (not deleted) and restored from the navigation bar's Archived dropdown. Team-aware with viewingAs support.
- **CC Reports (Conversion Club Monthly Reports):** Active CC members submit one ASIN per calendar month (UTC) for a manual Keplo analysis report. Members access `/cc/dashboard` for membership overview and report status, `/cc/submit` for ASIN submission with marketplace selection (10 Keplo-supported marketplaces), `/cc/reports` for report history, and `/cc/reports/:id` for individual report details. Reports show Keplo analysis link, design brief link, Loom walkthrough embed, optional PDF download, and admin notes. Admins manage reports via a "CC Reports" tab in the admin panel with pipeline view (Submitted/In Progress/Ready). When admin marks a report as "ready", an email notification is sent to the member via Gmail. Schema: `cc_reports` table with status, URLs, and admin notes fields.
- **CC Dashboard Enrichment:** The CC dashboard (`/cc/dashboard`) includes: onboarding checklist for new members (submit ASIN, explore resources, visit community, configure settings — persists in `users.cc_onboarding_checklist` JSONB, dismissible), "Recent Community Activity" feed showing latest 5 forum posts, "New Resources" section showing resources published since last visit, enriched report cards with deliverable type badges (Analysis, Brief, Loom, PDF) and estimated delivery timeframes, and a "Your Membership" summary (join date, months active, total reports, credits used/available). Backend endpoint: `GET /api/cc/dashboard-activity`, `PATCH /api/cc/onboarding-checklist`.
- **CC Application & Screening:** Public `/apply` multi-step form for Conversion Club membership applications with admin screening workflow. Admin "CC Apps" tab allows approve/reject/waitlist decisions with automated email notifications. Waitlist advancement runs daily at 10:00 AM UTC via cron, checking capacity and sending invite emails with 72-hour expiry tokens. Atomic seat reservation (max 100 members) with rollback on email failures. Status check at `/apply/status`. Schema tables: `cc_applications`, `cc_access_invites`, `cc_capacity`. Scheduler: `server/cc-waitlist-scheduler.ts`.

## External Dependencies
- **Neon Database:** Serverless PostgreSQL hosting.
- **Stripe:** Payment gateway for token purchases and subscriptions.
- **Gmail:** Google Workspace integration for transactional email delivery.
- **Mailchimp:** Newsletter and marketing email management.
- **Replit Auth:** User authentication service.
- **N8N:** Workflow automation platform.
- **OpenAI API:** AI models (GPT-4o, GPT Image 1).
- **Google Gemini API:** AI models (Flash 2.0, Pro 2.5).
- **AWS S3:** Cloud storage for generated and edited images.
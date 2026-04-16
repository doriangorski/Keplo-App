CREATE TABLE "admin_announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" text DEFAULT 'info' NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"analysis_id" integer,
	"title" varchar DEFAULT 'New Conversation' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversation_id" integer,
	"role" varchar NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb,
	"generated_images" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "analyses" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"asin" varchar NOT NULL,
	"marketplace" varchar NOT NULL,
	"status" varchar NOT NULL,
	"results" jsonb,
	"error_message" text,
	"n8n_id" varchar,
	"webhook_id" varchar,
	"n8n_execution_id" varchar,
	"data_source" varchar DEFAULT 'n8n_webhook' NOT NULL,
	"processing_started_at" timestamp,
	"completed_at" timestamp,
	"product_title" varchar,
	"product_image_url" varchar,
	"share_id" varchar,
	"is_shared" boolean DEFAULT false,
	"retry_count" integer DEFAULT 0,
	"demographics_image" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "analyses_n8n_id_unique" UNIQUE("n8n_id"),
	CONSTRAINT "analyses_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
CREATE TABLE "analysis_type_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"analysis_id" varchar NOT NULL,
	"analysis_type" varchar NOT NULL,
	"data" jsonb NOT NULL,
	"received_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "brand_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"asset_type" varchar(20) NOT NULL,
	"file_name" varchar(255),
	"file_path" varchar(500),
	"file_size" integer,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "brief_elements" (
	"id" serial PRIMARY KEY NOT NULL,
	"brief_id" integer NOT NULL,
	"element_type" varchar NOT NULL,
	"element_index" integer DEFAULT 0 NOT NULL,
	"title" varchar,
	"description" text,
	"uploaded_image_url" varchar,
	"generated_images" jsonb DEFAULT '[]'::jsonb,
	"image_data" jsonb DEFAULT '[]'::jsonb,
	"ai_image_direction" text,
	"ai_image_prompt" text,
	"text_overlay" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "brief_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"brief_id" integer NOT NULL,
	"element_id" integer,
	"feedback_text" text NOT NULL,
	"status" varchar DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "content_plan_assistant_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"brief_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"user_input" text NOT NULL,
	"uploaded_files" jsonb DEFAULT '[]'::jsonb,
	"product_url" varchar NOT NULL,
	"main_image_url" varchar,
	"n8n_webhook_id" varchar,
	"status" varchar DEFAULT 'processing' NOT NULL,
	"response" text,
	"plan_updated" boolean DEFAULT false,
	"error_message" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"brief_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"feedback" text NOT NULL,
	"avoid_elements" text,
	"features_benefits_focus" text,
	"branding_directions" jsonb DEFAULT '{}'::jsonb,
	"uploaded_files" jsonb DEFAULT '[]'::jsonb,
	"submission_history" jsonb DEFAULT '[]'::jsonb,
	"webhook_id" varchar,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "design_briefs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"analysis_id" integer NOT NULL,
	"title" varchar NOT NULL,
	"summary" text,
	"product_title" varchar,
	"product_image_url" varchar,
	"asin" varchar,
	"marketplace" varchar DEFAULT 'us',
	"share_id" varchar,
	"is_shared" boolean DEFAULT false,
	"total_images_generated" integer DEFAULT 0,
	"image_batches_purchased" integer DEFAULT 1,
	"custom_images" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "design_briefs_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
CREATE TABLE "designers" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"clickup_user_id" varchar(50),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "designers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "email_verifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar NOT NULL,
	"code" varchar NOT NULL,
	"expires_at" timestamp NOT NULL,
	"verified" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "error_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"analysis_id" integer,
	"webhook_id" varchar,
	"subject" varchar NOT NULL,
	"description" text NOT NULL,
	"status" varchar DEFAULT 'open' NOT NULL,
	"admin_response" text,
	"admin_user_id" varchar,
	"priority" varchar DEFAULT 'medium' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "feature_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"priority" varchar DEFAULT 'medium' NOT NULL,
	"status" varchar DEFAULT 'pending' NOT NULL,
	"product_asin" varchar,
	"source" varchar,
	"admin_notes" text,
	"upvotes" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "feedback_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"subject" varchar NOT NULL,
	"message" text NOT NULL,
	"type" varchar NOT NULL,
	"status" varchar DEFAULT 'open' NOT NULL,
	"admin_response" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "image_billing_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"brief_id" integer NOT NULL,
	"batch_size" integer DEFAULT 30 NOT NULL,
	"tokens_cost" integer DEFAULT 5 NOT NULL,
	"stripe_payment_intent_id" varchar,
	"status" varchar DEFAULT 'completed' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "image_generation_prompts" (
	"id" varchar PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"description" text,
	"prompt_type" varchar NOT NULL,
	"content" text NOT NULL,
	"element_type" varchar,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "image_optimizations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"asin" varchar NOT NULL,
	"marketplace" varchar NOT NULL,
	"product_url" varchar NOT NULL,
	"status" varchar DEFAULT 'analyzing',
	"current_image_url" varchar,
	"product_title" varchar,
	"category" varchar,
	"category_id" varchar,
	"price" numeric,
	"rank" integer,
	"reviews_count" integer,
	"rating" numeric,
	"competitors_data" jsonb,
	"analysis_results" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "image_projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"subscription_id" integer NOT NULL,
	"product_name" varchar(255) NOT NULL,
	"product_asin" varchar(20),
	"status" varchar(50) DEFAULT 'awaiting_assets' NOT NULL,
	"project_month" varchar(7) NOT NULL,
	"images_requested" integer DEFAULT 2 NOT NULL,
	"images_delivered" integer DEFAULT 0 NOT NULL,
	"brief_notes" text,
	"delivery_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "image_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"plan_type" varchar(20) NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"stripe_subscription_id" varchar(255),
	"monthly_price" integer NOT NULL,
	"products_included" integer NOT NULL,
	"images_per_month" integer NOT NULL,
	"current_period_start" timestamp,
	"current_period_end" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "onboarding_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"current_step" integer DEFAULT 1 NOT NULL,
	"completed_steps" integer[] DEFAULT '{}',
	"business_profile" jsonb DEFAULT '{}'::jsonb,
	"brand_guidelines" jsonb DEFAULT '{}'::jsonb,
	"creative_preferences" jsonb DEFAULT '{}'::jsonb,
	"is_completed" boolean DEFAULT false NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "optimization_iterations" (
	"id" serial PRIMARY KEY NOT NULL,
	"optimization_id" integer NOT NULL,
	"iteration_number" integer NOT NULL,
	"generated_image_url" varchar,
	"strategy" jsonb,
	"user_feedback" jsonb,
	"metrics" jsonb,
	"is_selected" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "project_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"file_path" varchar(500) NOT NULL,
	"file_type" varchar(50) NOT NULL,
	"file_size" integer NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"designer_id" integer,
	"clickup_task_id" varchar(50),
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "project_deliverables" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"designer_id" integer,
	"file_name" varchar(255) NOT NULL,
	"file_path" varchar(500) NOT NULL,
	"file_size" integer,
	"version" integer DEFAULT 1 NOT NULL,
	"is_revision" boolean DEFAULT false NOT NULL,
	"revision_notes" text,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"review_id" varchar NOT NULL,
	"asin" varchar NOT NULL,
	"marketplace" varchar DEFAULT 'US' NOT NULL,
	"rating" integer NOT NULL,
	"title" varchar,
	"content" text NOT NULL,
	"reviewer_name" varchar,
	"review_date" timestamp NOT NULL,
	"verified_purchase" boolean DEFAULT true,
	"helpful_votes" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "reviews_review_id_unique" UNIQUE("review_id")
);
--> statement-breakpoint
CREATE TABLE "revision_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"deliverable_id" integer,
	"requested_by" varchar(255),
	"notes" text NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shared_product_analyses" (
	"id" serial PRIMARY KEY NOT NULL,
	"asin" varchar NOT NULL,
	"share_id" varchar NOT NULL,
	"user_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "shared_product_analyses_asin_unique" UNIQUE("asin"),
	CONSTRAINT "shared_product_analyses_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
CREATE TABLE "stripe_errors" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"email" varchar,
	"error_type" varchar NOT NULL,
	"error_code" varchar,
	"error_message" text NOT NULL,
	"endpoint" varchar NOT NULL,
	"http_status" integer,
	"stripe_event_id" varchar,
	"stripe_payment_intent_id" varchar,
	"stripe_session_id" varchar,
	"stripe_customer_id" varchar,
	"request_body" jsonb,
	"response_body" jsonb,
	"webhook_body" jsonb,
	"metadata" jsonb,
	"resolved" boolean DEFAULT false,
	"resolved_at" timestamp,
	"resolved_by" varchar,
	"resolution_notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "subscriber_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"product_name" varchar(255) NOT NULL,
	"asin" varchar(20),
	"marketplace" varchar(10) DEFAULT 'US',
	"category" varchar(100),
	"selling_points" text[],
	"target_audience" text,
	"competitors" text[],
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"setting_key" text NOT NULL,
	"setting_value" text NOT NULL,
	"description" text,
	"updated_at" timestamp DEFAULT now(),
	"updated_by" varchar,
	CONSTRAINT "system_settings_setting_key_unique" UNIQUE("setting_key")
);
--> statement-breakpoint
CREATE TABLE "token_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"stripe_payment_intent_id" varchar,
	"stripe_session_id" varchar,
	"tokens_added" integer NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"status" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"activity_type" varchar NOT NULL,
	"resource_type" varchar NOT NULL,
	"resource_id" integer,
	"resource_title" varchar,
	"asin" varchar,
	"tokens_used" integer DEFAULT 0,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"is_admin" boolean DEFAULT false,
	"is_ai_club_member" boolean DEFAULT false,
	"ai_club_verified" boolean DEFAULT false,
	"ai_club_joined_at" timestamp,
	"special_user" boolean DEFAULT false,
	"tokens" integer DEFAULT 1,
	"monthly_credits_allocated_at" timestamp,
	"stripe_customer_id" varchar,
	"stripe_subscription_id" varchar,
	"email_notifications" boolean DEFAULT true,
	"has_image_subscription" boolean DEFAULT false,
	"image_onboarding_completed" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ai_assistant_conversations" ADD CONSTRAINT "ai_assistant_conversations_analysis_id_analyses_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."analyses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_assistant_messages" ADD CONSTRAINT "ai_assistant_messages_conversation_id_ai_assistant_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_assistant_conversations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brand_assets" ADD CONSTRAINT "brand_assets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_brief_id_design_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."design_briefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feature_requests" ADD CONSTRAINT "feature_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image_projects" ADD CONSTRAINT "image_projects_subscription_id_image_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."image_subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image_subscriptions" ADD CONSTRAINT "image_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onboarding_progress" ADD CONSTRAINT "onboarding_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_assets" ADD CONSTRAINT "project_assets_project_id_image_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."image_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_assignments" ADD CONSTRAINT "project_assignments_project_id_image_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."image_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_assignments" ADD CONSTRAINT "project_assignments_designer_id_designers_id_fk" FOREIGN KEY ("designer_id") REFERENCES "public"."designers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_deliverables" ADD CONSTRAINT "project_deliverables_project_id_image_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."image_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_deliverables" ADD CONSTRAINT "project_deliverables_designer_id_designers_id_fk" FOREIGN KEY ("designer_id") REFERENCES "public"."designers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_requests" ADD CONSTRAINT "revision_requests_project_id_image_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."image_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_requests" ADD CONSTRAINT "revision_requests_deliverable_id_project_deliverables_id_fk" FOREIGN KEY ("deliverable_id") REFERENCES "public"."project_deliverables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_requests" ADD CONSTRAINT "revision_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_product_analyses" ADD CONSTRAINT "shared_product_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriber_products" ADD CONSTRAINT "subscriber_products_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_activities" ADD CONSTRAINT "user_activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_analysis_type_data_analysis_id" ON "analysis_type_data" USING btree ("analysis_id");--> statement-breakpoint
CREATE INDEX "idx_analysis_type_data_type" ON "analysis_type_data" USING btree ("analysis_type");--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");
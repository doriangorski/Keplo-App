# Keplo Creative Brief System - Complete Technical Documentation

## Table of Contents
1. [System Overview](#1-system-overview)
2. [Database Schema](#2-database-schema)
3. [Brief Creation Flow](#3-brief-creation-flow)
4. [AI Summary & Direction Generation](#4-ai-summary--direction-generation)
5. [Image Generation Flow](#5-image-generation-flow)
6. [N8N Webhook Architecture](#6-n8n-webhook-architecture)
7. [Content Revision System](#7-content-revision-system)
8. [Wild Card Feature](#8-wild-card-feature)
9. [Brand Guidelines](#9-brand-guidelines)
10. [Sharing & Collaboration](#10-sharing--collaboration)
11. [Image Limits & Purchasing](#11-image-limits--purchasing)
12. [Team Member Support](#12-team-member-support)
13. [API Endpoints Reference](#13-api-endpoints-reference)
14. [WebSocket Real-Time Updates](#14-websocket-real-time-updates)
15. [Frontend Components](#15-frontend-components)

---

## 1. System Overview

The Creative Brief system allows users to create AI-powered design briefs from their product analysis data. A brief contains:
- **1 Hero Image** element (main product image, Amazon Image 1)
- **6 Listing Images** (Images 2-7 for the Amazon listing)
- **Multiple A+ Content Modules** (extracted from the analysis content plan)

Each element gets an AI-generated creative direction, and users can generate images from those directions via N8N workflows that call OpenAI's image generation models (GPT Image 1).

**Cost:** 10 tokens per brief creation (deducted before brief is created).

### Tech Stack
- **Backend:** Express.js + TypeScript
- **Database:** PostgreSQL (Neon) with Drizzle ORM
- **AI Models:** OpenAI GPT-4o (text/directions), GPT Image 1 (image generation), Google Gemini (image editing)
- **Automation:** N8N workflows for image generation and content revision
- **Storage:** AWS S3 for persistent image storage
- **Real-time:** WebSocket for live generation updates
- **Frontend:** React 18 + TypeScript, TanStack Query, Tailwind CSS, shadcn/ui

---

## 2. Database Schema

### `design_briefs` table (main brief record)
**File:** `shared/schema.ts` (line ~152)

```typescript
export const designBriefs = pgTable("design_briefs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),              // Owner of the brief
  analysisId: integer("analysis_id").notNull(),       // Links to the source product analysis
  title: varchar("title").notNull(),                  // e.g. "Product Name - Design Brief"
  summary: text("summary"),                           // AI-generated summary of analysis key points
  productTitle: varchar("product_title"),
  productImageUrl: varchar("product_image_url"),      // Original Amazon product image
  customProductImageUrl: varchar("custom_product_image_url"), // User-uploaded replacement product image
  asin: varchar("asin"),
  marketplace: varchar("marketplace").default("us"),
  shareId: varchar("share_id").unique(),              // For public sharing (nanoid 16 chars)
  isShared: boolean("is_shared").default(false),
  totalImagesGenerated: integer("total_images_generated").default(0), // Running count
  imageBatchesPurchased: integer("image_batches_purchased").default(1), // 1 batch = 50 images
  customImages: jsonb("custom_images").default([]),    // Up to 6 custom reference image URLs
  wildCardUsageCount: integer("wild_card_usage_count").default(0), // Max 3 per brief
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### `brief_elements` table (individual image/module elements)
**File:** `shared/schema.ts` (line ~174)

```typescript
export const briefElements = pgTable("brief_elements", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementType: varchar("element_type").notNull(),     // 'hero', 'listing_image', 'aplus_module'
  elementIndex: integer("element_index").notNull().default(0),
  title: varchar("title"),                            // e.g. "Hero Image", "Listing Image 2"
  description: text("description"),
  uploadedImageUrl: varchar("uploaded_image_url"),     // Latest generated/uploaded image URL
  generatedImages: jsonb("generated_images").default([]),  // Array of ALL generated image URLs (history)
  imageData: jsonb("image_data").default([]),          // Array of base64-encoded image data (legacy/fallback)
  aiImageDirection: text("ai_image_direction"),        // Full AI creative direction text
  aiImagePrompt: text("ai_image_prompt"),              // Generated AI prompt for image generation
  textOverlay: text("text_overlay"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### `creative_direction_history` table (version tracking for directions)
**File:** `shared/schema.ts` (line ~192)

```typescript
export const creativeDirectionHistory = pgTable("creative_direction_history", {
  id: serial("id").primaryKey(),
  elementId: integer("element_id").notNull().references(() => briefElements.id, { onDelete: 'cascade' }),
  direction: text("direction").notNull(),             // The creative direction text
  userId: varchar("user_id").notNull(),               // Who made the change
  isActive: boolean("is_active").default(false),      // Currently active version
  source: varchar("source"),                          // 'edit', 'feedback', 'more_ideas', 'n8n_webhook'
  createdAt: timestamp("created_at").defaultNow(),
});
```

### `brand_guidelines` table (per-brief brand identity)
**File:** `shared/schema.ts` (line ~217)

```typescript
export const brandGuidelines = pgTable("brand_guidelines", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").references(() => designBriefs.id, { onDelete: 'cascade' }).notNull().unique(),
  fonts: jsonb("fonts").default([]),          // Array of font names, e.g. ["Montserrat", "Open Sans"]
  brandingStyle: varchar("branding_style"),   // e.g. "Modern", "Classic", "Bold", "Minimalist"
  colors: jsonb("colors").default({}),        // { primary: "#HEX", secondary: "#HEX", accent: "#HEX" }
  logoUrl: varchar("logo_url"),               // URL to uploaded brand logo on S3
  guidelineFileUrl: varchar("guideline_file_url"), // URL to uploaded brand guidelines PDF
  notes: text("notes"),                       // Additional brand notes/instructions
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### `brief_feedback` table
**File:** `shared/schema.ts` (line ~206)

```typescript
export const briefFeedback = pgTable("brief_feedback", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  elementId: integer("element_id"),           // Optional: specific to one element
  feedbackText: text("feedback_text").notNull(),
  status: varchar("status").notNull().default("active"), // active, resolved, archived
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### `content_revisions` table (revision submission tracking)
**File:** `shared/schema.ts` (line ~250)

```typescript
export const contentRevisions = pgTable('content_revisions', {
  id: serial('id').primaryKey(),
  briefId: integer('brief_id').references(() => designBriefs.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar('user_id').references(() => users.id).notNull(),
  feedback: text('feedback').notNull(),                    // User's revision feedback
  avoidElements: text('avoid_elements'),                   // What to avoid in revisions
  featuresBenefitsFocus: text('features_benefits_focus'),  // What to emphasize
  brandingDirections: jsonb('branding_directions').default({}), // Colors, fonts, style prefs
  uploadedFiles: jsonb('uploaded_files').default([]),       // Array of uploaded file metadata
  submissionHistory: jsonb('submission_history').default([]), // Array of submission attempts
  webhookId: varchar('webhook_id'),                        // N8N webhook tracking ID
  status: varchar('status', { length: 20 }).default('draft').notNull(), // draft, submitted, processing, completed, failed
  lastUpdated: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### `comment_authors` table (lightweight auth for collaborators)
**File:** `shared/schema.ts` (line ~267)

```typescript
export const commentAuthors = pgTable("comment_authors", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  sessionToken: varchar("session_token", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});
```

### `brief_comments` table (threaded comments on briefs/elements)
**File:** `shared/schema.ts` (line ~276)

```typescript
export const briefComments = pgTable("brief_comments", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").references(() => designBriefs.id, { onDelete: 'cascade' }).notNull(),
  elementId: integer("element_id").references(() => briefElements.id, { onDelete: 'cascade' }), // Optional
  authorId: integer("author_id").references(() => commentAuthors.id).notNull(),
  content: text("content").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("active"), // active, resolved, hidden
  parentId: integer("parent_id").references(() => briefComments.id, { onDelete: 'cascade' }), // Threaded replies
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### `content_plan_assistant_requests` table
**File:** `shared/schema.ts` (line ~232)

```typescript
export const contentPlanAssistantRequests = pgTable("content_plan_assistant_requests", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull(),
  userId: varchar("user_id").notNull(),
  userInput: text("user_input").notNull(),
  uploadedFiles: jsonb("uploaded_files").default([]),
  productUrl: varchar("product_url").notNull(),
  mainImageUrl: varchar("main_image_url"),
  n8nWebhookId: varchar("n8n_webhook_id"),
  status: varchar("status").notNull().default("processing"), // processing, completed, failed
  response: text("response"),
  planUpdated: boolean("plan_updated").default(false),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

### Drizzle Relations
**File:** `shared/schema.ts` (line ~403)

```typescript
export const designBriefsRelations = relations(designBriefs, ({ one, many }) => ({
  user: one(users, { fields: [designBriefs.userId], references: [users.id] }),
  analysis: one(analyses, { fields: [designBriefs.analysisId], references: [analyses.id] }),
}));
```

### Element Index Mapping
```
elementIndex 0   = Hero Image (Amazon Image 1)
elementIndex 1   = Listing Image 2
elementIndex 2   = Listing Image 3
elementIndex 3   = Listing Image 4
elementIndex 4   = Listing Image 5
elementIndex 5   = Listing Image 6
elementIndex 6   = Listing Image 7
elementIndex 7+  = A+ Content Modules (variable count)
```

---

## 3. Brief Creation Flow

### Endpoint: `POST /api/analyses/:id/create-brief`
**File:** `server/routes.ts` (line ~19671)
**Auth:** `authenticateWithToken` middleware (supports both session cookies and Bearer token auth)

### Complete Step-by-Step Flow:

```
1. AUTHENTICATE USER
   ├── Extract userId from req.user (with email fallback for Zapier users)
   ├── findUserByIdOrEmail(req) helper
   ├── Verify user exists in database
   └── Check user is active (not suspended)

2. SECURITY CHECKS
   ├── Rate limiting via TokenSecurityMonitor (skip for admins)
   ├── Token validation: TokenSecurityMonitor.validateTokenDeduction(userId, 10, 'brief')
   └── Balance check: user.tokens >= 10

3. TOKEN DEDUCTION (BEFORE brief creation - prevents free briefs)
   ├── storage.updateUserTokens(userId, currentTokens - 10)
   ├── TokenSecurityMonitor.logTokenTransaction(userId, -10, 'Design Brief Creation')
   └── If deduction fails → abort entire request with 500 error

4. FETCH & VALIDATE ANALYSIS
   ├── storage.getAnalysis(analysisId)
   ├── Check analysis exists (404 if not)
   └── Verify ownership: analysis.userId === userId (403 if not)

5. GENERATE AI SUMMARY
   ├── generateBriefSummary(analysis) → calls OpenAI GPT-4o
   └── Produces comprehensive multi-paragraph summary from all 7 analysis sections

6. CREATE BRIEF RECORD
   ├── storage.createDesignBrief({ userId, analysisId, title, summary, productTitle, productImageUrl, asin })
   └── Returns brief with auto-generated serial ID

7. CREATE ELEMENTS (in parallel via Promise.all)
   ├── a. HERO IMAGE (elementIndex 0)
   │   ├── generateImageDirection(analysis, 'hero') → AI creative direction
   │   └── storage.createBriefElement({ briefId, elementType: 'hero', elementIndex: 0, title: 'Hero Image', aiImageDirection })
   │
   ├── b. 6 LISTING IMAGES (elementIndex 1-6)
   │   └── For each i = 1..6:
   │       ├── generateImageDirection(analysis, 'listing_image', i+1)
   │       └── storage.createBriefElement({ briefId, elementType: 'listing_image', elementIndex: i, title: `Listing Image ${i+1}` })
   │
   └── c. A+ CONTENT MODULES (elementIndex 7+)
       ├── extractAplusModules(analysis) → parses content plan for A+ module data
       └── For each module at index j:
           └── storage.createBriefElement({ briefId, elementType: 'aplus_module', elementIndex: 7+j, title, description, aiImageDirection })

8. RETURN RESPONSE
   └── { brief, message: "Design brief created successfully" }
```

### Full Backend Code:

```typescript
// server/routes.ts ~line 19671
app.post("/api/analyses/:id/create-brief", authenticateWithToken, async (req: any, res) => {
  try {
    console.log("=== AUTHENTICATED DESIGN BRIEF CREATION START ===");
    const analysisId = parseInt(req.params.id);

    const { TokenSecurityMonitor } = await import('./token-security-monitor');

    // Step 1: Find user
    const { user, userId } = await findUserByIdOrEmail(req);
    if (!user || !userId) {
      return res.status(404).json({ message: "User not found" });
    }

    const isUserActiveResult = await checkUserActive(userId, res);
    if (!isUserActiveResult) return;

    // Step 2: Token checks
    const currentTokens = user.tokens || 0;

    if (!user.isAdmin) {
      const rateLimit = TokenSecurityMonitor.checkRateLimit(userId, 'brief');
      if (!rateLimit.allowed) {
        return res.status(429).json({ message: rateLimit.message });
      }
    }

    const validation = await TokenSecurityMonitor.validateTokenDeduction(userId, 10, 'brief');
    if (!validation.isValid) {
      return res.status(400).json({ message: validation.message });
    }

    if (currentTokens < 10) {
      return res.status(400).json({
        message: "Insufficient tokens. Design brief creation requires 10 tokens."
      });
    }

    // Step 3: Deduct tokens BEFORE creating brief
    try {
      await storage.updateUserTokens(userId, currentTokens - 10);
      await TokenSecurityMonitor.logTokenTransaction(userId, -10, 'Design Brief Creation', {
        analysisId, email: user.email
      });
    } catch (tokenError: any) {
      return res.status(500).json({
        message: "Failed to deduct tokens. Please try again or contact support."
      });
    }

    // Step 4: Fetch analysis
    const analysis = await storage.getAnalysis(analysisId);
    if (!analysis) {
      return res.status(404).json({ message: "Analysis not found" });
    }

    // Verify ownership
    if (analysis.userId !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Step 5: Generate AI summary
    const aiSummary = await generateBriefSummary(analysis);

    // Step 6: Create brief record
    const brief = await storage.createDesignBrief({
      userId,
      analysisId,
      title: `${analysis.productTitle || `Product ${analysis.asin}`} - Design Brief`,
      summary: aiSummary,
      productTitle: analysis.productTitle,
      productImageUrl: analysis.productImageUrl,
      asin: analysis.asin
    });

    // Step 7: Create elements in parallel
    const elementPromises = [];

    // Hero image (elementIndex 0)
    const heroDirection = await generateImageDirection(analysis, 'hero');
    elementPromises.push(storage.createBriefElement({
      briefId: brief.id,
      elementType: 'hero',
      elementIndex: 0,
      title: 'Hero Image',
      description: 'Main product hero image for listing',
      aiImageDirection: heroDirection
    }));

    // 6 Listing images (elementIndex 1-6)
    for (let i = 1; i <= 6; i++) {
      const listingDirection = await generateImageDirection(analysis, 'listing_image', i + 1);
      elementPromises.push(storage.createBriefElement({
        briefId: brief.id,
        elementType: 'listing_image',
        elementIndex: i,
        title: `Listing Image ${i + 1}`,
        description: `Secondary product image ${i + 1}`,
        aiImageDirection: listingDirection
      }));
    }

    // A+ Content modules (elementIndex 7+)
    const aplusModules = extractAplusModules(analysis);
    aplusModules.forEach((module, index) => {
      elementPromises.push(storage.createBriefElement({
        briefId: brief.id,
        elementType: 'aplus_module',
        elementIndex: 7 + index,
        title: module.title,
        description: module.description,
        aiImageDirection: module.imageDirection
      }));
    });

    await Promise.all(elementPromises);

    res.json({ brief, message: "Design brief created successfully" });
  } catch (error: any) {
    console.error("Error creating design brief:", error);
    res.status(500).json({ message: "Failed to create design brief" });
  }
});
```

### Storage: `createDesignBrief()` Method
**File:** `server/storage.ts` (line ~2567)

```typescript
async createDesignBrief(brief: InsertDesignBrief): Promise<DesignBrief> {
  // Audit logging: tracks user, tokens, timestamps
  console.log(`🎨 DESIGN BRIEF CREATION INITIATED: User ${brief.userId}, Analysis ${brief.analysisId}`);

  // Token audit warning
  const [user] = await db.select().from(users).where(eq(users.id, brief.userId));
  if (user && (user.tokens || 0) < 10) {
    console.error(`⚠️ WARNING: Creating brief for user with insufficient tokens! Balance: ${user.tokens}`);
  }

  const [newBrief] = await db.insert(designBriefs).values(brief).returning();
  return newBrief;
}
```

### Storage: `createBriefElement()` Method
**File:** `server/storage.ts` (line ~2957)

```typescript
async createBriefElement(element: InsertBriefElement): Promise<BriefElement> {
  const [newElement] = await db.insert(briefElements).values(element).returning();
  return newElement;
}
```

---

## 4. AI Summary & Direction Generation

### `generateBriefSummary(analysis)` 
**File:** `server/routes.ts` (line ~24209)

Extracts data from all 7 analysis sections and creates a comprehensive product & content strategy summary.

```typescript
async function generateBriefSummary(analysis: any): Promise<string> {
  const results = analysis.results || {};

  // Extract from all 7 analysis sections
  const reviewAnalysis = results.reviewAnalysis || results.summary || {};
  const rawReviews = results.rawReviews || [];
  const priorityActions = results.priorityActions || {};
  const deepResearch = results.deepResearch || {};
  const contentPlan = results.contentPlan || {};
  const demographics = results.demographics || {};

  // Build data points
  const totalReviews = reviewAnalysis.total_reviews || rawReviews.length || 'Multiple';
  const avgRating = reviewAnalysis.avg_rating || 'N/A';
  const topImprovements = priorityActions.top_5_improvements || [];
  const topPositives = reviewAnalysis.top_positives || [];
  const quickWins = priorityActions.quick_wins || [];
  const mainMessage = contentPlan.strategy_focus?.main_message || '';
  const primaryCustomer = demographics.primary_customer_profile?.summary || '';
  const heroImagePlan = contentPlan.hero_image || {};
  const listingImages = contentPlan.listing_images || results.listing_images || [];

  // Constructs multi-paragraph summary covering:
  // - Performance Overview (review count, avg rating)
  // - Primary Messaging Strategy (from contentPlan.strategy_focus.main_message)
  // - Hero Image Strategy (from contentPlan.hero_image)
  // - Listing Image Plan (from contentPlan.listing_images)
  // - Customer Demographics (from demographics.primary_customer_profile)
  // - Key Improvements & Quick Wins (from priorityActions)
  // - A+ Content Strategy (from contentPlan.aplus_focus)

  return summary; // Multi-paragraph text string
}
```

### `generateImageDirection(analysis, elementType, index?)`
**File:** `server/routes.ts` (line ~24584)

Generates specific creative direction for each element type. This is the core function that creates the content of each brief element's `aiImageDirection` field.

```typescript
async function generateImageDirection(analysis: any, elementType: string, index?: number): Promise<string> {
  const results = analysis.results || {};

  // Extract comprehensive data from all analysis sections
  const contentPlan = results.contentPlan || {};
  const reviewAnalysis = results.reviewAnalysis || {};
  const priorityActions = results.priorityActions || {};
  const demographics = results.demographics || {};

  if (elementType === 'hero') {
    // Uses dedicated AI-powered hero direction generator
    return await generateAIHeroDirection(analysis);
    // Returns unique, CTR-focused creative direction with sections:
    // VISUAL DIRECTION, COMPOSITION, TEXT ELEMENTS, BRAND STYLE
  }

  if (elementType === 'listing_image') {
    // SYNC WITH CONTENT PLAN - Check for specific listing image recommendations
    // Check both contentPlan.listing_images AND root level results.listing_images
    // (N8N format varies between these locations)
    const listingImages = contentPlan.listing_images || results.listing_images || [];

    // CRITICAL: Search by the "image" field from JSON, NOT by array index!
    // N8N JSON uses: image: 1 = Hero, image: 2 = Listing Image 2, etc.
    // The index parameter IS the image number (2, 3, 4, 5, 6, 7)
    let listingImage = listingImages.find((img: any) => Number(img.image) === index);

    // FALLBACK: If no image field match, try array index
    if (!listingImage && listingImages.length > 0) {
      const fallbackIndex = index! - 1;
      listingImage = listingImages[fallbackIndex];
    }

    if (listingImage) {
      // Use exact content plan specifications
      const imageTitle = listingImage.title || `Image ${index}`;
      const imageVisual = listingImage.visual || listingImage.content || '';
      const imageType = listingImage.type || 'Feature';
      const textOverlay = listingImage.text_overlay || {};

      return `CONTENT PLAN CREATIVE DIRECTION - Image ${index}

IMAGE TYPE: ${imageType}
TITLE: ${imageTitle}
VISUAL CONCEPT: ${imageVisual}
KEY MESSAGE: ${listingImage.addresses || ''}
TEXT OVERLAY:
  Headline: ${textOverlay.headline || ''}
  Points: ${(textOverlay.points || []).join(', ')}
...`;
    }

    // Fallback: Generate from review/analysis data using rotating themes
    // Themes: "Key Benefits", "How-To Guide", "Social Proof", "Comparison", etc.
  }

  if (elementType === 'aplus_module') {
    // A+ modules use extractAplusModules() data directly
    // Direction comes from content plan's aplus_focus section
  }
}
```

### `extractAplusModules(analysis)`
**File:** `server/routes.ts` (line ~24864)

```typescript
function extractAplusModules(analysis: any): Array<{
  title: string;
  description: string;
  imageDirection: string;
}> {
  const results = analysis.results || {};
  let contentPlan = results.contentPlan || {};

  // Extraction priority:
  // 1. contentPlan.aplus_focus (N8N format: { module_1: {...}, module_2: {...} })
  // 2. contentPlan.aplus_content (array format)
  // 3. JSON embedded in contentPlan.text (markdown ```json code blocks)
  // 4. Fallback: 3 default modules generated from analysis data

  // Try aplus_focus first (N8N's preferred format)
  const aplusFocus = contentPlan.aplus_focus || {};
  const moduleKeys = Object.keys(aplusFocus).filter(k => k.startsWith('module_'));

  if (moduleKeys.length > 0) {
    return moduleKeys.map(key => {
      const module = aplusFocus[key];
      return {
        title: module.title || module.heading || `A+ Module`,
        description: module.content || module.description || '',
        imageDirection: module.image_direction || module.visual || ''
      };
    });
  }

  // Try aplus_content array
  if (Array.isArray(contentPlan.aplus_content) && contentPlan.aplus_content.length > 0) {
    return contentPlan.aplus_content.map((module: any) => ({
      title: module.title || 'A+ Content Module',
      description: module.description || module.content || '',
      imageDirection: module.imageDirection || module.image_direction || ''
    }));
  }

  // Fallback: Parse JSON from markdown text (handles truncated data)
  // ... attempts to extract aplus_focus from ```json blocks ...

  // Ultimate fallback: 3 default modules
  return [
    { title: 'Brand Story', description: '...', imageDirection: '...' },
    { title: 'Feature Showcase', description: '...', imageDirection: '...' },
    { title: 'Customer Benefits', description: '...', imageDirection: '...' }
  ];
}
```

### `reviseImageDirectionWithAI(currentDirection, feedback, analysis, element)`
**File:** `server/routes.ts` (line ~24364)

Used when a user provides feedback on a specific element's creative direction:

```typescript
async function reviseImageDirectionWithAI(
  currentDirection: string,
  feedback: string,
  analysis: any,
  element: any
): Promise<string> {
  const openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const systemPrompt = `You are an expert Amazon listing designer and creative director.
Your job is to revise image direction based on user feedback while maintaining professional
quality and conversion-focused design principles.

Context:
- Product: ${analysis?.productTitle || 'Product'}
- Element Type: ${element.elementType}
- Element Title: ${element.title}

Guidelines:
- Keep the structure and professionalism of the original direction
- Incorporate the user's feedback thoughtfully
- Maintain focus on Amazon conversion optimization
- Keep sections: VISUAL DIRECTION, COMPOSITION, TEXT ELEMENTS, BRAND STYLE`;

  const completion = await openaiClient.chat.completions.create({
    model: "gpt-4",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Current Direction:\n${currentDirection}\n\nFeedback: "${feedback}"` }
    ],
    max_tokens: 1000,
    temperature: 0.7
  });

  return completion.choices[0].message.content;
}
```

### AI Image Prompt Service
**File:** `server/aiImagePromptService.ts`

Converts creative directions into detailed image generation prompts:

```typescript
export async function generateImagePrompt(
  aiImageDirection: string,
  elementType: string,
  productTitle: string,
  elementIndex?: number,
  productImageUrl?: string
): Promise<string> {
  // Tries up to 2 attempts with refusal detection
  // Falls back to generateFallbackPrompt() if AI refuses

  const systemPrompt = `You are a professional product photography prompt generator
for e-commerce image creation. Transform creative briefs into detailed, actionable
image generation prompts optimized for AI image generators (DALL-E, Midjourney).

Guidelines:
- Professional product photography style
- Commercial-quality visuals with proper lighting
- Clear background specifications
- Technical quality requirements
- Composition and styling details`;

  const result = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "system", content: systemPrompt }, { role: "user", content: aiImageDirection }],
    max_tokens: 800,
    temperature: 0.7
  });

  return result.choices[0].message.content;
}
```

---

## 5. Image Generation Flow

### Complete Flow Diagram

```
User clicks "Generate" on an element in the dashboard
    │
    ▼
Frontend sends POST to Keplo API trigger endpoint
(e.g. POST /api/hero-image/n8n-webhook)
    │
    ▼
Keplo API enriches payload (custom product image, batch tracking, etc.)
    │
    ▼
Keplo forwards to N8N webhook URL (fire-and-forget for hero, sync for listing/A+)
    │
    ▼
N8N workflow runs:
  1. Receives creative direction + product data
  2. Generates image using OpenAI GPT Image 1
  3. Calls back to Keplo webhook with generated image
    │
    ▼
Keplo receives callback at /api/webhook/hero-image (multipart form with image file)
    │
    ▼
Keplo processes:
  1. Validates element exists
  2. Uploads image to AWS S3 (fallback: base64 data URL)
  3. Updates brief_elements record (uploadedImageUrl + generatedImages array)
  4. Increments totalImagesGenerated on the brief
  5. Tracks Wild Card usage if applicable
  6. Broadcasts WebSocket update to connected clients
    │
    ▼
Frontend receives WebSocket message → updates UI in real-time
```

### Step 1: Frontend Triggers Generation

The frontend calls one of these trigger endpoints:
- `POST /api/hero-image/n8n-webhook` — for hero images
- `POST /api/listing-image/n8n-webhook` — for listing images  
- `POST /api/aplus-image/n8n-webhook` — for A+ content images

**Request payload sent by frontend:**
```json
{
  "elementId": 123,
  "briefId": 45,
  "productTitle": "Wireless Bluetooth Headphones",
  "asin": "B0EXAMPLE",
  "marketplace": "us",
  "productImageUrl": "https://m.media-amazon.com/images/...",
  "aiImageDirection": "VISUAL DIRECTION: Create a premium hero image showing...",
  "aiImagePrompt": "Professional product photography of wireless bluetooth headphones...",
  "userId": "42850877",
  "batchId": "batch_abc123",
  "batchSize": 3,
  "batchIndex": 0,
  "isWildCard": false,
  "model": "gpt-image"
}
```

### Step 2: Keplo Forwards to N8N

**Hero Image Trigger** (`server/routes.ts` ~line 13095):

```typescript
app.post('/api/hero-image/n8n-webhook', isAuthenticated, async (req, res) => {
  const batchId = req.body.batchId;
  const batchSize = req.body.batchSize || 1;
  const isWildCard = req.body.isWildCard || req.body.wildCard || false;
  const elementId = req.body.elementId;
  const briefId = req.body.briefID || req.body.briefId;

  // Check for custom product image on the brief
  let productImageUrl = req.body.productImageUrl;
  if (req.body.briefId) {
    const brief = await storage.getDesignBrief(req.body.briefId);
    if (brief?.customProductImageUrl) {
      productImageUrl = brief.customProductImageUrl; // Override with custom
    }
  }

  const webhookData = {
    ...req.body,
    productImageUrl,
    originalProductImageUrl: originalProductImageUrl,
    expectedImageId: `img_${elementId}_${Date.now()}_${randomStr}`,
    webhookUrl: `${host}/api/webhook/image-completed`,
    executionMode: 'production'
  };

  // Track batch for multi-image generation
  if (batchId && batchSize) {
    pendingGenerations.set(batchId, {
      elementId, briefId, batchId, batchSize,
      receivedImages: new Set(),
      failedRequests: 0,
      triggeredCount: 0,
      startedAt: Date.now(),
      isWildCard, model
    });
  }

  // FIRE-AND-FORGET: Send 202 immediately, then trigger N8N async
  res.status(202).json({
    success: true,
    message: isWildCard
      ? `Wild Card generation started - ${batchSize} creative directions`
      : 'Hero image generation started',
    batchId,
    expectedImages: batchSize,
    webhookCallback: '/api/webhook/hero-image'
  });

  // Async N8N call (doesn't block HTTP response)
  void (async () => {
    try {
      const response = await callN8NWithRetry(
        'https://keplo.app.n8n.cloud/webhook/39018867-94f1-499c-a8b7-8dfdcbc9ffad',
        webhookData
      );
      // Handle success/failure, track batch
    } catch (error) {
      // Track failure, broadcast via WebSocket if majority fails
    }
  })();
});
```

**Listing Image Trigger** (`server/routes.ts` ~line 13380) — synchronous response:

```typescript
app.post('/api/listing-image/n8n-webhook', isAuthenticated, async (req, res) => {
  // Same custom product image logic as hero

  const webhookData = {
    ...req.body,
    productImageUrl,
    expectedImageId: `img_${elementId}_${Date.now()}_${randomStr}`,
    webhookUrl: `${host}/api/webhook/image-completed`,
    executionMode: 'production'
  };

  const n8nResponse = await callN8NWithRetry(
    'https://n8n.keplo.dev/webhook/323ae4c8-492c-40ba-b7f5-392cf4817322',
    webhookData
  );

  if (n8nResponse.ok) {
    res.json({ success: true, message: 'Listing image generation started' });
  } else {
    throw new Error(`N8N request failed: ${n8nResponse.status}`);
  }
});
```

### Step 3: N8N Calls Back with Generated Image

N8N sends the generated image back to Keplo via multipart form POST:

- `POST /api/webhook/hero-image`
- `POST /api/webhook/listing-image`
- `POST /api/webhook/image-completed` (generic)

**Callback payload (multipart/form-data):**
```
Fields:
  elementId: "123"
  elementType: "hero"
  briefId: "45"
  userId: "42850877"
  productTitle: "Wireless Bluetooth Headphones"
  asin: "B0EXAMPLE"
  status: "completed"
  batchId: "batch_abc123"
  batchIndex: "0"
  isWildCard: "false"
  wildCard: "false"
  timestamp: "2026-02-11T12:00:00.000Z"

File:
  image: [binary image data, JPEG/PNG]
```

### Step 4: Keplo Processes the Callback

**Hero Image Callback** (`server/routes.ts` ~line 1862):

```typescript
app.post("/api/webhook/hero-image", upload.single('image'), async (req, res) => {
  const { elementId, briefId, batchId, batchIndex, isWildCard, wildCard } = req.body;

  // 1. Validate image file exists
  if (!req.file) {
    return res.status(400).json({ error: "No image file received" });
  }
  if (!elementId) {
    return res.status(400).json({ error: "elementId is required" });
  }

  // 2. Validate element exists and is correct type
  const element = await storage.getBriefElement(parseInt(elementId));
  if (!element) return res.status(404).json({ error: "Element not found" });

  // 3. Upload to S3 (with base64 fallback)
  let imageUrl;
  try {
    const fileName = `hero_${elementId}_${Date.now()}.${req.file.mimetype.split('/')[1]}`;
    imageUrl = await S3Service.uploadImage(req.file.buffer, fileName, req.file.mimetype);
  } catch (s3Error) {
    // Fallback to base64 data URL
    imageUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  }

  // 4. Update element with new image
  await storage.updateBriefElement(parseInt(elementId), {
    uploadedImageUrl: imageUrl,
    updatedAt: new Date()
  });

  // 5. Append to generatedImages history array
  const existingImages = Array.isArray(element.generatedImages) ? element.generatedImages : [];
  existingImages.push(imageUrl);
  await storage.updateBriefElement(parseInt(elementId), {
    generatedImages: existingImages
  });

  // 6. Increment totalImagesGenerated on brief
  if (briefId) {
    await storage.incrementImageGenerationCount(parseInt(briefId), 1);
  }

  // 7. Track Wild Card usage (once per batch, max 3 per brief)
  if ((isWildCard || wildCard) && batchId) {
    const cacheKey = `brief_${actualBriefId}_batch_${batchId}`;
    if (!wildCardBatchCache.has(cacheKey)) {
      wildCardBatchCache.add(cacheKey);
      const currentCount = brief.wildCardUsageCount || 0;
      await db.update(designBriefs)
        .set({ wildCardUsageCount: currentCount + 1, updatedAt: new Date() })
        .where(eq(designBriefs.id, actualBriefId));
      // Cache entry auto-expires after 1 hour
      setTimeout(() => wildCardBatchCache.delete(cacheKey), 3600000);
    }
  }

  // 8. WebSocket broadcast for real-time UI update
  WebSocketService.broadcastToElementChannel(parseInt(elementId), {
    type: 'image_generated',
    elementId: parseInt(elementId),
    briefId: parseInt(briefId),
    imageUrl,
    batchId,
    batchIndex
  });

  // 9. Track batch completion
  if (batchId && pendingGenerations.has(batchId)) {
    const batch = pendingGenerations.get(batchId);
    batch.receivedImages.add(parseInt(batchIndex));
    if (batch.receivedImages.size >= batch.batchSize) {
      WebSocketService.broadcastToElementChannel(parseInt(elementId), {
        type: 'batch_complete',
        elementId: parseInt(elementId),
        briefId: parseInt(briefId),
        batchId,
        totalImages: batch.batchSize
      });
      pendingGenerations.delete(batchId);
    }
  }

  res.json({ success: true, imageUrl });
});
```

### N8N Retry Logic
**File:** `server/routes.ts` (line ~154)

```typescript
async function callN8NWithRetry(
  webhookUrl: string,
  webhookData: any,
  maxRetries = 3
): Promise<Response> {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookData)
      });

      if (response.ok) return response;

      // Retry on transient errors (502 Bad Gateway, 503 Service Unavailable, 504 Timeout)
      if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
        const delay = 1000 * attempt; // 1s, 2s, 3s backoff
        console.log(`⚠️ N8N returned ${response.status}, retrying in ${delay}ms`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      return response; // Non-retryable error
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 1000 * attempt));
      }
    }
  }
  throw lastError || new Error('N8N request failed after all retries');
}
```

---

## 6. N8N Webhook Architecture

### All N8N Webhook URLs

**Base domain:** `https://keplo.app.n8n.cloud`

#### Outgoing: Keplo → N8N (triggers workflows)

| Purpose | Webhook UUID | Full URL |
|---------|-------------|----------|
| Hero Image Generation | `39018867-94f1-499c-a8b7-8dfdcbc9ffad` | `.../webhook/39018867-...` |
| Listing Image Generation | `323ae4c8-492c-40ba-b7f5-392cf4817322` | `.../webhook/323ae4c8-...` |
| A+ Image Generation | `51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b` | `.../webhook/51f470a3-...` |
| A+ Image (alt) | `6234f0fb-e00c-44de-ba9e-0ac5795b1dd5` | `.../webhook/6234f0fb-...` |
| Content Revision | `525e27be-076e-4dc0-944b-1c1f6bbef29e` | `.../webhook/525e27be-...` |
| Product Analysis | `e12344db-9351-47e0-ae69-58ee0b627979` | `.../webhook/e12344db-...` |
| Content Planner | `a3599b1b-baa2-4d66-a9da-8a4c5574c573` | `.../webhook/a3599b1b-...` |
| Data Retrieval | `data-retrieval` | `.../webhook/data-retrieval` |
| Chat Assistant | `chat-assistant-v1` | `.../webhook/chat-assistant-v1` |
| Competitor Search | `5e19e971-543a-41a6-8155-5896bd1a3858` | `.../webhook/5e19e971-...` |
| SERP Test | `9c5329f6-16d4-4a8d-b8cd-7b9c793304b4` | `.../webhook/9c5329f6-...` |

#### Incoming: N8N → Keplo (callback webhooks)

| Purpose | Keplo Endpoint | Content-Type |
|---------|---------------|--------------|
| Hero Image Completed | `POST /api/webhook/hero-image` | multipart/form-data |
| Listing Image Completed | `POST /api/webhook/listing-image` | multipart/form-data |
| Generic Image Completed | `POST /api/webhook/image-completed` | multipart/form-data |
| Master Assistant Trigger | `POST /api/webhook/trigger-image-generation` | application/json |

### Outgoing Payload Structure (Keplo → N8N)

```json
{
  "elementId": 123,
  "elementType": "hero",
  "briefId": 45,
  "briefID": 45,
  "userId": "42850877",
  "productTitle": "Wireless Bluetooth Headphones",
  "asin": "B0EXAMPLE",
  "marketplace": "us",
  "productImageUrl": "https://s3.amazonaws.com/keplo/custom_product_123.jpg",
  "originalProductImageUrl": "https://m.media-amazon.com/images/I/...",
  "aiImageDirection": "VISUAL DIRECTION: Create a premium hero image...",
  "aiImagePrompt": "Professional product photography of wireless...",
  "expectedImageId": "img_123_1707000000000_abc123",
  "webhookUrl": "https://keploscraper.com/api/webhook/image-completed",
  "executionMode": "production",
  "batchId": "batch_xyz",
  "batchSize": 3,
  "batchIndex": 0,
  "isWildCard": false,
  "wildCard": false,
  "model": "gpt-image"
}
```

### Incoming Payload Structure (N8N → Keplo)

```
POST /api/webhook/hero-image
Content-Type: multipart/form-data; boundary=...

--boundary
Content-Disposition: form-data; name="elementId"
123
--boundary
Content-Disposition: form-data; name="elementType"
hero
--boundary
Content-Disposition: form-data; name="briefId"
45
--boundary
Content-Disposition: form-data; name="userId"
42850877
--boundary
Content-Disposition: form-data; name="status"
completed
--boundary
Content-Disposition: form-data; name="batchId"
batch_xyz
--boundary
Content-Disposition: form-data; name="batchIndex"
0
--boundary
Content-Disposition: form-data; name="isWildCard"
false
--boundary
Content-Disposition: form-data; name="image"; filename="hero_123_1707000000.png"
Content-Type: image/png

[binary image data]
--boundary--
```

---

## 7. Content Revision System

Users can submit feedback to revise ALL creative directions at once. The revision goes through N8N which processes the feedback and returns updated directions for every element.

### Endpoint: `POST /api/briefs/:briefId/revision/submit`
**File:** `server/routes.ts` (line ~8197)
**Auth:** `authenticateWithToken`

### Flow:

```
1. User fills revision form (feedback, avoid elements, features focus, branding, uploaded files)
    │
    ▼
2. Keplo saves revision to content_revisions table
    │
    ▼
3. Keplo gathers ALL brief elements in correct order:
   Hero → Listing Images (sorted numerically) → A+ Modules
    │
    ▼
4. Keplo builds N8N payload with all current creative directions
    │
    ▼
5. POST to N8N content revision webhook:
   https://keplo.app.n8n.cloud/webhook/525e27be-076e-4dc0-944b-1c1f6bbef29e
    │
    ▼
6. N8N processes: applies feedback to each direction, generates revised versions
    │
    ▼
7. N8N calls back to Keplo with revised directions per element
    │
    ▼
8. Keplo updates each element's aiImageDirection with revised content
    │
    ▼
9. Saves to creative_direction_history (source: 'n8n_webhook')
    │
    ▼
10. WebSocket broadcasts revision_complete
```

### Backend Code:

```typescript
app.post('/api/briefs/:briefId/revision/submit', authenticateWithToken, upload.array('files', 10), async (req, res) => {
  const briefId = parseInt(req.params.briefId);
  const userId = getUserId(req.user);

  // 1. Handle file uploads (up to 10 files → S3)
  const files = req.files as Express.Multer.File[];
  let uploadedFiles = [];
  for (const file of files) {
    const uploadResult = await uploadFileToS3(file, userId, `revisions/${briefId}`);
    uploadedFiles.push({ key: uploadResult.key, url: uploadResult.url, originalName: file.originalname, size: uploadResult.size });
  }

  // 2. Parse revision data (supports both JSON and FormData)
  const revisionData = {
    feedback: req.body.feedback || '',
    avoidElements: req.body.avoidElements || '',
    featuresBenefitsFocus: req.body.featuresBenefitsFocus || '',
    brandingDirections: JSON.parse(req.body.brandingDirections || '{}'),
    uploadedFiles: [...existingUploaded, ...uploadedFiles]
  };

  // 3. Save revision to database
  const savedRevision = await saveRevisionData({ briefId, userId, ...revisionData });

  // 4. Gather all elements in correct order
  const elements = await storage.getBriefElements(briefId);
  const heroElements = elements.filter(el => el.elementType === 'hero');
  const listingElements = elements.filter(el => el.elementType === 'listing_image')
    .sort((a, b) => parseInt(a.title.match(/\d+/)?.[0] || '0') - parseInt(b.title.match(/\d+/)?.[0] || '0'));
  const aplusElements = elements.filter(el => el.elementType === 'aplus_module');
  const orderedElements = [...heroElements, ...listingElements, ...aplusElements];

  // 5. Build payload with current directions (uses aiImageDirection, not aiImagePrompt)
  const allImages = orderedElements.map(element => ({
    imageId: element.id.toString(),
    currentDirection: element.aiImageDirection, // CRITICAL: use aiImageDirection field
    type: element.elementType,
    title: element.title
  }));

  // 6. Send to N8N
  const webhookId = nanoid();
  const n8nPayload = {
    webhookId, briefId, userId,
    productTitle: brief.productTitle,
    asin: brief.asin,
    feedback: revision.feedback,
    avoidElements: revision.avoidElements,
    featuresBenefitsFocus: revision.featuresBenefitsFocus,
    brandingDirections: revision.brandingDirections,
    uploadedFiles: revision.uploadedFiles,
    allImages,
    productImageUrl: brief.customProductImageUrl || brief.productImageUrl
  };

  await fetch('https://keplo.app.n8n.cloud/webhook/525e27be-076e-4dc0-944b-1c1f6bbef29e', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(n8nPayload)
  });
});
```

### N8N Callback Processing:

When N8N returns with revised directions, Keplo:

```typescript
// For each revised direction in the N8N response:
for (const revisedImage of revisedDirections) {
  const imageId = parseInt(revisedImage.imageId);
  const direction = revisedImage.revisedDirection;

  // Update the element
  await storage.updateBriefElement(imageId, {
    aiImageDirection: direction,
    updatedAt: new Date()
  });

  // Save to direction history
  await db.insert(creativeDirectionHistory).values({
    elementId: imageId,
    direction,
    userId,
    isActive: true,
    source: 'n8n_webhook'
  });
}
```

---

## 8. Wild Card Feature

Wild Card generates 10 diverse creative directions for any element, then generates images for each direction simultaneously.

### Endpoint: `POST /api/ai/generate-wild-card-directions`
**File:** `server/routes.ts` (line ~13321)
**Auth:** `isAuthenticated`

```typescript
app.post('/api/ai/generate-wild-card-directions', isAuthenticated, async (req: any, res) => {
  const { productTitle, asin, marketplace, baseDirection, count = 10 } = req.body;
  const userId = getUserId(req.user);

  if (!productTitle || !asin) {
    return res.status(400).json({ error: 'productTitle and asin are required' });
  }

  // Generate 10 diverse creative directions via OpenAI
  const directions = await generateWildCardDirections(
    productTitle, asin, marketplace || 'us', baseDirection || '', count
  );

  res.json({ directions, count: directions.length, success: true });
});
```

### Wild Card Usage Tracking:

- Each brief has `wildCardUsageCount` (default 0, max 3)
- Tracked per batch using an in-memory `Set` to prevent double-counting
- When a Wild Card image arrives at the callback webhook:

```typescript
if ((isWildCard || wildCard) && batchId) {
  const cacheKey = `brief_${actualBriefId}_batch_${batchId}`;
  if (!wildCardBatchCache.has(cacheKey)) {
    wildCardBatchCache.add(cacheKey);
    const currentCount = brief.wildCardUsageCount || 0;
    await db.update(designBriefs)
      .set({ wildCardUsageCount: currentCount + 1, updatedAt: new Date() })
      .where(eq(designBriefs.id, actualBriefId));
    // Auto-cleanup after 1 hour to prevent memory leak
    setTimeout(() => wildCardBatchCache.delete(cacheKey), 60 * 60 * 1000);
  }
}
```

### Usage Check Endpoint:
```
GET /api/design-briefs/:id/wild-card-usage
→ { usageCount: 1, maxUsage: 3, remainingUses: 2 }
```

---

## 9. Brand Guidelines

Users can define brand guidelines per brief. These are automatically included in creative directions and image generation.

### Schema: `brand_guidelines` table (1:1 relationship with `design_briefs`)

### Fields:
- **fonts:** Array of font names, e.g. `["Montserrat", "Open Sans"]`
- **brandingStyle:** Category string, e.g. `"Modern"`, `"Classic"`, `"Bold"`, `"Minimalist"`
- **colors:** Object with hex codes: `{ primary: "#1A2B3C", secondary: "#4D5E6F", accent: "#FF9900" }`
- **logoUrl:** S3 URL to uploaded brand logo
- **guidelineFileUrl:** S3 URL to uploaded brand guidelines document/PDF
- **notes:** Free-text additional brand instructions

### How Brand Guidelines Are Used:

1. **Creative Directions:** When guidelines exist, their content is appended to all AI-generated creative directions for that brief
2. **Logo as Reference:** If `logoUrl` is set, it's included as a reference image when triggering N8N image generation
3. **Revision Context:** Brand guidelines are sent as `brandingDirections` in content revision payloads

### Frontend Component:
`client/src/components/brief/BrandGuidelinesModal.tsx` — Full modal editor for all brand guideline fields with logo upload capability.

---

## 10. Sharing & Collaboration

### Share a Brief Publicly

**Endpoint:** `POST /api/design-briefs/:id/share`
**File:** `server/routes.ts` (line ~22127)

```typescript
app.post("/api/design-briefs/:id/share", express.json(), async (req: any, res) => {
  const briefId = parseInt(req.params.id);

  // Verify ownership
  const brief = await storage.getDesignBrief(briefId);
  const isOwner = await storage.checkUserOwnership(userId, brief.userId);
  if (!isOwner) return res.status(403).json({ message: "Access denied" });

  // If already shared, return existing share link
  if (brief.shareId) {
    return res.json({
      shareId: brief.shareId,
      shareUrl: `${host}/shared-brief/${brief.shareId}`
    });
  }

  // Generate unique share ID
  const shareId = nanoid(16);
  const sharedBrief = await storage.shareDesignBrief(briefId, shareId);

  res.json({
    shareId,
    shareUrl: `${host}/shared-brief/${shareId}`,
    brief: sharedBrief
  });
});
```

### View Shared Brief (Public)

**Endpoint:** `GET /api/shared-brief/:shareId`
- No authentication required
- Returns brief + elements + feedback
- Used by external collaborators, clients, team members

```typescript
app.get("/api/shared-brief/:shareId", async (req, res) => {
  const brief = await storage.getDesignBriefByShareId(shareId);
  if (!brief) return res.status(404).json({ message: "Shared brief not found" });

  const elements = await storage.getBriefElements(brief.id);
  const feedback = await storage.getBriefFeedback(brief.id);

  res.json({ brief, elements, feedback });
});
```

### Comments System

**Tables:** `comment_authors` + `brief_comments`

- **Lightweight auth:** Collaborators identify themselves with name + email + session token (no full account required)
- **Threaded replies:** `parentId` field enables comment threads
- **Per-element:** Comments can be on the whole brief or a specific element
- **Status management:** active → resolved → hidden

---

## 11. Image Limits & Purchasing

### Default Limit: 50 images per brief (1 batch)

### Check Remaining Quota

**Endpoint:** `GET /api/design-briefs/:briefId/check-image-limit`

```typescript
app.get("/api/design-briefs/:briefId/check-image-limit", async (req: any, res) => {
  const briefId = parseInt(req.params.briefId);
  const requestedCount = parseInt(req.query.count as string) || 1;

  // Admin users get unlimited images (bypass check)
  let userId;
  if (req.user) {
    userId = getUserId(req.user);
  }

  const limitCheck = await storage.canGenerateMoreImages(briefId, requestedCount, userId);

  res.json({
    allowed: limitCheck.allowed,
    currentCount: limitCheck.currentCount,
    limit: limitCheck.limit,                           // batchesPurchased * 50
    remainingImages: limitCheck.limit - limitCheck.currentCount,
    batchesPurchased: limitCheck.batchesPurchased
  });
});
```

### Purchase Additional Image Batch

**Endpoint:** `POST /api/design-briefs/:briefId/purchase-images`
**Cost:** 5 tokens per additional batch (adds 50 more images)

```typescript
app.post("/api/design-briefs/:briefId/purchase-images", async (req: any, res) => {
  const briefId = parseInt(req.params.briefId);
  const userId = getUserId(req.user);

  // storage.purchaseImageBatch handles:
  // 1. Check user has >= 5 tokens
  // 2. Deduct 5 tokens
  // 3. Increment imageBatchesPurchased on brief
  // 4. Return new limit
  const result = await storage.purchaseImageBatch(briefId, userId);

  res.json(result); // { success, newLimit, tokensRemaining }
});
```

### Limit Calculation:
```
limit = imageBatchesPurchased * 50
Default: 1 batch = 50 images
After 1 purchase: 2 batches = 100 images
Admin users: unlimited (bypass)
```

---

## 12. Team Member Support

When fetching briefs, the system resolves team membership to show the correct owner's data.

### Brief Listing with Team Support

**Endpoint:** `GET /api/design-briefs`
**File:** `server/routes.ts` (line ~19874)

```typescript
app.get("/api/design-briefs", authenticateWithToken, async (req: any, res) => {
  let userId = req.user?.claims?.sub || req.user?.id;

  // Get user and resolve team context
  let user = await storage.getUser(userId);

  if (user) {
    // Get effective user ID for team member support
    const { effectiveUserId, isTeamMember } = await getEffectiveUserId(
      userId, viewingPreference, user.email
    );
    briefs = await storage.getDesignBriefsByUser(effectiveUserId);

    if (isTeamMember) {
      console.log(`Team member ${userId} fetching briefs for owner ${effectiveUserId}`);
    }
  }

  // Add demo brief 645 to all users' dashboards
  const hasBrief645 = briefs.some(b => b.id === 645);
  if (!hasBrief645) {
    const demoBrief = await storage.getDesignBrief(645);
    if (demoBrief) {
      demoBrief.isDemoBrief = true;
      briefs.push(demoBrief);
    }
  }

  // Paginate and return
  res.json({ briefs: paginatedBriefs, pagination: { page, limit, totalCount, totalPages, hasMore } });
});
```

### Storage Layer Team Resolution:

```typescript
async getDesignBriefsByUser(userId: string): Promise<DesignBrief[]> {
  // Resolves team context automatically
  const { effectiveUserId } = await this.getEffectiveUserId(userId);

  return db.select()
    .from(designBriefs)
    .where(eq(designBriefs.userId, effectiveUserId))
    .orderBy(desc(designBriefs.createdAt));
}
```

---

## 13. API Endpoints Reference

### Brief CRUD

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/analyses/:id/create-brief` | Token | Create new brief (costs 10 tokens) |
| `GET` | `/api/design-briefs` | Token | List user's briefs (paginated, team-aware) |
| `GET` | `/api/design-briefs/:id/all-images` | Token | Bulk fetch all images for a brief |
| `POST` | `/api/design-briefs/:id/share` | Session | Share brief publicly (generates shareId) |
| `GET` | `/api/shared-brief/:shareId` | None | View shared brief (public) |
| `POST` | `/api/design-briefs/:briefId/translate` | Session | Translate brief to marketplace language |
| `POST` | `/api/design-briefs/:id/feedback` | None | Submit feedback on brief |

### Image Generation Triggers

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/hero-image/n8n-webhook` | Session | Trigger hero image generation via N8N |
| `POST` | `/api/listing-image/n8n-webhook` | Session | Trigger listing image generation via N8N |
| `POST` | `/api/aplus-image/n8n-webhook` | Session | Trigger A+ image generation via N8N |
| `POST` | `/api/hero-image/generate-n8n` | Session | Alternative hero generation trigger |
| `POST` | `/api/ai/generate-wild-card-directions` | Session | Generate 10 Wild Card creative directions |
| `GET` | `/api/design-briefs/:briefId/check-image-limit` | None | Check remaining image generation quota |
| `POST` | `/api/design-briefs/:briefId/purchase-images` | Session | Purchase additional 50-image batch (5 tokens) |
| `GET` | `/api/design-briefs/:id/wild-card-usage` | Token | Check Wild Card usage count |

### N8N Callback Webhooks (incoming from N8N)

| Method | Endpoint | Auth | Content-Type | Description |
|--------|----------|------|--------------|-------------|
| `POST` | `/api/webhook/hero-image` | None | multipart/form-data | Receive generated hero image |
| `POST` | `/api/webhook/listing-image` | None | multipart/form-data | Receive generated listing image |
| `POST` | `/api/webhook/image-completed` | None | multipart/form-data | Generic image completion callback |
| `POST` | `/api/webhook/trigger-image-generation` | None | application/json | N8N Master Assistant image trigger |

### Content Revisions

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/briefs/:briefId/revision/submit` | Token | Submit content revision to N8N |

### Custom Images

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/design-briefs/:id/custom-images` | Session | Upload custom reference image (max 4, 10MB) |
| `DELETE` | `/api/design-briefs/:id/custom-images/:index` | Session | Delete custom reference image |
| `PUT` | `/api/design-briefs/:id/custom-product-image` | Session | Update custom product image URL |

### Admin Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/admin/design-briefs` | Admin | List ALL briefs across all users |
| `GET` | `/api/admin/design-briefs/:id` | Admin | Get brief details + elements + user info |
| `POST` | `/api/admin/design-briefs/:id/sync-directions` | Admin | Sync directions from N8N analysis JSON |
| `GET` | `/api/admin/design-brief-workflows` | Admin | Get recent brief creation workflow logs |

### Admin Sync Directions

**Endpoint:** `POST /api/admin/design-briefs/:id/sync-directions`
**File:** `server/routes.ts` (line ~18735)

This endpoint directly injects creative directions from the analysis's N8N JSON data into brief elements. Used when N8N analysis contains listing_images and aplus_focus data:

```typescript
// Maps: image 1 = Hero (skip), image 2 = Listing Image 2 (elementIndex 1), etc.
// Maps: aplus_focus.module_1 = A+ Module 1, module_2 = A+ Module 2, etc.
app.post("/api/admin/design-briefs/:id/sync-directions", isAdmin, async (req, res) => {
  // Get analysis results
  const results = analysis.results || {};
  const listingImages = results.listing_images || contentPlan.listing_images || [];
  const aplusFocus = results.aplus_focus || contentPlan.aplus_focus || {};

  // Direct injection: map by image number field
  for (let amazonImageNum = 2; amazonImageNum <= 7; amazonImageNum++) {
    const elementIndex = amazonImageNum - 1;
    // Find element, find matching JSON data, update aiImageDirection
  }
});
```

---

## 14. WebSocket Real-Time Updates

The system uses WebSocket channels per element ID for real-time image generation updates.

### Broadcast Events:

```typescript
// Single image generated
WebSocketService.broadcastToElementChannel(elementId, {
  type: 'image_generated',
  elementId,
  briefId,
  imageUrl,
  batchId,
  batchIndex
});

// All images in batch completed
WebSocketService.broadcastToElementChannel(elementId, {
  type: 'batch_complete',
  elementId,
  briefId,
  batchId,
  totalImages: batchSize
});

// Batch generation failed
WebSocketService.broadcastToElementChannel(elementId, {
  type: 'batch_failed',
  elementId,
  briefId,
  error: "Error message describing what went wrong",
  batchId,
  isRecoverable: true  // Signals UI this might be a temporary issue
});
```

### In-Memory Batch Tracking:

```typescript
// Map of active batch generations
const pendingGenerations = new Map<string, {
  elementId: number,        // Which element the images are for
  briefId: number,          // Which brief
  batchId: string,          // Unique batch identifier
  batchSize: number,        // Expected number of images
  receivedImages: Set<number>, // Set of received batchIndex values
  failedRequests: number,   // Count of failed N8N requests
  triggeredCount: number,   // How many requests were sent
  startedAt: number,        // Timestamp for timeout tracking
  isWildCard: boolean,      // Whether this is a Wild Card batch
  model: string             // AI model used (e.g. 'gpt-image')
}>();
```

### Failure Handling:
- Individual failures are tracked per batch
- `batch_failed` is only broadcast when **majority** (> 50%) of requests fail
- This prevents false negatives when 1 of 3 images fails temporarily
- Non-tracked batch failures broadcast recoverable error signals

---

## 15. Frontend Components

### Component File Map

```
client/src/components/
├── ui/
│   ├── create-brief-button.tsx           # Brief creation button + modal (1288 lines)
│   ├── design-brief-share-button.tsx     # Share brief functionality
│   ├── image-usage-tracker.tsx           # (moved to brief/)
│   └── out-of-credits-modal.tsx          # Insufficient tokens modal
│
├── brief/
│   ├── design-brief-dashboard-v2.tsx     # Main brief dashboard (current version)
│   ├── hero-image-generator-v5.tsx       # Hero image generation UI (current)
│   ├── listing-image-generator-v5.tsx    # Listing image generation UI (current)
│   ├── aplus-image-generator-v5.tsx      # A+ image generation UI (current)
│   ├── BrandGuidelinesModal.tsx          # Brand guidelines editor modal
│   ├── CustomImageUpload.tsx             # Custom reference image upload
│   ├── SerpPreviewModal.tsx              # SERP preview for hero images
│   ├── owner-comment-panel.tsx           # Owner comment/collaboration panel
│   ├── shared-brief-comments.tsx         # Public shared brief comments
│   ├── content-plan-assistant.tsx        # AI content plan assistant
│   ├── more-ideas-dialog.tsx             # "More Ideas" AI direction dialog
│   ├── product-image-replacer.tsx        # Replace product image UI
│   ├── TranslateBriefModal.tsx           # Marketplace translation dialog
│   ├── image-usage-tracker.tsx           # Image generation quota tracker
│   └── aws-loading-stage.tsx             # S3 upload progress indicator
│
├── image-editor/
│   └── ImageEditor.tsx                   # Full-screen AI image editor
│
└── chat/
    └── MasterAssistant.tsx               # AI chat widget (brief-context-aware)
```

### Data Fetching Patterns (TanStack Query):

```typescript
// Fetch user's briefs (paginated)
const { data, isLoading } = useQuery({
  queryKey: ['/api/design-briefs'],
});

// Fetch all images for a brief (bulk)
const { data: allImages } = useQuery({
  queryKey: ['/api/design-briefs', briefId, 'all-images'],
});

// Check image generation limit
const { data: limitCheck } = useQuery({
  queryKey: ['/api/design-briefs', briefId, 'check-image-limit'],
});

// Check Wild Card usage
const { data: wildCardUsage } = useQuery({
  queryKey: ['/api/design-briefs', briefId, 'wild-card-usage'],
});

// Create brief mutation
const createBrief = useMutation({
  mutationFn: (analysisId: number) =>
    apiRequest('POST', `/api/analyses/${analysisId}/create-brief`),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['/api/design-briefs'] });
  },
});

// Trigger image generation
const generateImage = useMutation({
  mutationFn: (data: any) =>
    apiRequest('POST', '/api/hero-image/n8n-webhook', data),
});

// Submit content revision
const submitRevision = useMutation({
  mutationFn: (formData: FormData) =>
    fetch(`/api/briefs/${briefId}/revision/submit`, {
      method: 'POST',
      body: formData, // multipart for file uploads
    }),
});
```

---

## Summary Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                             │
│                                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────────┐   │
│  │ Create Brief │  │ Brief        │  │ Image Generators        │   │
│  │ Button       │  │ Dashboard    │  │ (Hero/Listing/A+)       │   │
│  └──────┬──────┘  └──────┬───────┘  └────────────┬────────────┘   │
│         │                │                        │                 │
│         │         TanStack Query           WebSocket Client         │
└─────────┼────────────────┼────────────────────────┼─────────────────┘
          │                │                        │
          ▼                ▼                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKEND (Express.js)                           │
│                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐   │
│  │ /create-brief   │  │ /design-briefs  │  │ /n8n-webhook     │   │
│  │ Token deduction │  │ Team-aware      │  │ Image triggers   │   │
│  │ AI summary gen  │  │ Pagination      │  │ Fire-and-forget  │   │
│  │ Element creation│  │ Demo brief      │  │ Batch tracking   │   │
│  └────────┬────────┘  └────────┬────────┘  └────────┬─────────┘   │
│           │                    │                     │              │
│  ┌────────▼────────────────────▼─────────────────────▼──────────┐  │
│  │                    STORAGE LAYER (Drizzle ORM)                │  │
│  │  createDesignBrief() | getDesignBriefsByUser()                │  │
│  │  createBriefElement() | updateBriefElement()                  │  │
│  │  canGenerateMoreImages() | incrementImageGenerationCount()    │  │
│  └──────────────────────────┬───────────────────────────────────┘  │
│                             │                                      │
│  ┌──────────────────────────▼───────────────────────────────────┐  │
│  │              WEBHOOK CALLBACKS (from N8N)                     │  │
│  │  /api/webhook/hero-image      ← multipart image upload       │  │
│  │  /api/webhook/listing-image   ← multipart image upload       │  │
│  │  /api/webhook/image-completed ← generic callback             │  │
│  │  → S3 Upload → DB Update → WebSocket Broadcast               │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
          │                                    ▲
          │ Trigger                            │ Callback
          ▼                                    │
┌─────────────────────────────────────────────────────────────────────┐
│                         N8N WORKFLOWS                               │
│                                                                     │
│  Hero:    /webhook/39018867-94f1-499c-a8b7-8dfdcbc9ffad            │
│  Listing: /webhook/323ae4c8-492c-40ba-b7f5-392cf4817322            │
│  A+:      /webhook/51f470a3-dee6-4fb7-89c8-bbc76aa3dd8b            │
│  Revise:  /webhook/525e27be-076e-4dc0-944b-1c1f6bbef29e            │
│                                                                     │
│  Flow: Receive data → Generate image (OpenAI GPT Image 1)          │
│        → POST image back to Keplo callback webhook                  │
└─────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                              │
│                                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ OpenAI   │  │ AWS S3   │  │ Neon     │  │ WebSocket Server │   │
│  │ GPT-4o   │  │ Image    │  │ Postgres │  │ Real-time        │   │
│  │ GPT Img  │  │ Storage  │  │ Database │  │ Updates          │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Key Implementation Notes

1. **Token deduction happens BEFORE brief creation** — prevents free brief creation if any subsequent step fails
2. **Hero image triggers use fire-and-forget** — 202 response sent immediately, N8N call is async
3. **Listing/A+ triggers are synchronous** — wait for N8N response before replying
4. **Image callbacks upload to S3 first** — with base64 fallback if S3 fails
5. **Wild Card usage tracked per batch, not per image** — in-memory cache with 1-hour TTL
6. **Content revision sends ALL directions to N8N** — not just the changed ones
7. **Element ordering is critical for revisions** — Hero → Listings (sorted by number) → A+ Modules
8. **The `aiImageDirection` field contains the creative direction, `aiImagePrompt` contains the generation prompt** — revision system uses `aiImageDirection`
9. **Demo brief (ID 645)** is automatically injected into every user's brief list
10. **Team members see their owner's briefs** when `getEffectiveUserId()` resolves team context

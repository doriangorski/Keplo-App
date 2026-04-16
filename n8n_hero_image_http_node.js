/**
 * N8N HTTP Node Code for Hero Image Generation Workflow
 * Processes incoming webhook requests for Amazon main image enhancement
 * Responds with structured data for image generation pipeline
 */

// Get the incoming webhook data
const webhookData = $input.all()[0].json;

// Extract key information from the webhook
const {
  requestID,
  webhookid,
  asin,
  title,
  imageUrl,
  marketplace,
  userId,
  email,
  productInfo,
  imageGenerationRequest,
  callbackUrl,
} = webhookData;

// Validate required fields
if (!asin || !title || !imageUrl) {
  return {
    json: {
      error: "Missing required fields: asin, title, or imageUrl",
      status: "failed",
      requestID: requestID || "unknown",
    },
  };
}

// Parse product information for prompt enhancement
const category = productInfo?.category || "General";
const brand = productInfo?.brand || "Unknown Brand";
const keyFeatures = productInfo?.keyFeatures || [];
const mainBenefits = productInfo?.mainBenefits || [];
const targetAudience = productInfo?.targetAudience || "general consumers";

// Generate enhanced AI prompt based on product data
function generateEnhancedPrompt(basePrompt, productData) {
  const enhancedPrompt = `${basePrompt}

Product Context:
- Brand: ${productData.brand}
- Category: ${productData.category}
- Target Audience: ${productData.targetAudience}
- Key Features: ${productData.keyFeatures.join(", ")}
- Main Benefits: ${productData.mainBenefits.join(", ")}

Enhancement Instructions:
- Emphasize the product's unique selling points visually
- Use lighting and effects that match the ${productData.category.toLowerCase()} category
- Ensure the enhanced image appeals to ${productData.targetAudience}
- Maintain Amazon marketplace compliance with pure white background
- Add subtle professional effects that highlight key benefits
- Preserve product authenticity while adding marketing appeal`;

  return enhancedPrompt;
}

// Create enhanced prompt
const enhancedPrompt = generateEnhancedPrompt(
  imageGenerationRequest?.prompt ||
    `Create a professional Amazon main image for ${title}. Use pure white background (#FFFFFF) with professional lighting and subtle enhancement effects.`,
  {
    brand,
    category,
    targetAudience,
    keyFeatures,
    mainBenefits,
  },
);

// Determine image enhancement style based on category
function getEnhancementStyle(category, benefits) {
  const categoryStyles = {
    sports: "dynamic_motion_effects",
    beauty: "elegant_glow_effects",
    electronics: "tech_precision_effects",
    home: "lifestyle_ambient_effects",
    health: "clean_medical_effects",
    automotive: "industrial_strength_effects",
    fashion: "premium_luxury_effects",
    toys: "vibrant_playful_effects",
  };

  const categoryKey = category.toLowerCase();
  for (const [key, style] of Object.entries(categoryStyles)) {
    if (categoryKey.includes(key)) {
      return style;
    }
  }

  return "professional_enhancement_effects";
}

const enhancementStyle = getEnhancementStyle(category, mainBenefits);

// Prepare response data for image generation pipeline
const responseData = {
  // Workflow tracking
  requestID: requestID || `img-gen-${Date.now()}`,
  webhookId: webhookid,
  status: "processing",
  timestamp: new Date().toISOString(),

  // Product information
  product: {
    asin,
    title,
    originalImageUrl: imageUrl,
    marketplace,
    category,
    brand,
  },

  // User context
  user: {
    userId,
    email,
  },

  // Image generation parameters
  imageGeneration: {
    prompt: enhancedPrompt,
    style: enhancementStyle,
    elementType: imageGenerationRequest?.elementType || "hero_image",
    elementIndex: imageGenerationRequest?.elementIndex || 0,

    // Technical parameters
    parameters: {
      background: "#FFFFFF",
      resolution: "2000x2000",
      format: "PNG",
      quality: "high",
      lighting: "professional_studio",
      shadows: "subtle",
      enhancement_level: "moderate",
    },
  },

  // Callback configuration
  callback: {
    url:
      callbackUrl ||
      "https://keplo-analytics.replit.app/api/webhook/image-generation-complete",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "N8N-Hero-Image-Workflow",
    },
  },

  // Processing metadata
  workflow: {
    name: "hero_image_generation",
    version: "1.0",
    node: "image_generation_processor",
    processingStarted: new Date().toISOString(),
  },
};

// Add marketplace-specific enhancements
const marketplaceConfig = {
  us: { currency: "USD", locale: "en-US" },
  uk: { currency: "GBP", locale: "en-GB" },
  de: { currency: "EUR", locale: "de-DE" },
  fr: { currency: "EUR", locale: "fr-FR" },
  it: { currency: "EUR", locale: "it-IT" },
  es: { currency: "EUR", locale: "es-ES" },
  ca: { currency: "CAD", locale: "en-CA" },
  jp: { currency: "JPY", locale: "ja-JP" },
  mx: { currency: "MXN", locale: "es-MX" },
  in: { currency: "INR", locale: "en-IN" },
};

responseData.marketplace = {
  code: marketplace,
  config: marketplaceConfig[marketplace] || marketplaceConfig["us"],
};

// Log processing start
console.log(`🎨 Starting hero image generation for ASIN: ${asin}`);
console.log(`📦 Product: ${title}`);
console.log(`🎯 Enhancement Style: ${enhancementStyle}`);
console.log(`🌍 Marketplace: ${marketplace}`);

// Return structured response for next workflow nodes
return {
  json: responseData,
};

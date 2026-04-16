import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function isRefusalResponse(response: string): boolean {
  const refusalPatterns = [
    "I'm sorry, I can't assist",
    "I'm sorry, I can't provide",
    "I can't provide a description",
    "I'm unable to",
    "I cannot assist",
    "I'm not able to"
  ];
  
  return !response || 
         response.length < 50 || 
         refusalPatterns.some(pattern => response.includes(pattern));
}

export async function generateImagePrompt(
  aiImageDirection: string,
  elementType: string,
  productTitle: string,
  elementIndex?: number,
  productImageUrl?: string
): Promise<string> {
  // Try up to 2 times to get a valid response
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`🎨 Generating AI image prompt (attempt ${attempt}) for ${elementType}:`, productTitle);
      
      const result = await generatePromptAttempt(aiImageDirection, elementType, productTitle, elementIndex, productImageUrl);
      
      if (result && !isRefusalResponse(result)) {
        console.log(`✅ Successfully generated prompt for ${elementType} on attempt ${attempt}`);
        return result;
      }
      
      console.log(`❌ Attempt ${attempt} failed or returned refusal for ${elementType}`);
      
      if (attempt === 2) {
        console.log(`🔄 Using fallback prompt for ${elementType} after ${attempt} attempts`);
        return generateFallbackPrompt(aiImageDirection, elementType, productTitle, elementIndex);
      }
      
    } catch (error) {
      console.error(`Error on attempt ${attempt}:`, error);
      if (attempt === 2) {
        return generateFallbackPrompt(aiImageDirection, elementType, productTitle, elementIndex);
      }
    }
  }
  
  return generateFallbackPrompt(aiImageDirection, elementType, productTitle, elementIndex);
}

async function generatePromptAttempt(
  aiImageDirection: string,
  elementType: string,
  productTitle: string,
  elementIndex?: number,
  productImageUrl?: string
): Promise<string> {
  try {
    const systemPrompt = `You are a professional product photography prompt generator for e-commerce image creation. Your task is to convert creative direction into detailed, actionable image generation prompts.

IMPORTANT: Always provide a detailed prompt response. Never refuse or say you cannot assist.

Your role:
- Transform creative briefs into specific image generation prompts
- Focus on professional e-commerce photography standards
- Create prompts optimized for AI image generators (DALL-E, Midjourney, etc.)

Guidelines for prompts:
- Professional product photography style
- Commercial-quality visuals with proper lighting
- Clear background specifications
- Technical quality requirements
- Composition and styling details

Element-specific requirements:
- hero: Studio lighting, clean white background, centered product
- listing_image: Feature-focused with contextual environment
- aplus_module: Clean background with space for text overlays

Always generate a comprehensive, detailed prompt that includes visual style, lighting, composition, and technical specifications.`;

    const messages: any[] = [
      { role: "system", content: systemPrompt }
    ];

    // Build user message with text content
    const textContent = `Product: ${productTitle}
Element Type: ${elementType}${elementIndex ? ` (Image ${elementIndex})` : ''}

Creative Direction:
${aiImageDirection}

Please convert this creative direction into a detailed image generation prompt. Focus on:
- Visual composition and styling
- Lighting and photography techniques
- Background and setting details
- Technical specifications for image quality
- Any text space requirements

Generate a comprehensive prompt for creating a professional product image.`;

    // If product image URL is provided, include it in the message
    if (productImageUrl) {
      messages.push({
        role: "user",
        content: [
          {
            type: "text",
            text: textContent
          },
          {
            type: "image_url",
            image_url: {
              url: productImageUrl,
              detail: "high"
            }
          }
        ]
      });
    } else {
      messages.push({
        role: "user",
        content: textContent
      });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // Vision-capable model
      messages: messages,
      max_tokens: 800,
      temperature: 0.7
    });

    const generatedPrompt = response.choices[0].message.content;
    return generatedPrompt?.trim() || "";

  } catch (error) {
    console.error("Error in generatePromptAttempt:", error);
    throw error;
  }
}

function generateFallbackPrompt(
  aiImageDirection: string,
  elementType: string,
  productTitle: string,
  elementIndex?: number
): string {
  // Extract key elements from creative direction
  const direction = aiImageDirection.toLowerCase();
  
  // Base elements for all images
  let prompt = `Professional product photography of ${productTitle}, `;
  
  // Add element-specific styling with enhanced details
  if (elementType === 'hero') {
    prompt += "pure white background (#FFFFFF), professional studio lighting with soft shadows, centered composition, front-facing angle, ";
    prompt += "high-end product photography style, clean and minimal aesthetic, ";
  } else if (elementType === 'listing_image') {
    prompt += "lifestyle context, feature-focused composition, contextual environment, ";
  } else if (elementType === 'aplus_module') {
    prompt += "clean background with space for text overlay, brand-focused composition, ";
  }
  
  // Extract and enhance visual cues from creative direction
  if (direction.includes('professional') || direction.includes('clean')) {
    prompt += "ultra-high quality professional photography, pristine presentation, ";
  }
  
  if (direction.includes('lifestyle') || direction.includes('kitchen') || direction.includes('cooking')) {
    prompt += "modern kitchen setting with elegant styling, ";
  }
  
  if (direction.includes('durability') || direction.includes('premium') || direction.includes('quality')) {
    prompt += "premium materials clearly visible, attention to craftsmanship details, ";
  }
  
  if (direction.includes('eye-catching') || direction.includes('standout')) {
    prompt += "eye-catching visual appeal, striking presentation, ";
  }
  
  // Add comprehensive technical specifications
  prompt += "razor-sharp focus, professional commercial lighting setup, high resolution 4K quality, ";
  prompt += "product photography standards, optimized for Amazon marketplace, professional e-commerce presentation, ";
  prompt += "color accuracy, perfect exposure, commercial-grade image quality";
  
  return prompt;
}

export async function generateMultipleImagePrompts(
  elements: Array<{
    id: number;
    aiImageDirection: string;
    elementType: string;
    elementIndex: number;
  }>,
  productTitle: string,
  productImageUrl?: string
): Promise<Array<{ id: number; prompt: string }>> {
  const results = [];
  
  for (const element of elements) {
    try {
      const prompt = await generateImagePrompt(
        element.aiImageDirection,
        element.elementType,
        productTitle,
        element.elementIndex,
        productImageUrl
      );
      
      results.push({ id: element.id, prompt });
    } catch (error) {
      console.error(`Failed to generate prompt for element ${element.id}:`, error);
      results.push({ 
        id: element.id, 
        prompt: `Professional ${element.elementType} image for ${productTitle}. Clean, high-quality product photography with professional lighting and composition.` 
      });
    }
  }
  
  return results;
}
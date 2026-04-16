import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ImageGenerationRequest {
  prompt: string;
  productImageUrl?: string;
  elementType: 'hero' | 'listing' | 'aplus';
  productTitle: string;
  model?: 'gpt-image-1' | 'dall-e-3' | 'dall-e-2';
}

export interface ImageGenerationResult {
  imageUrl: string;
  revisedPrompt?: string;
}

/**
 * Fetch image from URL and convert to base64
 */
async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return buffer.toString('base64');
  } catch (error) {
    console.error('❌ Failed to fetch and convert image to base64:', error);
    throw new Error(`Failed to process product image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Download image from URL and save to temporary file with proper format detection
 */
async function downloadImageToFile(imageUrl: string, filename: string): Promise<string> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Import modules dynamically
    const fs = await import('fs');
    const path = await import('path');
    const os = await import('os');
    
    // Detect image format from content-type header or URL
    let detectedExtension = 'png'; // Default fallback
    const contentType = response.headers.get('content-type');
    
    if (contentType) {
      if (contentType.includes('jpeg') || contentType.includes('jpg')) {
        detectedExtension = 'jpg';
      } else if (contentType.includes('png')) {
        detectedExtension = 'png';
      } else if (contentType.includes('webp')) {
        detectedExtension = 'webp';
      }
    } else {
      // Fallback: detect from URL extension
      const urlExtension = imageUrl.split('.').pop()?.toLowerCase();
      if (urlExtension === 'jpg' || urlExtension === 'jpeg') {
        detectedExtension = 'jpg';
      } else if (urlExtension === 'png') {
        detectedExtension = 'png';
      } else if (urlExtension === 'webp') {
        detectedExtension = 'webp';
      }
    }
    
    // Create filename with proper extension
    const timestamp = Date.now();
    const properFilename = `product_ref_${timestamp}.${detectedExtension}`;
    
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, properFilename);
    
    console.log(`📥 Downloading image with detected format: ${detectedExtension}`);
    console.log(`📁 Content-Type: ${contentType || 'unknown'}`);
    console.log(`💾 Saving to: ${tempFilePath}`);
    
    fs.writeFileSync(tempFilePath, buffer);
    return tempFilePath;
  } catch (error) {
    console.error('❌ Failed to download image:', error);
    throw new Error(`Failed to download product image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate AI image with product image reference using GPT Image 1 edit API
 * Uses client.images.edit() with both prompt and reference image as specified
 */
async function generateImageWithProductReference(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
  let imagePrompt = '';
  let tempImagePath = '';
  
  try {
    if (!request.productImageUrl) {
      throw new Error('Product image URL is required for reference-based generation');
    }

    console.log('🖼️ Step 1: Creating optimized prompt from Creative Direction');
    
    // Step 1: Create detailed image prompt from the Creative Direction
    const promptCreationResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert image prompt creator for GPT Image 1 edit API. Based on the creative direction provided, create a detailed, specific image generation prompt that will produce a professional Amazon marketplace image.

Focus on:
- Visual composition and layout
- Product presentation style
- Background and environment (PURE WHITE BACKGROUND for hero images)
- Lighting and photography style
- Text overlays and messaging
- Professional marketing aesthetics

CRITICAL REQUIREMENTS:
- For HERO images: ALWAYS use pure white background (#FFFFFF)
- For listing images: Use appropriate backgrounds as specified
- For A+ content: Follow the creative direction for background
- Keep prompts concise but detailed for optimal GPT Image 1 results`
        },
        {
          role: "user",
          content: `Create a detailed image generation prompt based on this creative direction:

${request.prompt}

Element Type: ${request.elementType === 'hero' ? 'Hero/main listing image' : request.elementType === 'listing' ? 'Product listing image' : 'A+ content module'}
Product: ${request.productTitle}

${request.elementType === 'hero' ? 
  'CRITICAL REQUIREMENT: This is a HERO IMAGE and MUST have a PURE WHITE BACKGROUND (#FFFFFF). This is mandatory for Amazon main listing images.' : 
  'Follow the creative direction for background styling as specified.'}

Generate a comprehensive but concise prompt optimized for GPT Image 1 edit API.`
        }
      ],
      max_tokens: 500
    });

    imagePrompt = promptCreationResponse.choices[0].message.content || '';
    
    if (!imagePrompt) {
      throw new Error('Failed to generate image prompt from creative direction');
    }

    console.log('🖼️ Step 2: Downloading reference image and preparing for GPT Image 1 edit');
    console.log('Generated prompt:', imagePrompt.substring(0, 200) + '...');
    
    // Download the product image to temporary file
    tempImagePath = await downloadImageToFile(request.productImageUrl, 'product_ref');
    
    // Import fs for file operations
    const fs = await import('fs');
    
    console.log('🖼️ Step 3: Using GPT Image 1 edit API with prompt + reference image');
    
    // Verify file exists and get stats
    if (!fs.existsSync(tempImagePath)) {
      throw new Error('Downloaded image file not found');
    }
    
    const fileStats = fs.statSync(tempImagePath);
    console.log(`📁 Image file size: ${fileStats.size} bytes`);
    console.log(`📁 Image file path: ${tempImagePath}`);
    
    if (fileStats.size === 0) {
      throw new Error('Downloaded image file is empty');
    }
    
    // Read file and verify it's a valid image by checking magic bytes
    const fileBuffer = fs.readFileSync(tempImagePath);
    let isValidImage = false;
    let detectedFormat = 'unknown';
    
    // Check for PNG signature (89 50 4E 47)
    if (fileBuffer.length >= 4 && 
        fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && 
        fileBuffer[2] === 0x4E && fileBuffer[3] === 0x47) {
      isValidImage = true;
      detectedFormat = 'PNG';
    }
    // Check for JPEG signature (FF D8 FF)
    else if (fileBuffer.length >= 3 && 
             fileBuffer[0] === 0xFF && fileBuffer[1] === 0xD8 && fileBuffer[2] === 0xFF) {
      isValidImage = true;
      detectedFormat = 'JPEG';
    }
    // Check for WebP signature (52 49 46 46 ... 57 45 42 50)
    else if (fileBuffer.length >= 12 && 
             fileBuffer[0] === 0x52 && fileBuffer[1] === 0x49 && 
             fileBuffer[2] === 0x46 && fileBuffer[3] === 0x46 &&
             fileBuffer[8] === 0x57 && fileBuffer[9] === 0x45 && 
             fileBuffer[10] === 0x42 && fileBuffer[11] === 0x50) {
      isValidImage = true;
      detectedFormat = 'WebP';
    }
    
    if (!isValidImage) {
      throw new Error(`Invalid image format detected. File appears to be corrupted or not a valid image.`);
    }
    
    console.log(`✅ Valid ${detectedFormat} image detected`);
    
    // Determine proper file extension based on detected format
    let fileExtension = 'png'; // default
    if (detectedFormat === 'JPEG') {
      fileExtension = 'jpg';
    } else if (detectedFormat === 'PNG') {
      fileExtension = 'png';
    } else if (detectedFormat === 'WebP') {
      fileExtension = 'webp';
    }
    
    // Create a new file with proper extension to ensure correct MIME type detection
    const path = await import('path');
    const correctedFilePath = tempImagePath.replace(/\.[^.]+$/, `.${fileExtension}`);
    
    if (correctedFilePath !== tempImagePath) {
      fs.writeFileSync(correctedFilePath, fileBuffer);
      console.log(`📁 Created corrected file: ${correctedFilePath}`);
      
      // Clean up old file if different
      if (fs.existsSync(tempImagePath)) {
        fs.unlinkSync(tempImagePath);
      }
      tempImagePath = correctedFilePath;
    }
    
    console.log(`🔄 Using corrected file path with proper extension: ${tempImagePath}`);
    
    // Try a different approach: Use toFile from OpenAI SDK
    console.log(`🔄 Creating proper file upload with OpenAI toFile method`);
    
    // Use the OpenAI SDK's proper file upload method
    const { toFile } = await import('openai');
    
    // Create proper file object with correct MIME type
    const imageFile = await toFile(fileBuffer, `product_ref.${fileExtension}`, {
      type: detectedFormat === 'JPEG' ? 'image/jpeg' : 
            detectedFormat === 'PNG' ? 'image/png' : 
            detectedFormat === 'WebP' ? 'image/webp' : 'image/png'
    });
    
    console.log(`🔄 Created file object with type: ${imageFile.type}`);
    
    // Step 2: Use GPT Image 1 edit API with the generated prompt and product image reference
    const response = await openai.images.edit({
      model: "gpt-image-1",
      image: imageFile,
      prompt: `${imagePrompt}

${request.elementType === 'hero' ? 
  'CRITICAL: This MUST have a PURE WHITE BACKGROUND (#FFFFFF). Hero images for Amazon require white backgrounds.' : 
  'Follow the background requirements specified in the prompt.'}

Important: Use the reference product image to maintain visual consistency while implementing the creative direction.`,
      n: 1,
      size: "1024x1024"
    });

    console.log('🔍 GPT Image 1 edit API Response:', JSON.stringify(response, null, 2));
    console.log('📊 Response structure keys:', Object.keys(response));
    
    if (response.data) {
      console.log('📊 Response.data structure:', JSON.stringify(response.data, null, 2));
      console.log('📊 Response.data length:', response.data.length);
      if (response.data.length > 0) {
        console.log('📊 First data item keys:', Object.keys(response.data[0]));
        console.log('📊 First data item:', JSON.stringify(response.data[0], null, 2));
      }
    }

    if (!response.data || response.data.length === 0) {
      throw new Error('No image data returned from GPT Image 1 edit API');
    }

    const responseData = response.data[0];
    let imageUrl = responseData.url;
    const revisedPrompt = responseData.revised_prompt;

    console.log('🔍 Extracted imageUrl:', imageUrl);
    console.log('🔍 Extracted revisedPrompt:', revisedPrompt);

    // GPT Image 1 edit API returns base64 data instead of URL
    if (!imageUrl && responseData.b64_json) {
      console.log('🔄 Converting base64 image data to accessible URL...');
      
      // Convert base64 to buffer
      const imageBuffer = Buffer.from(responseData.b64_json, 'base64');
      
      // Create a unique filename for the generated image
      const timestamp = Date.now();
      const filename = `generated_${timestamp}_${Math.random().toString(36).substr(2, 9)}.png`;
      const generatedImagePath = `/tmp/${filename}`;
      
      // Save the image temporarily
      fs.writeFileSync(generatedImagePath, imageBuffer);
      console.log(`💾 Saved generated image to: ${generatedImagePath}`);
      
      // Create a public URL by copying to public assets
      const publicPath = `./attached_assets/${filename}`;
      fs.copyFileSync(generatedImagePath, publicPath);
      
      // Create accessible URL
      imageUrl = `/@fs${process.cwd()}/attached_assets/${filename}`;
      
      console.log(`✅ Created accessible URL: ${imageUrl}`);
      
      // Clean up temporary file
      fs.unlinkSync(generatedImagePath);
    }

    if (!imageUrl) {
      throw new Error('No image URL or base64 data returned from GPT Image 1 edit API');
    }

    console.log('✅ GPT Image 1 edit API with Creative Direction → Prompt → Image process completed successfully');
    return {
      imageUrl,
      revisedPrompt: revisedPrompt || imagePrompt,
    };
  } catch (error) {
    console.error('❌ GPT Image 1 edit generation with product reference failed:', error);
    throw new Error(`GPT Image 1 edit generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    // Clean up temporary file
    if (tempImagePath) {
      try {
        const fs = await import('fs');
        if (fs.existsSync(tempImagePath)) {
          fs.unlinkSync(tempImagePath);
          console.log('🗑️ Cleaned up temporary image file');
        }
      } catch (cleanupError) {
        console.warn('⚠️ Failed to cleanup temporary image file:', cleanupError);
      }
    }
  }
}

/**
 * Generate AI image using GPT Image 1 with enhanced prompt optimization
 */
export async function generateAIImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
  try {
    // Always use the product reference approach with GPT Image 1 edit API when product image is available
    if (request.productImageUrl) {
      console.log('🖼️ Using GPT Image 1 edit API with product reference image');
      return await generateImageWithProductReference(request);
    }
    
    // Fallback to standard GPT Image 1 generation without product reference
    const enhancedPrompt = enhancePromptForImageGeneration(request);
    
    console.log('🎨 Generating AI image with GPT Image 1 (no reference image)');
    console.log('🤖 Using model: gpt-image-1');
    console.log('📝 Enhanced prompt:', enhancedPrompt.substring(0, 200) + '...');
    
    const response = await openai.images.generate({
      model: "gpt-image-1",
      prompt: enhancedPrompt,
      n: 1,
      size: "1024x1024",
      quality: "high"
    });

    if (!response.data || response.data.length === 0) {
      throw new Error('No image data returned from GPT Image 1');
    }

    const imageUrl = response.data[0].url;
    const revisedPrompt = response.data[0].revised_prompt;

    if (!imageUrl) {
      throw new Error('No image URL returned from GPT Image 1');
    }

    console.log('✅ GPT Image 1 generation completed successfully');
    return {
      imageUrl,
      revisedPrompt,
    };
  } catch (error) {
    console.error('❌ GPT Image 1 generation failed:', error);
    throw new Error(`GPT Image 1 generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Enhance prompt for better image generation results
 */
function enhancePromptForImageGeneration(request: ImageGenerationRequest): string {
  const { prompt, elementType, productTitle } = request;
  
  let enhancedPrompt = prompt;
  
  // Add element-type specific enhancements with background requirements
  const elementEnhancements = {
    hero: 'hero image style, prominent product display, attention-grabbing composition, marketing focus, PURE WHITE BACKGROUND (#FFFFFF)',
    listing: 'Amazon listing style, clear product features, benefit-focused, conversion-optimized',
    aplus: 'A+ content style, detailed product showcase, premium presentation, brand-focused'
  };
  
  // Base enhancement with background specification for hero images
  const baseEnhancement = elementType === 'hero' 
    ? 'professional product photography, high-resolution, studio lighting, PURE WHITE BACKGROUND (#FFFFFF)' 
    : 'professional product photography, high-resolution, studio lighting, clean background';
  
  enhancedPrompt = `${enhancedPrompt}. ${baseEnhancement}, ${elementEnhancements[elementType]}. Product: ${productTitle}. High quality, professional, Amazon marketplace optimized.`;
  
  // Add additional white background enforcement for hero images
  if (elementType === 'hero') {
    enhancedPrompt += ' CRITICAL: Must have pure white background color #FFFFFF for Amazon marketplace compliance.';
  }
  
  // Ensure prompt is within image generation limits (4000 characters)
  if (enhancedPrompt.length > 4000) {
    enhancedPrompt = enhancedPrompt.substring(0, 3950) + '...';
  }
  
  return enhancedPrompt;
}

/**
 * Bulk generate AI images for multiple elements
 */
export async function bulkGenerateAIImages(
  requests: ImageGenerationRequest[]
): Promise<(ImageGenerationResult | { error: string })[]> {
  console.log(`🎨 Starting bulk AI image generation for ${requests.length} elements`);
  
  const results = await Promise.allSettled(
    requests.map(request => generateAIImage(request))
  );
  
  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    } else {
      console.error(`❌ Bulk image generation failed for element ${index}:`, result.reason);
      return { error: result.reason?.message || 'Unknown error' };
    }
  });
}
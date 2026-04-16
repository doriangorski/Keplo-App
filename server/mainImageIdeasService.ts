import OpenAI from "openai";
import { nanoid } from "nanoid";
import { db } from "./db";
import { mainImageJobs, mainImageIdeas, mainImageHqImages } from "@shared/schema";
import { eq } from "drizzle-orm";
import { WebSocketService } from "./websocket-service";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable must be set");
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const AMAZON_MAIN_IMAGE_SOPS = `
## Amazon Main Image Optimization SOPs (22 Rules)

1. **Pure White Background**: Background must be pure white (RGB 255,255,255) for Amazon compliance
2. **Product Fill 85-95%**: Product should occupy 85-95% of the image frame
3. **High Resolution & Sharp Focus**: Minimum 1000px on longest side, crystal clear focus
4. **Consistent Lighting**: Even, professional lighting without harsh shadows
5. **Optimal Angle**: Show product from the angle that best displays features/benefits
6. **No Distracting Elements**: Remove props, logos, text, badges unless allowed
7. **Clear Product Boundaries**: Product edges should be crisp and well-defined
8. **Color Accuracy**: Colors must accurately represent the actual product
9. **Scale Reference**: Include size indicators when product size is important
10. **Show Primary Features**: Key selling features should be visible
11. **Professional Photography**: Studio-quality appearance, not amateur
12. **No Lifestyle Context**: Main image = product only on white background
13. **Complete Product Visible**: Show entire product, no cropping
14. **Packaging Accuracy**: If showing packaging, must match what customer receives
15. **Multi-Pack Display**: Show quantity accurately for bundle/multi-pack items
16. **Accessories Included**: Show all items included in purchase
17. **Variant Accuracy**: Image must match the specific variant selected
18. **No Watermarks/Badges**: No promotional badges, watermarks, or overlays
19. **Shadow/Reflection**: Subtle shadow acceptable but no distracting reflections
20. **Center Composition**: Product should be centered in frame
21. **Consistent Aspect Ratio**: Maintain 1:1 or appropriate Amazon aspect ratio
22. **Click-Worthy Appeal**: Image should stand out on search results page
`;

export interface GenerateIdeasParams {
  userId: string;
  analysisId?: number;
  briefId?: number;
  currentImageUrl: string;
  productData: {
    title: string;
    category?: string;
    asin?: string;
    [key: string]: any;
  };
}

export interface MainImageIdea {
  id: string;
  rank: number;
  ideaName: string;
  sopRulesApplied: number[];
  conceptDescription: string;
  whyHighImpact: string;
  implementationType: 'reshoot' | 'composite' | 'full_cgi';
  difficulty: 'easy' | 'medium' | 'hard';
  imageGenerationPrompt: string;
  previewImageUrl?: string;
}

export interface GenerateIdeasResult {
  jobId: string;
  ideas: MainImageIdea[];
}

async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    return `data:${contentType};base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.error('❌ Failed to fetch image:', error);
    throw new Error(`Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function updateJobProgress(
  jobId: string, 
  progress: number, 
  stage: string, 
  userId: string,
  jobType: 'ideas' | 'hq' = 'ideas'
): Promise<void> {
  await db.update(mainImageJobs)
    .set({ 
      progress, 
      stage, 
      updatedAt: new Date() 
    })
    .where(eq(mainImageJobs.id, jobId));
  
  WebSocketService.broadcastMainImageProgress(userId, {
    jobId,
    percent: progress,
    stage,
    jobType
  });
}

export async function generateIdeas(params: GenerateIdeasParams): Promise<string> {
  const { userId, analysisId, briefId, currentImageUrl, productData } = params;
  
  const jobId = nanoid(12);
  
  try {
    await db.insert(mainImageJobs).values({
      id: jobId,
      userId,
      analysisId: analysisId || null,
      briefId: briefId || null,
      type: 'ideas',
      status: 'processing',
      progress: 0,
      stage: 'Starting analysis...',
      input: { currentImageUrl, productData },
    });
    
    processIdeasInBackground(jobId, userId, currentImageUrl, productData);
    
    return jobId;
  } catch (error) {
    console.error('❌ Failed to create job:', error);
    throw error;
  }
}

async function processIdeasInBackground(
  jobId: string,
  userId: string,
  currentImageUrl: string,
  productData: any
): Promise<void> {
  try {
    await updateJobProgress(jobId, 5, 'Fetching current image...', userId);
    
    const imageBase64 = await fetchImageAsBase64(currentImageUrl);
    
    await updateJobProgress(jobId, 15, 'Analyzing current image with AI...', userId);
    
    const analysisPrompt = `You are an expert Amazon product listing optimization specialist. Analyze this main product image and generate 5 high-impact improvement ideas.

## Product Information
Title: ${productData.title}
Category: ${productData.category || 'N/A'}
ASIN: ${productData.asin || 'N/A'}

${AMAZON_MAIN_IMAGE_SOPS}

## Your Task
Analyze the current main image against the 22 SOPs above, then generate exactly 5 improvement ideas ranked by potential conversion impact.

For each idea, provide:
1. **Idea Name**: A catchy, descriptive name (3-5 words)
2. **SOP Rules Applied**: Which SOP numbers (1-22) this addresses
3. **Concept Description**: Detailed description of the improved image
4. **Why High Impact**: Why this will increase click-through and conversion rates
5. **Implementation Type**: Either "reshoot" (new photo needed), "composite" (edit existing + add elements), or "full_cgi" (complete 3D render)
6. **Difficulty**: "easy", "medium", or "hard"
7. **Image Generation Prompt**: A detailed prompt for generating a preview image of this concept

Return your response as a JSON object with this structure:
{
  "currentImageAnalysis": {
    "strengths": ["..."],
    "weaknesses": ["..."],
    "sopViolations": [1, 5, 12]
  },
  "ideas": [
    {
      "rank": 1,
      "ideaName": "...",
      "sopRulesApplied": [1, 2, 5],
      "conceptDescription": "...",
      "whyHighImpact": "...",
      "implementationType": "composite",
      "difficulty": "easy",
      "imageGenerationPrompt": "..."
    }
  ]
}`;

    const analysisResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: analysisPrompt },
            {
              type: "image_url",
              image_url: {
                url: imageBase64,
                detail: "high"
              }
            }
          ]
        }
      ],
      max_tokens: 4000,
      response_format: { type: "json_object" }
    });

    const analysisResult = JSON.parse(analysisResponse.choices[0].message.content || '{}');
    
    await updateJobProgress(jobId, 30, 'Generating preview images...', userId);
    
    const ideas = analysisResult.ideas || [];
    const savedIdeas: MainImageIdea[] = [];
    
    for (let i = 0; i < ideas.length; i++) {
      const idea = ideas[i];
      const ideaId = nanoid(12);
      
      await updateJobProgress(
        jobId, 
        30 + ((i + 1) / ideas.length) * 60, 
        `Generating preview for idea ${i + 1}/${ideas.length}...`,
        userId
      );
      
      let previewImageUrl: string | undefined;
      try {
        previewImageUrl = await generatePreviewImage(idea.imageGenerationPrompt, productData.title);
      } catch (error) {
        console.error(`⚠️ Failed to generate preview for idea ${i + 1}:`, error);
      }
      
      const ideaData: MainImageIdea = {
        id: ideaId,
        rank: idea.rank || i + 1,
        ideaName: idea.ideaName,
        sopRulesApplied: idea.sopRulesApplied || [],
        conceptDescription: idea.conceptDescription,
        whyHighImpact: idea.whyHighImpact,
        implementationType: idea.implementationType || 'composite',
        difficulty: idea.difficulty || 'medium',
        imageGenerationPrompt: idea.imageGenerationPrompt,
        previewImageUrl
      };
      
      await db.insert(mainImageIdeas).values({
        id: ideaId,
        jobId,
        userId,
        analysisId: null,
        rank: ideaData.rank,
        ideaName: ideaData.ideaName,
        sopRulesApplied: ideaData.sopRulesApplied,
        conceptDescription: ideaData.conceptDescription,
        whyHighImpact: ideaData.whyHighImpact,
        implementationType: ideaData.implementationType,
        difficulty: ideaData.difficulty,
        imageGenerationPrompt: ideaData.imageGenerationPrompt,
        previewImageUrl
      });
      
      savedIdeas.push(ideaData);
      
      WebSocketService.broadcastIdeaReady(userId, {
        jobId,
        ideaIndex: i + 1,
        idea: {
          id: ideaData.id,
          rank: ideaData.rank,
          ideaName: ideaData.ideaName,
          sopRulesApplied: ideaData.sopRulesApplied || [],
          conceptDescription: ideaData.conceptDescription || '',
          whyHighImpact: ideaData.whyHighImpact || '',
          implementationType: ideaData.implementationType || 'composite',
          difficulty: ideaData.difficulty || 'medium',
          imageGenerationPrompt: ideaData.imageGenerationPrompt || '',
          previewImageUrl: ideaData.previewImageUrl || null
        }
      });
    }
    
    await db.update(mainImageJobs)
      .set({
        status: 'completed',
        progress: 100,
        stage: 'Complete',
        result: { ideas: savedIdeas, analysis: analysisResult.currentImageAnalysis },
        updatedAt: new Date()
      })
      .where(eq(mainImageJobs.id, jobId));
    
    WebSocketService.broadcastMainImageProgress(userId, {
      jobId,
      percent: 100,
      stage: 'Complete',
      jobType: 'ideas'
    });
    
    console.log(`✅ Main image ideas generation completed for job ${jobId}`);
    
  } catch (error) {
    console.error(`❌ Error generating ideas for job ${jobId}:`, error);
    
    await db.update(mainImageJobs)
      .set({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        updatedAt: new Date()
      })
      .where(eq(mainImageJobs.id, jobId));
    
    WebSocketService.broadcastMainImageProgress(userId, {
      jobId,
      percent: 0,
      stage: 'Failed',
      jobType: 'ideas'
    });
  }
}

export async function generatePreviewImage(
  prompt: string,
  productTitle: string
): Promise<string> {
  const enhancedPrompt = `Amazon product main image preview. ${prompt}. 
Product: ${productTitle}. 
Style: Professional product photography on pure white background, high resolution, commercial quality, e-commerce ready.`;

  try {
    const response = await openai.images.generate({
      model: "gpt-image-1",
      prompt: enhancedPrompt.slice(0, 4000),
      n: 1,
      size: "1024x1024",
      quality: "medium",
    });

    if (!response.data?.[0]?.b64_json && !response.data?.[0]?.url) {
      throw new Error('No image data in response');
    }

    if (response.data[0].b64_json) {
      return `data:image/png;base64,${response.data[0].b64_json}`;
    }
    
    return response.data[0].url!;
  } catch (error: any) {
    console.error('❌ Preview image generation failed:', error);
    
    if (error?.code === 'model_not_found' || error?.message?.includes('gpt-image-1')) {
      console.log('⚠️ Falling back to dall-e-3 for preview');
      const fallbackResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt.slice(0, 4000),
        n: 1,
        size: "1024x1024",
        quality: "standard",
      });
      
      if (fallbackResponse.data?.[0]?.url) {
        return fallbackResponse.data[0].url;
      }
    }
    
    throw error;
  }
}

export interface GenerateHQImagesParams {
  userId: string;
  ideaId: string;
  quantity: number;
}

export async function generateHQImages(params: GenerateHQImagesParams): Promise<string> {
  const { userId, ideaId, quantity } = params;
  
  const jobId = nanoid(12);
  
  try {
    const [idea] = await db.select()
      .from(mainImageIdeas)
      .where(eq(mainImageIdeas.id, ideaId))
      .limit(1);
    
    if (!idea) {
      throw new Error('Idea not found');
    }
    
    await db.insert(mainImageJobs).values({
      id: jobId,
      userId,
      type: 'hq_images',
      status: 'processing',
      progress: 0,
      stage: 'Starting HQ image generation...',
      input: { ideaId, quantity, prompt: idea.imageGenerationPrompt },
    });
    
    processHQImagesInBackground(jobId, userId, idea, quantity);
    
    return jobId;
  } catch (error) {
    console.error('❌ Failed to create HQ images job:', error);
    throw error;
  }
}

async function processHQImagesInBackground(
  jobId: string,
  userId: string,
  idea: typeof mainImageIdeas.$inferSelect,
  quantity: number
): Promise<void> {
  try {
    const generatedImages: { id: string; imageUrl: string }[] = [];
    
    for (let i = 0; i < quantity; i++) {
      await updateJobProgress(
        jobId,
        ((i) / quantity) * 90,
        `Generating HQ image ${i + 1}/${quantity}...`,
        userId,
        'hq'
      );
      
      const imageUrl = await generateHQImage(idea.imageGenerationPrompt || '', idea.ideaName);
      const imageId = nanoid(12);
      
      await db.insert(mainImageHqImages).values({
        id: imageId,
        ideaId: idea.id,
        jobId,
        userId,
        imageUrl,
        prompt: idea.imageGenerationPrompt,
        size: '1024x1024',
        quality: 'high'
      });
      
      generatedImages.push({ id: imageId, imageUrl });
      
      WebSocketService.broadcastHQImageReady(userId, {
        jobId,
        ideaId: idea.id,
        imageIndex: i + 1,
        image: {
          id: imageId,
          imageUrl,
          prompt: idea.imageGenerationPrompt || '',
          size: '1024x1024',
          quality: 'high'
        }
      });
    }
    
    await db.update(mainImageJobs)
      .set({
        status: 'completed',
        progress: 100,
        stage: 'Complete',
        result: { images: generatedImages },
        updatedAt: new Date()
      })
      .where(eq(mainImageJobs.id, jobId));
    
    WebSocketService.broadcastMainImageProgress(userId, {
      jobId,
      percent: 100,
      stage: 'Complete',
      jobType: 'hq'
    });
    
    console.log(`✅ HQ images generation completed for job ${jobId}`);
    
  } catch (error) {
    console.error(`❌ Error generating HQ images for job ${jobId}:`, error);
    
    await db.update(mainImageJobs)
      .set({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        updatedAt: new Date()
      })
      .where(eq(mainImageJobs.id, jobId));
    
    WebSocketService.broadcastMainImageProgress(userId, {
      jobId,
      percent: 0,
      stage: 'Failed',
      jobType: 'hq'
    });
  }
}

async function generateHQImage(prompt: string, ideaName: string): Promise<string> {
  const enhancedPrompt = `${ideaName}: ${prompt}. 
Style: Ultra high quality Amazon product main image. Pure white background (#FFFFFF). 
Professional studio photography. Commercial e-commerce quality. Sharp focus. Perfect lighting.`;

  try {
    const response = await openai.images.generate({
      model: "gpt-image-1",
      prompt: enhancedPrompt.slice(0, 4000),
      n: 1,
      size: "1024x1024",
      quality: "high",
    });

    if (!response.data?.[0]?.b64_json && !response.data?.[0]?.url) {
      throw new Error('No image data in response');
    }

    if (response.data[0].b64_json) {
      return `data:image/png;base64,${response.data[0].b64_json}`;
    }
    
    return response.data[0].url!;
  } catch (error: any) {
    console.error('❌ HQ image generation failed:', error);
    
    if (error?.code === 'model_not_found' || error?.message?.includes('gpt-image-1')) {
      console.log('⚠️ Falling back to dall-e-3 for HQ image');
      const fallbackResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt.slice(0, 4000),
        n: 1,
        size: "1024x1024",
        quality: "hd",
      });
      
      if (fallbackResponse.data?.[0]?.url) {
        return fallbackResponse.data[0].url;
      }
    }
    
    throw error;
  }
}

export async function getJobStatus(jobId: string): Promise<typeof mainImageJobs.$inferSelect | null> {
  const [job] = await db.select()
    .from(mainImageJobs)
    .where(eq(mainImageJobs.id, jobId))
    .limit(1);
  
  return job || null;
}

export async function getIdeasForJob(jobId: string): Promise<(typeof mainImageIdeas.$inferSelect)[]> {
  const ideas = await db.select()
    .from(mainImageIdeas)
    .where(eq(mainImageIdeas.jobId, jobId))
    .orderBy(mainImageIdeas.rank);
  
  return ideas;
}

export async function getHQImagesForIdea(ideaId: string): Promise<(typeof mainImageHqImages.$inferSelect)[]> {
  const images = await db.select()
    .from(mainImageHqImages)
    .where(eq(mainImageHqImages.ideaId, ideaId));
  
  return images;
}

export async function getIdeasForBrief(briefId: number): Promise<(typeof mainImageIdeas.$inferSelect)[]> {
  const jobs = await db.select()
    .from(mainImageJobs)
    .where(eq(mainImageJobs.briefId, briefId))
    .orderBy(mainImageJobs.createdAt);
  
  if (jobs.length === 0) {
    return [];
  }
  
  const latestJob = jobs[jobs.length - 1];
  
  const ideas = await db.select()
    .from(mainImageIdeas)
    .where(eq(mainImageIdeas.jobId, latestJob.id))
    .orderBy(mainImageIdeas.rank);
  
  return ideas;
}

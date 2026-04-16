import * as fs from "fs";
import { GoogleGenAI, Modality } from "@google/genai";
import { S3Service } from "../s3Service";
import { nanoid } from "nanoid";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Model names for different operations
const MODELS = {
  IMAGE_GENERATION: "gemini-3-pro-image-preview",
  FAST_ANALYSIS: "gemini-2.5-flash",
  COMPLEX_UNDERSTANDING: "gemini-2.5-pro"
};

export interface ImageEditRequest {
  imageUrl?: string;
  base64Image?: string;
  editPrompt: string;
  editType: 'enhance' | 'remove-bg' | 'variations' | 'inpaint' | 'text-overlay';
  maskImage?: string; // For inpainting
}

export interface TextOverlayRequest {
  imageUrl?: string;
  base64Image?: string;
  text: string;
  position?: 'top' | 'center' | 'bottom' | 'auto';
  style?: {
    fontSize?: number;
    fontColor?: string;
    fontFamily?: string;
    backgroundColor?: string;
  };
}

export interface ImageEditResponse {
  imageUrl: string;
  editedImageId: string;
  processingTime: number;
  creditsUsed: number;
}

export interface EditSession {
  sessionId: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  edits: Array<{
    editId: string;
    timestamp: Date;
    editType: string;
    imageUrl: string;
  }>;
}

// In-memory session storage (could be moved to Redis or database later)
const editSessions = new Map<string, EditSession>();

export interface QuickPreviewResponse {
  imageBase64: string;
  processingTime: number;
}

export class GeminiImageService {
  /**
   * Generate a quick low-quality preview image from a prompt
   * Used for fast visualization of creative directions
   */
  static async generateQuickPreview(prompt: string): Promise<QuickPreviewResponse> {
    const startTime = Date.now();
    
    try {
      console.log('⚡ Generating quick preview image with Gemini Flash');
      
      const response = await ai.models.generateContent({
        model: MODELS.IMAGE_GENERATION,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.TEXT, Modality.IMAGE],
        }
      });

      const candidates = response.candidates;
      if (!candidates || candidates.length === 0) {
        throw new Error('No preview image generated');
      }

      const content = candidates[0].content;
      if (content && content.parts) {
        for (const part of content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const processingTime = Date.now() - startTime;
            console.log(`✅ Quick preview generated in ${processingTime}ms`);
            return {
              imageBase64: part.inlineData.data,
              processingTime
            };
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('❌ Quick preview generation error:', error);
      throw new Error(`Failed to generate preview: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process image edits using Gemini
   */
  static async processImageEdit(request: ImageEditRequest, userId: string): Promise<ImageEditResponse> {
    const startTime = Date.now();
    
    try {
      // Get image data
      let imageBase64: string;
      if (request.base64Image) {
        imageBase64 = request.base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
      } else if (request.imageUrl) {
        const response = await fetch(request.imageUrl);
        const buffer = await response.arrayBuffer();
        imageBase64 = Buffer.from(buffer).toString('base64');
      } else {
        throw new Error('Either imageUrl or base64Image is required');
      }

      // Generate edited image based on edit type
      let editedImageBase64: string;
      
      switch (request.editType) {
        case 'enhance':
          editedImageBase64 = await this.enhanceImage(imageBase64, request.editPrompt);
          break;
        case 'remove-bg':
          editedImageBase64 = await this.removeBackground(imageBase64, request.editPrompt);
          break;
        case 'variations':
          editedImageBase64 = await this.generateVariations(imageBase64, request.editPrompt);
          break;
        case 'inpaint':
          editedImageBase64 = await this.inpaintImage(imageBase64, request.editPrompt, request.maskImage);
          break;
        case 'text-overlay':
          throw new Error('Use processTextOverlay for text overlay operations');
        default:
          throw new Error(`Unsupported edit type: ${request.editType}`);
      }

      // Upload to S3
      const imageId = `edited_${userId}_${nanoid()}`;
      const fileName = `${imageId}.png`;
      const imageUrl = await S3Service.uploadBase64Image(editedImageBase64, fileName, 'image/png');

      const processingTime = Date.now() - startTime;

      return {
        imageUrl,
        editedImageId: imageId,
        processingTime,
        creditsUsed: 1
      };
    } catch (error) {
      console.error('❌ Image edit error:', error);
      throw new Error(`Failed to process image edit: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process text overlay on image
   */
  static async processTextOverlay(request: TextOverlayRequest, userId: string): Promise<ImageEditResponse> {
    const startTime = Date.now();
    
    try {
      // Get image data
      let imageBase64: string;
      if (request.base64Image) {
        imageBase64 = request.base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
      } else if (request.imageUrl) {
        const response = await fetch(request.imageUrl);
        const buffer = await response.arrayBuffer();
        imageBase64 = Buffer.from(buffer).toString('base64');
      } else {
        throw new Error('Either imageUrl or base64Image is required');
      }

      // Use Gemini to suggest optimal text placement
      const placementSuggestions = await this.suggestTextPlacement(
        imageBase64, 
        request.text, 
        request.position || 'auto'
      );

      // Generate image with text overlay using Gemini
      const prompt = `Add the text "${request.text}" to this image. ${placementSuggestions}`;
      const editedImageBase64 = await this.generateImageWithText(imageBase64, prompt);

      // Upload to S3
      const imageId = `text_overlay_${userId}_${nanoid()}`;
      const fileName = `${imageId}.png`;
      const imageUrl = await S3Service.uploadBase64Image(editedImageBase64, fileName, 'image/png');

      const processingTime = Date.now() - startTime;

      return {
        imageUrl,
        editedImageId: imageId,
        processingTime,
        creditsUsed: 1
      };
    } catch (error) {
      console.error('❌ Text overlay error:', error);
      throw new Error(`Failed to add text overlay: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create a new editing session
   */
  static createEditSession(userId: string): EditSession {
    const sessionId = `session_${nanoid()}`;
    const session: EditSession = {
      sessionId,
      userId,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      edits: []
    };
    
    editSessions.set(sessionId, session);
    
    // Clean up expired sessions
    this.cleanupExpiredSessions();
    
    return session;
  }

  /**
   * Get an existing edit session
   */
  static getEditSession(sessionId: string): EditSession | undefined {
    const session = editSessions.get(sessionId);
    if (session && new Date() < session.expiresAt) {
      return session;
    }
    return undefined;
  }

  /**
   * Add edit to session
   */
  static addEditToSession(sessionId: string, editType: string, imageUrl: string): void {
    const session = this.getEditSession(sessionId);
    if (session) {
      session.edits.push({
        editId: nanoid(),
        timestamp: new Date(),
        editType,
        imageUrl
      });
      editSessions.set(sessionId, session);
    }
  }

  /**
   * Clean up expired sessions
   */
  private static cleanupExpiredSessions(): void {
    const now = new Date();
    for (const [sessionId, session] of editSessions.entries()) {
      if (now > session.expiresAt) {
        editSessions.delete(sessionId);
      }
    }
  }

  /**
   * Enhance image using Gemini
   */
  private static async enhanceImage(imageBase64: string, editPrompt: string): Promise<string> {
    try {
      console.log('🎨 Starting image enhancement with Gemini');
      
      // First, analyze the image to understand what needs enhancement
      const analysisPrompt = `Analyze this image and identify areas for enhancement. Consider:
        - Color balance and vibrancy
        - Brightness and contrast
        - Sharpness and clarity
        - Overall composition
        - Any specific issues that need correction
        
        User request: ${editPrompt}`;
      
      const analysisModel = ai.getGenerativeModel({ model: MODELS.FAST_ANALYSIS });
      const analysisResult = await analysisModel.generateContent([
        {
          inlineData: {
            data: imageBase64,
            mimeType: "image/jpeg",
          },
        },
        analysisPrompt
      ]);
      
      const analysisText = analysisResult.response.text() || '';
      console.log('📊 Image analysis complete:', analysisText.substring(0, 200));
      
      // Now generate an enhanced version based on the analysis
      const enhancementPrompt = `Based on this analysis: ${analysisText}
        
        Create an enhanced version of this image with:
        ${editPrompt}
        
        Apply professional photo editing to improve:
        - Color grading for better visual appeal
        - Optimal brightness and contrast
        - Enhanced sharpness without over-processing
        - Professional lighting effects
        - Overall visual impact
        
        Maintain the original composition and subject matter while dramatically improving quality.`;
      
      const genModel = ai.getGenerativeModel({ model: MODELS.IMAGE_GENERATION });
      const response = await genModel.generateContent({
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: "image/jpeg",
                },
              },
              { text: enhancementPrompt }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "image/jpeg"
        }
      });

      const result = response.response;
      if (!result.candidates || result.candidates.length === 0) {
        throw new Error('No enhanced image generated');
      }

      // Extract the image data from the response
      const candidate = result.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            console.log('✅ Enhanced image generated successfully');
            return part.inlineData.data;
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('Enhancement error:', error);
      throw error;
    }
  }

  /**
   * Remove background from image
   */
  private static async removeBackground(imageBase64: string, editPrompt: string): Promise<string> {
    try {
      console.log('🔍 Starting background removal with Gemini');
      
      const prompt = `Remove the background from this image. ${editPrompt}. 
        Keep only the main subject/product and make the background transparent or as specified.`;
      
      const genModel = ai.getGenerativeModel({ model: MODELS.IMAGE_GENERATION });
      const response = await genModel.generateContent({
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: "image/jpeg",
                },
              },
              { text: prompt }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "image/jpeg"
        }
      });

      const result = response.response;
      if (!result.candidates || result.candidates.length === 0) {
        throw new Error('No background removed image generated');
      }

      const candidate = result.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            console.log('✅ Background removed successfully');
            return part.inlineData.data;
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('Background removal error:', error);
      throw error;
    }
  }

  /**
   * Generate variations of an image
   */
  private static async generateVariations(imageBase64: string, editPrompt: string): Promise<string> {
    try {
      console.log('🔄 Generating image variations with Gemini');
      
      const prompt = `Create a variation of this image with the following changes: ${editPrompt}. 
        Maintain the core concept but apply the requested modifications.`;
      
      const genModel = ai.getGenerativeModel({ model: MODELS.IMAGE_GENERATION });
      const response = await genModel.generateContent({
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: "image/jpeg",
                },
              },
              { text: prompt }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "image/jpeg"
        }
      });

      const result = response.response;
      if (!result.candidates || result.candidates.length === 0) {
        throw new Error('No variation generated');
      }

      const candidate = result.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            console.log('✅ Image variation generated successfully');
            return part.inlineData.data;
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('Variation generation error:', error);
      throw error;
    }
  }

  /**
   * Inpaint image (fill in masked areas)
   */
  private static async inpaintImage(imageBase64: string, editPrompt: string, maskBase64?: string): Promise<string> {
    try {
      console.log('🖌️ Starting inpainting with Gemini');
      
      const prompt = maskBase64 
        ? `Edit this image by filling in the masked areas with: ${editPrompt}.`
        : `Edit this image by intelligently filling in or modifying areas as requested: ${editPrompt}.`;
      
      const parts: any[] = [
        {
          inlineData: {
            data: imageBase64,
            mimeType: "image/jpeg",
          },
        }
      ];

      if (maskBase64) {
        parts.push({
          inlineData: {
            data: maskBase64,
            mimeType: "image/jpeg",
          },
        });
      }

      parts.push({ text: prompt });

      const genModel = ai.getGenerativeModel({ model: MODELS.IMAGE_GENERATION });
      const response = await genModel.generateContent({
        contents: [
          {
            role: "user",
            parts: parts
          }
        ],
        generationConfig: {
          responseMimeType: "image/jpeg"
        }
      });

      const result = response.response;
      if (!result.candidates || result.candidates.length === 0) {
        throw new Error('No inpainted image generated');
      }

      const candidate = result.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            console.log('✅ Inpainting completed successfully');
            return part.inlineData.data;
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('Inpainting error:', error);
      throw error;
    }
  }

  /**
   * Generate image with text overlay
   */
  private static async generateImageWithText(imageBase64: string, prompt: string): Promise<string> {
    try {
      console.log('📝 Adding text overlay with Gemini');
      
      const genModel = ai.getGenerativeModel({ model: MODELS.IMAGE_GENERATION });
      const response = await genModel.generateContent({
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: "image/jpeg",
                },
              },
              { text: prompt }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "image/jpeg"
        }
      });

      const result = response.response;
      if (!result.candidates || result.candidates.length === 0) {
        throw new Error('No text overlay image generated');
      }

      const candidate = result.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            console.log('✅ Text overlay added successfully');
            return part.inlineData.data;
          }
        }
      }
      
      throw new Error('No image data in response');
    } catch (error) {
      console.error('Text overlay generation error:', error);
      throw error;
    }
  }

  /**
   * Suggest optimal text placement using Gemini vision
   */
  private static async suggestTextPlacement(imageBase64: string, text: string, preferredPosition: string): Promise<string> {
    try {
      const analysisPrompt = `Analyze this image and suggest the best placement for the text "${text}". 
        User preference is: ${preferredPosition}. 
        Consider visual balance, readability, and not obscuring important elements.
        Provide specific placement instructions.`;

      const analysisModel = ai.getGenerativeModel({ model: MODELS.FAST_ANALYSIS });
      const response = await analysisModel.generateContent([
        {
          inlineData: {
            data: imageBase64,
            mimeType: "image/jpeg",
          },
        },
        analysisPrompt
      ]);

      return response.response.text() || `Place text at ${preferredPosition} with good contrast`;
    } catch (error) {
      console.error('Text placement suggestion error:', error);
      return `Place text at ${preferredPosition} with good contrast`;
    }
  }

  /**
   * Edit image with a prompt - simplified interface for common edits
   */
  public static async editImageWithPrompt(imageBase64: string, editPrompt: string, userId: string): Promise<string> {
    try {
      console.log(`🎨 Editing image with prompt: ${editPrompt.substring(0, 100)}...`);
      
      // Analyze the prompt to determine the best edit type
      const analysisModel = ai.getGenerativeModel({ model: MODELS.FAST_ANALYSIS });
      const analysisResponse = await analysisModel.generateContent([
        {
          text: `Analyze this edit request and determine the best approach: "${editPrompt}"
          
          Choose ONE of:
          1. "enhance" - for improving quality, colors, lighting, etc.
          2. "remove-bg" - for removing or changing backgrounds
          3. "variations" - for creating variations or style changes
          4. "inpaint" - for adding/removing specific elements
          
          Respond with just the edit type name.`
        }
      ]);
      
      const editType = analysisResponse.response.text()?.trim().toLowerCase() || 'enhance';
      console.log(`📋 Determined edit type: ${editType}`);
      
      // Process based on detected edit type
      let processedImageBase64: string;
      
      switch (editType) {
        case 'remove-bg':
          processedImageBase64 = await this.removeBackground(imageBase64, editPrompt);
          break;
        case 'variations':
          processedImageBase64 = await this.generateVariations(imageBase64, editPrompt);
          break;
        case 'inpaint':
          processedImageBase64 = await this.inpaintImage(imageBase64, editPrompt);
          break;
        case 'enhance':
        default:
          processedImageBase64 = await this.enhanceImage(imageBase64, editPrompt);
          break;
      }
      
      return processedImageBase64;
    } catch (error) {
      console.error('❌ Edit with prompt error:', error);
      throw new Error(`Failed to edit image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
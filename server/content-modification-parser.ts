import { BriefElement, DesignBrief, ContentPlanAssistantRequest } from "@shared/schema";

// Types for content modification requests
export interface ContentModificationRequest {
  type: 'brief_element' | 'content_plan' | 'brief_detail';
  target: {
    briefId: number;
    elementId?: number;
    elementType?: string;
    section?: string;
  };
  modifications: {
    field: string;
    oldValue?: any;
    newValue: any;
  }[];
  confidence: number;
  reasoning?: string;
}

export interface ParsedUserIntent {
  action: 'update' | 'add' | 'remove' | 'replace';
  target: string; // What they want to modify (e.g., "image 2", "hero section", "content plan")
  details: string; // The modification details
  confidence: number;
}

export class ContentModificationParser {
  // Keywords that indicate modification intent
  private static modificationKeywords = {
    update: ['update', 'change', 'modify', 'edit', 'revise', 'adjust', 'make', 'set'],
    add: ['add', 'include', 'insert', 'append', 'put'],
    remove: ['remove', 'delete', 'take out', 'eliminate', 'drop'],
    replace: ['replace', 'swap', 'substitute', 'switch']
  };

  // Keywords that indicate specific targets
  private static targetKeywords = {
    images: ['image', 'photo', 'picture', 'visual', 'graphic'],
    hero: ['hero', 'main image', 'primary image', 'banner'],
    listing: ['listing', 'product image', 'gallery'],
    aplus: ['a+', 'a plus', 'enhanced content', 'aplus'],
    contentPlan: ['content plan', 'content strategy', 'plan', 'strategy'],
    description: ['description', 'text', 'copy', 'content'],
    prompt: ['prompt', 'ai prompt', 'image prompt', 'generation prompt']
  };

  /**
   * Parse user message to identify modification intent
   */
  static parseUserIntent(message: string): ParsedUserIntent | null {
    const lowerMessage = message.toLowerCase();
    
    // Determine action
    let action: ParsedUserIntent['action'] = 'update';
    let confidence = 0.5;
    
    for (const [actionType, keywords] of Object.entries(this.modificationKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        action = actionType as ParsedUserIntent['action'];
        confidence += 0.2;
        break;
      }
    }
    
    // Determine target
    let target = '';
    for (const [targetType, keywords] of Object.entries(this.targetKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        target = targetType;
        confidence += 0.2;
        
        // Try to extract specific element number
        const numberMatch = lowerMessage.match(/(?:image|photo|element|item)\s*(\d+)/i);
        if (numberMatch) {
          target += ` ${numberMatch[1]}`;
          confidence += 0.1;
        }
        break;
      }
    }
    
    if (!target) {
      return null;
    }
    
    // Extract modification details (everything after the action and target)
    const details = message;
    
    return {
      action,
      target,
      details,
      confidence: Math.min(confidence, 1)
    };
  }

  /**
   * Generate structured modification request from parsed intent
   */
  static generateModificationRequest(
    intent: ParsedUserIntent,
    briefContext: {
      brief: DesignBrief;
      elements: BriefElement[];
      contentPlan?: ContentPlanAssistantRequest;
    }
  ): ContentModificationRequest | null {
    const request: ContentModificationRequest = {
      type: 'brief_element',
      target: {
        briefId: briefContext.brief.id
      },
      modifications: [],
      confidence: intent.confidence
    };
    
    // Handle image modifications
    if (intent.target.includes('image') || intent.target.includes('hero') || intent.target.includes('listing')) {
      request.type = 'brief_element';
      
      // Extract element index if specified
      const indexMatch = intent.target.match(/\d+/);
      if (indexMatch) {
        const elementIndex = parseInt(indexMatch[0]) - 1; // Convert to 0-based index
        const targetElement = briefContext.elements[elementIndex];
        
        if (targetElement) {
          request.target.elementId = targetElement.id;
          request.target.elementType = targetElement.elementType;
        }
      } else {
        // Try to determine element type from keywords
        if (intent.target.includes('hero')) {
          const heroElement = briefContext.elements.find(e => e.elementType === 'hero');
          if (heroElement) {
            request.target.elementId = heroElement.id;
            request.target.elementType = 'hero';
          }
        }
      }
      
      // Determine which field to modify
      if (intent.details.includes('prompt') || intent.details.includes('generation')) {
        request.modifications.push({
          field: 'aiImagePrompt',
          newValue: intent.details
        });
      } else if (intent.details.includes('description') || intent.details.includes('text')) {
        request.modifications.push({
          field: 'description',
          newValue: intent.details
        });
      } else {
        // Default to updating the image prompt for general image modifications
        request.modifications.push({
          field: 'aiImagePrompt',
          newValue: intent.details
        });
      }
    }
    
    // Handle content plan modifications
    else if (intent.target.includes('content') || intent.target.includes('plan')) {
      request.type = 'content_plan';
      request.modifications.push({
        field: 'contentPlan',
        newValue: intent.details
      });
    }
    
    // Handle description modifications
    else if (intent.target.includes('description')) {
      request.type = 'brief_element';
      // Find the element that needs description update
      const elementMatch = intent.details.match(/(?:for|of)\s+(?:image|element)\s*(\d+)/i);
      if (elementMatch) {
        const elementIndex = parseInt(elementMatch[1]) - 1;
        const targetElement = briefContext.elements[elementIndex];
        if (targetElement) {
          request.target.elementId = targetElement.id;
          request.modifications.push({
            field: 'description',
            newValue: intent.details
          });
        }
      }
    }
    
    if (request.modifications.length === 0) {
      return null;
    }
    
    return request;
  }

  /**
   * Parse AI response for structured modification suggestions
   */
  static parseAIResponse(aiResponse: string): ContentModificationRequest[] {
    const modifications: ContentModificationRequest[] = [];
    
    // Look for structured modification patterns in AI response
    // Pattern 1: "MODIFY: [element] - [change]"
    const modifyPattern = /MODIFY:\s*\[([^\]]+)\]\s*-\s*([^[\n]+)/gi;
    let match;
    
    while ((match = modifyPattern.exec(aiResponse)) !== null) {
      const [, target, change] = match;
      const intent = this.parseUserIntent(`update ${target} to ${change}`);
      
      if (intent) {
        // We need brief context to generate the full request
        // This would be provided by the calling function
        modifications.push({
          type: 'brief_element',
          target: {
            briefId: 0, // Will be filled by caller
          },
          modifications: [{
            field: 'aiImagePrompt',
            newValue: change.trim()
          }],
          confidence: 0.8,
          reasoning: `AI suggested modification: ${target}`
        });
      }
    }
    
    // Pattern 2: JSON-structured modifications
    try {
      const jsonMatch = aiResponse.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        const jsonData = JSON.parse(jsonMatch[1]);
        if (jsonData.modifications && Array.isArray(jsonData.modifications)) {
          for (const mod of jsonData.modifications) {
            modifications.push({
              type: mod.type || 'brief_element',
              target: mod.target || { briefId: 0 },
              modifications: mod.changes || [],
              confidence: mod.confidence || 0.7,
              reasoning: mod.reasoning
            });
          }
        }
      }
    } catch (e) {
      // JSON parsing failed, continue with other patterns
    }
    
    // Pattern 3: Bullet points with modifications
    const bulletPattern = /[•\-\*]\s*(?:Update|Change|Modify)\s+([^:]+):\s*(.+)/gi;
    while ((match = bulletPattern.exec(aiResponse)) !== null) {
      const [, target, change] = match;
      modifications.push({
        type: 'brief_element',
        target: {
          briefId: 0,
        },
        modifications: [{
          field: 'description',
          newValue: change.trim()
        }],
        confidence: 0.6,
        reasoning: `Bullet point suggestion: ${target}`
      });
    }
    
    return modifications;
  }

  /**
   * Apply modification request to the actual data
   */
  static async applyModification(
    request: ContentModificationRequest,
    storage: any
  ): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      if (request.type === 'brief_element' && request.target.elementId) {
        // Apply element modification
        const updates: any = {};
        for (const mod of request.modifications) {
          updates[mod.field] = mod.newValue;
        }
        
        const result = await storage.updateBriefElementByBriefId(
          request.target.briefId,
          request.target.elementId,
          updates
        );
        
        return { success: true, result };
      } else if (request.type === 'content_plan') {
        // Apply content plan modification
        const updates: any = {};
        for (const mod of request.modifications) {
          if (mod.field === 'contentPlan') {
            updates.contentPlan = mod.newValue;
          } else {
            updates[mod.field] = mod.newValue;
          }
        }
        
        const result = await storage.updateContentPlan(
          request.target.briefId,
          updates
        );
        
        return { success: true, result };
      }
      
      return { success: false, error: 'Unsupported modification type' };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Generate a human-readable summary of the modification
   */
  static generateModificationSummary(request: ContentModificationRequest): string {
    const parts: string[] = [];
    
    if (request.type === 'brief_element') {
      if (request.target.elementId) {
        parts.push(`Updating element ${request.target.elementId}`);
      } else {
        parts.push('Updating brief element');
      }
      
      for (const mod of request.modifications) {
        if (mod.field === 'aiImagePrompt') {
          parts.push(`- Image prompt: "${mod.newValue}"`);
        } else if (mod.field === 'description') {
          parts.push(`- Description: "${mod.newValue}"`);
        } else {
          parts.push(`- ${mod.field}: "${mod.newValue}"`);
        }
      }
    } else if (request.type === 'content_plan') {
      parts.push('Updating content plan');
      for (const mod of request.modifications) {
        parts.push(`- ${mod.field}: "${mod.newValue}"`);
      }
    }
    
    if (request.reasoning) {
      parts.push(`Reason: ${request.reasoning}`);
    }
    
    return parts.join('\n');
  }
}

export default ContentModificationParser;
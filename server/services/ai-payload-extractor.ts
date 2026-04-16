import { z } from 'zod';

// Validation schemas
const targetSchema = z.string().regex(
  /^(all|all-(hero|listing|aplus)|(hero|listing|aplus)(-\d+)?)$/,
  'Invalid target format'
);

const extractedPayloadSchema = z.object({
  target: targetSchema,
  newDirection: z.string().min(1, 'New direction cannot be empty')
});

export type ExtractedPayload = z.infer<typeof extractedPayloadSchema>;

export interface ExtractionResult {
  success: boolean;
  payload?: ExtractedPayload;
  error?: string;
  attempts?: string[];
  warnings?: string[];
}

// Mapping from database types to target base names
const ELEMENT_TYPE_MAPPING: Record<string, string> = {
  'listing_image': 'listing',
  'aplus_module': 'aplus',
  'hero': 'hero'
};

// Container keys to unwrap when searching for nested data
const CONTAINER_KEYS = ['response', 'data', 'result', 'items', 'body', 'outputs', 'json', 'modifications'];

// Field names that might contain our target values
const TARGET_FIELD_NAMES = ['target', 'elementType', 'type', 'imageType'];
const DIRECTION_FIELD_NAMES = ['newDirection', 'direction', 'imageDirection', 'content', 'creative_direction', 'description'];

/**
 * Main extraction function - attempts multiple strategies to extract target and newDirection
 */
export function extractUpdatePayload(input: any, options?: { maxDepth?: number }): ExtractionResult {
  const maxDepth = options?.maxDepth || 10;
  const attempts: string[] = [];
  const warnings: string[] = [];
  
  try {
    // Strategy 1: Direct object extraction
    if (typeof input === 'object' && input !== null) {
      const directResult = extractFromObject(input, maxDepth, attempts);
      if (directResult) {
        attempts.push('Direct object extraction succeeded');
        return validateAndReturn(directResult, attempts, warnings);
      }
    }
    
    // Strategy 2: String parsing (might be JSON string)
    if (typeof input === 'string') {
      const stringResult = extractFromString(input, attempts);
      if (stringResult) {
        return validateAndReturn(stringResult, attempts, warnings);
      }
    }
    
    // Strategy 3: Look for embedded JSON in any string values
    const embeddedResult = extractEmbeddedJson(input, attempts, maxDepth);
    if (embeddedResult) {
      return validateAndReturn(embeddedResult, attempts, warnings);
    }
    
    // Strategy 4: Natural language fallback
    if (typeof input === 'string' || (typeof input === 'object' && input?.message)) {
      const nlResult = extractFromNaturalLanguage(input, attempts);
      if (nlResult) {
        warnings.push('Extracted from natural language - may be less accurate');
        return validateAndReturn(nlResult, attempts, warnings);
      }
    }
    
    return {
      success: false,
      error: 'Could not extract valid payload from input',
      attempts
    };
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown extraction error',
      attempts
    };
  }
}

/**
 * Extract from object, handling nested structures and arrays
 */
function extractFromObject(
  obj: any, 
  maxDepth: number, 
  attempts: string[],
  depth: number = 0,
  visited: Set<any> = new Set()
): ExtractedPayload | null {
  if (depth > maxDepth || visited.has(obj)) {
    return null;
  }
  visited.add(obj);
  
  // Check if this object directly has what we need
  const direct = extractDirectFields(obj);
  if (direct) {
    attempts.push(`Found fields at depth ${depth}`);
    return direct;
  }
  
  // Handle arrays - try each element
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const result = extractFromObject(item, maxDepth, attempts, depth + 1, visited);
      if (result) return result;
    }
  }
  
  // Unwrap common container keys
  for (const key of CONTAINER_KEYS) {
    if (obj[key]) {
      const result = extractFromObject(obj[key], maxDepth, attempts, depth + 1, visited);
      if (result) {
        attempts.push(`Unwrapped container key: ${key}`);
        return result;
      }
    }
  }
  
  // Check for updatedElements array (common in responses)
  if (obj.updatedElements && Array.isArray(obj.updatedElements)) {
    const derived = deriveFromUpdatedElements(obj.updatedElements, obj.target);
    if (derived) {
      attempts.push('Derived from updatedElements');
      return derived;
    }
  }
  
  // Check for generatingElements array (image generation responses)
  if (obj.generatingElements && Array.isArray(obj.generatingElements)) {
    const derived = deriveFromGeneratingElements(obj.generatingElements);
    if (derived) {
      attempts.push('Derived from generatingElements');
      return derived;
    }
  }
  
  // Deep search all properties
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'object' && value !== null && !visited.has(value)) {
      const result = extractFromObject(value, maxDepth, attempts, depth + 1, visited);
      if (result) return result;
    }
  }
  
  return null;
}

/**
 * Extract fields directly from an object
 */
function extractDirectFields(obj: any): ExtractedPayload | null {
  let target: string | null = null;
  let newDirection: string | null = null;
  
  // Look for target field
  for (const fieldName of TARGET_FIELD_NAMES) {
    if (obj[fieldName]) {
      target = normalizeTarget(String(obj[fieldName]));
      if (target) break;
    }
  }
  
  // Look for direction field  
  for (const fieldName of DIRECTION_FIELD_NAMES) {
    if (obj[fieldName]) {
      newDirection = String(obj[fieldName]).trim();
      if (newDirection) break;
    }
  }
  
  if (target && newDirection) {
    return { target, newDirection };
  }
  
  return null;
}

/**
 * Parse string as JSON and extract
 */
function extractFromString(str: string, attempts: string[]): ExtractedPayload | null {
  const trimmed = str.trim();
  
  // Try direct JSON parse
  try {
    const parsed = JSON.parse(trimmed);
    attempts.push('Parsed JSON string');
    return extractFromObject(parsed, 10, attempts);
  } catch {
    // Not valid JSON
  }
  
  // Try to find JSON blocks (```json ... ```)
  const jsonBlockMatch = /```json\s*([\s\S]*?)```/i.exec(trimmed);
  if (jsonBlockMatch) {
    try {
      const parsed = JSON.parse(jsonBlockMatch[1]);
      attempts.push('Extracted from JSON code block');
      return extractFromObject(parsed, 10, attempts);
    } catch {
      // Invalid JSON in block
    }
  }
  
  // Try to find largest valid JSON object or array
  const jsonMatch = findLargestJson(trimmed);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch);
      attempts.push('Extracted embedded JSON');
      return extractFromObject(parsed, 10, attempts);
    } catch {
      // Failed to parse
    }
  }
  
  // Regex fallback for key-value extraction
  const regexResult = extractWithRegex(trimmed, attempts);
  if (regexResult) {
    return regexResult;
  }
  
  return null;
}

/**
 * Find embedded JSON in any string values within an object
 */
function extractEmbeddedJson(
  obj: any,
  attempts: string[],
  maxDepth: number,
  depth: number = 0
): ExtractedPayload | null {
  if (depth > maxDepth || typeof obj !== 'object' || !obj) {
    return null;
  }
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string' && value.includes('{')) {
      const result = extractFromString(value, attempts);
      if (result) {
        attempts.push(`Found embedded JSON in field: ${key}`);
        return result;
      }
    } else if (typeof value === 'object') {
      const result = extractEmbeddedJson(value, attempts, maxDepth, depth + 1);
      if (result) return result;
    }
  }
  
  return null;
}

/**
 * Extract using regex patterns
 */
function extractWithRegex(str: string, attempts: string[]): ExtractedPayload | null {
  let target: string | null = null;
  let newDirection: string | null = null;
  
  // Extract target
  const targetMatch = /"target"\s*:\s*"([^"]+)"/i.exec(str);
  if (targetMatch) {
    target = normalizeTarget(targetMatch[1]);
  }
  
  // Extract newDirection (handle multiline)
  const directionMatch = /"newDirection"\s*:\s*"([\s\S]*?)"/i.exec(str);
  if (directionMatch) {
    newDirection = directionMatch[1]
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .trim();
  }
  
  if (target && newDirection) {
    attempts.push('Extracted with regex');
    return { target, newDirection };
  }
  
  return null;
}

/**
 * Derive from updatedElements array
 */
function deriveFromUpdatedElements(
  elements: any[],
  explicitTarget?: string
): ExtractedPayload | null {
  if (elements.length === 0) return null;
  
  const firstElement = elements[0];
  const newDirection = firstElement.newDirection || firstElement.direction;
  
  if (!newDirection) return null;
  
  // Use explicit target if provided
  if (explicitTarget) {
    const normalized = normalizeTarget(explicitTarget);
    if (normalized) {
      return { target: normalized, newDirection };
    }
  }
  
  // Derive from element type
  const elementType = firstElement.type || firstElement.elementType;
  if (elementType) {
    const baseType = ELEMENT_TYPE_MAPPING[elementType] || elementType;
    const position = firstElement.position || firstElement.index;
    
    if (position) {
      return { target: `${baseType}-${position}`, newDirection };
    } else if (elements.length === 1) {
      // Single element, assume position 1
      return { target: `${baseType}-1`, newDirection };
    } else {
      // Multiple elements, target all of this type
      return { target: `all-${baseType}`, newDirection };
    }
  }
  
  return null;
}

/**
 * Derive from generatingElements array (for image generation)
 */
function deriveFromGeneratingElements(
  elements: any[]
): ExtractedPayload | null {
  if (elements.length === 0) return null;
  
  // For image generation, we just need to identify what's being generated
  // Use a placeholder direction since generation doesn't update directions
  const firstElement = elements[0];
  const elementType = firstElement.type || firstElement.elementType;
  
  if (!elementType) return null;
  
  const baseType = ELEMENT_TYPE_MAPPING[elementType] || elementType;
  
  // If single element, generate that specific one
  if (elements.length === 1) {
    const position = firstElement.position || firstElement.index || 1;
    return { 
      target: `${baseType}-${position}`, 
      newDirection: 'GENERATE_IMAGE' // Placeholder for image generation
    };
  } else {
    // Multiple elements of same type
    const allSameType = elements.every(e => 
      (e.type || e.elementType) === elementType
    );
    
    if (allSameType) {
      return { 
        target: `all-${baseType}`, 
        newDirection: 'GENERATE_IMAGE' // Placeholder for image generation
      };
    } else {
      // Mixed types, generate all
      return { 
        target: 'all', 
        newDirection: 'GENERATE_IMAGE' // Placeholder for image generation
      };
    }
  }
}

/**
 * Extract from natural language
 */
function extractFromNaturalLanguage(input: any, attempts: string[]): ExtractedPayload | null {
  const text = typeof input === 'string' ? input : (input?.message || input?.text || '');
  
  if (!text) return null;
  
  // Look for patterns like "image 4", "listing 3", etc.
  const patterns = [
    /(?:image|listing)\s+(\d+)/i,
    /hero\s*(?:image)?/i,
    /a\+?\s*(?:content|module)?\s*(\d+)?/i,
    /(?:position|number)\s+(\d+)/i
  ];
  
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) {
      let target: string;
      
      if (text.toLowerCase().includes('hero')) {
        target = 'hero-1';
      } else if (text.toLowerCase().includes('a+') || text.toLowerCase().includes('aplus')) {
        const num = match[1] || '1';
        target = `aplus-${num}`;
      } else {
        const num = match[1] || '1';
        target = `listing-${num}`;
      }
      
      // Try to extract any quoted text as newDirection
      const quotedMatch = /"([^"]+)"/g.exec(text);
      const newDirection = quotedMatch ? quotedMatch[1] : text.substring(0, 500);
      
      attempts.push('Extracted from natural language');
      return { target, newDirection };
    }
  }
  
  return null;
}

/**
 * Find largest valid JSON object or array in string
 */
function findLargestJson(str: string): string | null {
  const candidates: string[] = [];
  
  // Find all potential JSON objects
  const objectMatches = str.matchAll(/\{[^{}]*\}/g);
  for (const match of objectMatches) {
    try {
      JSON.parse(match[0]);
      candidates.push(match[0]);
    } catch {
      // Invalid JSON
    }
  }
  
  // Find nested objects (one level)
  const nestedMatches = str.matchAll(/\{[^{}]*\{[^{}]*\}[^{}]*\}/g);
  for (const match of nestedMatches) {
    try {
      JSON.parse(match[0]);
      candidates.push(match[0]);
    } catch {
      // Invalid JSON
    }
  }
  
  // Find arrays
  const arrayMatches = str.matchAll(/\[[^\[\]]*\]/g);
  for (const match of arrayMatches) {
    try {
      JSON.parse(match[0]);
      candidates.push(match[0]);
    } catch {
      // Invalid JSON
    }
  }
  
  // Return largest valid JSON
  return candidates.sort((a, b) => b.length - a.length)[0] || null;
}

/**
 * Normalize target string to expected format
 */
export function normalizeTarget(target: string): string | null {
  if (!target) return null;
  
  // Clean up the target
  let normalized = target.toLowerCase().trim();
  normalized = normalized.replace(/_/g, '-');
  normalized = normalized.replace(/\s+/g, '-');
  
  // Map database types to base names
  if (normalized.includes('listing-image') || normalized === 'listing_image') {
    normalized = normalized.replace('listing-image', 'listing').replace('listing_image', 'listing');
  }
  if (normalized.includes('aplus-module') || normalized === 'aplus_module') {
    normalized = normalized.replace('aplus-module', 'aplus').replace('aplus_module', 'aplus');
  }
  
  // Handle variations
  if (normalized === 'all') return 'all';
  if (normalized.startsWith('all-')) {
    const base = normalized.substring(4);
    if (['hero', 'listing', 'aplus'].includes(base)) {
      return `all-${base}`;
    }
  }
  
  // Handle position-based targets
  const positionMatch = /^(hero|listing|aplus)(?:-(\d+))?$/.exec(normalized);
  if (positionMatch) {
    const base = positionMatch[1];
    const position = positionMatch[2] || '1';
    return `${base}-${position}`;
  }
  
  return null;
}

/**
 * Validate and return result
 */
function validateAndReturn(
  payload: ExtractedPayload,
  attempts: string[],
  warnings: string[]
): ExtractionResult {
  try {
    const validated = extractedPayloadSchema.parse(payload);
    return {
      success: true,
      payload: validated,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: `Validation failed: ${error.errors.map(e => e.message).join(', ')}`,
        attempts
      };
    }
    return {
      success: false,
      error: 'Validation failed',
      attempts
    };
  }
}
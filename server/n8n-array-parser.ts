/**
 * Parser for N8N's special array notation
 * N8N sometimes returns arrays as strings in the format: "[Array: [...]]"
 * This parser extracts the actual array data from that notation.
 */

export class N8NArrayParser {
  /**
   * Parse N8N array notation into a proper JavaScript array
   * @param data - The data that might contain N8N array notation
   * @returns The parsed array or the original data if not in N8N format
   */
  static parseN8NArray(data: any): any {
    // If it's already a proper array, return it
    if (Array.isArray(data)) {
      return data;
    }

    // If it's not a string, return as-is
    if (typeof data !== 'string') {
      return data;
    }

    // Check if it matches the N8N array pattern: [Array: [...]]
    const n8nArrayPattern = /^\[Array:\s*(\[.*\])\]$/s;
    const match = data.match(n8nArrayPattern);
    
    if (match && match[1]) {
      try {
        // Parse the JSON array inside the notation
        const parsed = JSON.parse(match[1]);
        if (Array.isArray(parsed)) {
          console.log(`✅ Parsed N8N array notation: found ${parsed.length} items`);
          return parsed;
        }
      } catch (error) {
        console.error('Failed to parse N8N array notation:', error);
        // Try a more lenient parsing approach
        return this.parseN8NArrayLenient(data);
      }
    }

    // If no pattern match, return original data
    return data;
  }

  /**
   * More lenient parsing for N8N arrays when strict JSON parsing fails
   * This handles cases where the array might have non-standard formatting
   */
  private static parseN8NArrayLenient(data: string): any {
    try {
      // Remove the [Array: prefix and trailing ]
      let arrayContent = data.replace(/^\[Array:\s*/, '').replace(/\]$/, '');
      
      // Try to parse as JSON
      const parsed = JSON.parse(arrayContent);
      if (Array.isArray(parsed)) {
        console.log(`✅ Lenient parsing succeeded: found ${parsed.length} items`);
        return parsed;
      }
    } catch (error) {
      console.error('Lenient parsing also failed:', error);
    }
    
    // Return original if all parsing attempts fail
    return data;
  }

  /**
   * Recursively parse N8N arrays in an object
   * @param obj - Object that might contain N8N array notations in its properties
   * @returns Object with parsed arrays
   */
  static parseN8NObject(obj: any): any {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    // If it's an array, parse each element
    if (Array.isArray(obj)) {
      return obj.map(item => this.parseN8NObject(item));
    }

    // For objects, check each property
    const parsed: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        // Special handling for competitors field
        if (key === 'competitors') {
          parsed[key] = this.parseN8NArray(obj[key]);
        } else if (typeof obj[key] === 'object') {
          parsed[key] = this.parseN8NObject(obj[key]);
        } else {
          parsed[key] = this.parseN8NArray(obj[key]);
        }
      }
    }
    
    return parsed;
  }
}
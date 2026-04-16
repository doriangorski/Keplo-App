/**
 * Utility functions for sanitizing data before sending to N8N webhooks
 * Prevents 400 Bad Request errors caused by unescaped characters in JSON
 */

/**
 * Sanitizes text for N8N webhook consumption by removing/escaping problematic characters
 * @param text - The text to sanitize (can be undefined/null)
 * @param maxLength - Maximum character length (default 2000)
 * @returns Sanitized text safe for JSON transmission
 */
export function sanitizeForN8N(text: string | undefined | null, maxLength: number = 2000): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  try {
    // Step 1: Replace control characters (except for normal space)
    let sanitized = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ');

    // Step 2: Replace problematic quote characters with standard quotes
    // Replace smart quotes and other special quote variants
    sanitized = sanitized
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'") // Smart single quotes
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"') // Smart double quotes
      .replace(/[«»]/g, '"') // Guillemets
      .replace(/„/g, '"') // Low quotation mark

    // Step 3: Escape backslashes first (to prevent double escaping)
    sanitized = sanitized.replace(/\\/g, '\\\\');

    // Step 4: Escape double quotes for JSON
    sanitized = sanitized.replace(/"/g, '\\"');

    // Step 5: Handle newlines - replace with space for readability
    sanitized = sanitized
      .replace(/\r\n/g, ' ')
      .replace(/[\r\n]/g, ' ');

    // Step 6: Replace tabs with space
    sanitized = sanitized.replace(/\t/g, ' ');

    // Step 7: Collapse multiple spaces into single space
    sanitized = sanitized.replace(/\s+/g, ' ');

    // Step 8: Trim leading/trailing whitespace
    sanitized = sanitized.trim();

    // Step 9: Truncate to maximum length
    if (sanitized.length > maxLength) {
      // Cut at last word boundary to avoid breaking words
      sanitized = sanitized.substring(0, maxLength);
      const lastSpace = sanitized.lastIndexOf(' ');
      if (lastSpace > maxLength * 0.8) { // Only cut at word if we're keeping 80%+
        sanitized = sanitized.substring(0, lastSpace);
      }
      sanitized += '...';
    }

    // Step 10: Handle Unicode normalization (decomposed to composed form)
    if (typeof sanitized.normalize === 'function') {
      sanitized = sanitized.normalize('NFC');
    }

    return sanitized;
  } catch (error) {
    console.error('Error sanitizing text for N8N:', error);
    // Return empty string on error to prevent webhook failures
    return '';
  }
}

/**
 * Sanitizes an entire webhook data object for N8N
 * Recursively sanitizes all string values in the object
 * @param data - The webhook data object
 * @param fieldsToSanitize - Optional array of specific field names to sanitize
 * @returns Sanitized data object
 */
export function sanitizeWebhookData(
  data: any,
  fieldsToSanitize?: string[]
): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  try {
    // Clone the object to avoid mutating the original
    const sanitizedData = JSON.parse(JSON.stringify(data));

    // Helper function to recursively sanitize
    const sanitizeObject = (obj: any, path: string = '') => {
      for (const key in obj) {
        if (!obj.hasOwnProperty(key)) continue;

        const value = obj[key];
        const currentPath = path ? `${path}.${key}` : key;

        // If fieldsToSanitize is specified, only sanitize those fields
        if (fieldsToSanitize && fieldsToSanitize.length > 0) {
          const shouldSanitize = fieldsToSanitize.some(field => 
            currentPath.endsWith(field) || key === field
          );
          
          if (shouldSanitize && typeof value === 'string') {
            obj[key] = sanitizeForN8N(value);
            console.log(`🧹 Sanitized field '${currentPath}': ${value.substring(0, 50)}... → ${obj[key].substring(0, 50)}...`);
          }
        } else {
          // Sanitize all string fields
          if (typeof value === 'string') {
            obj[key] = sanitizeForN8N(value);
          } else if (value && typeof value === 'object' && !Array.isArray(value)) {
            sanitizeObject(value, currentPath);
          } else if (Array.isArray(value)) {
            value.forEach((item, index) => {
              if (typeof item === 'string') {
                value[index] = sanitizeForN8N(item);
              } else if (item && typeof item === 'object') {
                sanitizeObject(item, `${currentPath}[${index}]`);
              }
            });
          }
        }
      }
    };

    sanitizeObject(sanitizedData);
    return sanitizedData;
  } catch (error) {
    console.error('Error sanitizing webhook data:', error);
    // Return original data on error to prevent complete failure
    return data;
  }
}

/**
 * Logs webhook data for debugging purposes
 * @param elementType - Type of element (hero, listing, aplus)
 * @param data - The webhook data being sent
 */
export function logWebhookData(elementType: string, data: any): void {
  try {
    console.group(`📤 N8N Webhook Data - ${elementType.toUpperCase()}`);
    console.log('Element ID:', data.elementId);
    console.log('Brief ID:', data.briefId);
    console.log('AI Direction (first 200 chars):', data.aiImageDirection?.substring(0, 200));
    console.log('Full webhook data:', JSON.stringify(data, null, 2));
    console.groupEnd();
  } catch (error) {
    console.error(`Failed to log webhook data for ${elementType}:`, error);
  }
}

/**
 * Validates webhook data before sending
 * @param data - The webhook data to validate
 * @returns Boolean indicating if data is valid
 */
export function validateWebhookData(data: any): boolean {
  if (!data || typeof data !== 'object') {
    console.error('❌ Invalid webhook data: not an object');
    return false;
  }

  // Check required fields
  const requiredFields = ['elementId', 'briefId'];
  for (const field of requiredFields) {
    if (!data[field]) {
      console.error(`❌ Missing required webhook field: ${field}`);
      return false;
    }
  }

  // Try to stringify to ensure it's valid JSON
  try {
    JSON.stringify(data);
    return true;
  } catch (error) {
    console.error('❌ Webhook data is not valid JSON:', error);
    return false;
  }
}
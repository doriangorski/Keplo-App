/**
 * N8N JavaScript Code Node - Simple Merge Transform
 * 
 * Handles the exact merge node structure and creates simple webhook format
 */

const items = $input.all();

// Find the body data first
let briefId = null;
let userId = null; 
let webhookId = null;

for (const item of items) {
  if (item.body) {
    briefId = item.body.briefId;
    userId = item.body.userId;
    webhookId = item.body.webhookId;
    break;
  }
}

// Extract all revised elements from text blocks
const imageUpdates = [];

for (const item of items) {
  if (item.text && item.text.includes('revisedElements')) {
    // Find JSON in text
    const match = item.text.match(/```json\s*\n([\s\S]*?)\n```/);
    if (match) {
      try {
        const parsed = JSON.parse(match[1]);
        if (parsed.revisedElements) {
          for (const element of parsed.revisedElements) {
            imageUpdates.push({
              imageId: element.imageId,
              revisedCreativeDirection: element.revisedCreativeDirection
            });
          }
        }
      } catch (e) {
        console.log('Parse error:', e.message);
      }
    }
  }
}

// Return the simple format
return {
  json: {
    briefId: briefId || "unknown",
    imageUpdates: imageUpdates
  }
};
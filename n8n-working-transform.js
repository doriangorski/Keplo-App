/**
 * N8N JavaScript Code Node - Working Transform for Your Workflow
 * 
 * This handles your specific N8N workflow structure with pinned data
 */

const items = $input.all();
console.log('Processing items count:', items.length);

// Initialize result
let result = {
  briefId: "unknown",
  userId: null,
  webhookId: null,
  imageUpdates: []
};

// First, try to get briefId from the webhook/body data
for (const item of items) {
  console.log('Item keys:', Object.keys(item));
  
  // Check for direct body access
  if (item.body) {
    result.briefId = item.body.briefId;
    result.userId = item.body.userId;
    result.webhookId = item.body.webhookId;
    console.log('Found body data:', result.briefId);
    break;
  }
  
  // Check for nested json.body structure
  if (item.json && item.json.body) {
    result.briefId = item.json.body.briefId;
    result.userId = item.json.body.userId;
    result.webhookId = item.json.body.webhookId;
    console.log('Found json.body data:', result.briefId);
    break;
  }
}

// Process text responses that contain revised elements
for (const item of items) {
  if (item.text && typeof item.text === 'string') {
    console.log('Processing text item...');
    
    // Look for JSON blocks in text
    const jsonMatches = item.text.match(/```json\s*\n([\s\S]*?)\n```/g);
    
    if (jsonMatches) {
      console.log('Found JSON blocks:', jsonMatches.length);
      
      for (const jsonBlock of jsonMatches) {
        const cleanJson = jsonBlock.replace(/```json\s*\n/, '').replace(/\n```/, '');
        
        try {
          const parsed = JSON.parse(cleanJson);
          console.log('Parsed JSON successfully');
          
          // Extract briefId if not found yet
          if (result.briefId === "unknown" && parsed.briefId) {
            result.briefId = parsed.briefId;
          }
          
          // Extract webhookId if not found yet
          if (!result.webhookId && parsed.webhookId) {
            result.webhookId = parsed.webhookId;
          }
          
          // Process revised elements
          if (parsed.revisedElements && Array.isArray(parsed.revisedElements)) {
            console.log('Found revised elements:', parsed.revisedElements.length);
            
            for (const element of parsed.revisedElements) {
              if (element.imageId && element.revisedCreativeDirection) {
                result.imageUpdates.push({
                  imageId: element.imageId,
                  revisedCreativeDirection: element.revisedCreativeDirection
                });
              }
            }
          }
        } catch (parseError) {
          console.log('JSON parse error:', parseError.message);
        }
      }
    }
  }
  
  // Also check for direct output format (in case AI returns direct JSON)
  if (item.output && typeof item.output === 'string') {
    try {
      const parsed = JSON.parse(item.output);
      if (parsed.revisedElements) {
        for (const element of parsed.revisedElements) {
          if (element.imageId && element.revisedCreativeDirection) {
            result.imageUpdates.push({
              imageId: element.imageId,
              revisedCreativeDirection: element.revisedCreativeDirection
            });
          }
        }
      }
    } catch (e) {
      // Not JSON, skip
    }
  }
}

console.log('Final result:', {
  briefId: result.briefId,
  imageUpdatesCount: result.imageUpdates.length
});

return {
  json: result
};
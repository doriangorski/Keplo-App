/**
 * N8N JavaScript Code Node - Final Transform
 * 
 * Comprehensive processing for all AI response formats
 */

const items = $input.all();
console.log('=== PROCESSING START ===');
console.log('Total items received:', items.length);

// Initialize result
let result = {
  briefId: "unknown",
  userId: null,
  webhookId: null,
  imageUpdates: []
};

// Step 1: Extract briefId and metadata from webhook data
for (const item of items) {
  if (item.body) {
    result.briefId = item.body.briefId;
    result.userId = item.body.userId;
    result.webhookId = item.body.webhookId;
    console.log('✅ Found webhook data - briefId:', result.briefId);
    break;
  }
  
  if (item.json && item.json.body) {
    result.briefId = item.json.body.briefId;
    result.userId = item.json.body.userId;
    result.webhookId = item.json.body.webhookId;
    console.log('✅ Found json.body data - briefId:', result.briefId);
    break;
  }
}

// Step 2: Process all items for AI responses
for (let i = 0; i < items.length; i++) {
  const item = items[i];
  console.log(`--- Processing item ${i + 1} ---`);
  console.log('Item keys:', Object.keys(item));
  
  // Check different possible AI response formats
  let textToProcess = null;
  
  if (item.text) {
    textToProcess = item.text;
    console.log('Found text field');
  } else if (item.output) {
    textToProcess = item.output;
    console.log('Found output field');
  } else if (item.response) {
    textToProcess = item.response;
    console.log('Found response field');
  } else if (item.json && item.json.text) {
    textToProcess = item.json.text;
    console.log('Found json.text field');
  }
  
  if (textToProcess && typeof textToProcess === 'string') {
    console.log('Processing text content, length:', textToProcess.length);
    console.log('First 100 chars:', textToProcess.substring(0, 100));
    
    // Method 1: Look for ```json blocks
    const jsonBlocks = textToProcess.match(/```json\s*\n([\s\S]*?)\n```/g);
    if (jsonBlocks) {
      console.log('Found JSON blocks:', jsonBlocks.length);
      
      for (const block of jsonBlocks) {
        const cleanJson = block.replace(/```json\s*\n/, '').replace(/\n```/, '');
        try {
          const parsed = JSON.parse(cleanJson);
          console.log('Successfully parsed JSON block');
          
          if (parsed.revisedElements && Array.isArray(parsed.revisedElements)) {
            console.log('Found revisedElements:', parsed.revisedElements.length);
            
            for (const element of parsed.revisedElements) {
              if (element.imageId && element.revisedCreativeDirection) {
                result.imageUpdates.push({
                  imageId: element.imageId,
                  revisedCreativeDirection: element.revisedCreativeDirection
                });
                console.log('Added image update for:', element.imageId);
              }
            }
          }
        } catch (parseError) {
          console.log('JSON parse error:', parseError.message);
        }
      }
    }
    
    // Method 2: Look for direct JSON without markdown
    try {
      const directJson = JSON.parse(textToProcess);
      if (directJson.revisedElements) {
        console.log('Found direct JSON with revisedElements');
        for (const element of directJson.revisedElements) {
          if (element.imageId && element.revisedCreativeDirection) {
            result.imageUpdates.push({
              imageId: element.imageId,
              revisedCreativeDirection: element.revisedCreativeDirection
            });
            console.log('Added image update from direct JSON:', element.imageId);
          }
        }
      }
    } catch (e) {
      // Not direct JSON, that's OK
    }
    
    // Method 3: Look for individual imageId/revisedCreativeDirection patterns
    const imageIdMatches = textToProcess.match(/"imageId":\s*"([^"]+)"/g);
    const directionMatches = textToProcess.match(/"revisedCreativeDirection":\s*"([^"]+)"/g);
    
    if (imageIdMatches && directionMatches && imageIdMatches.length === directionMatches.length) {
      console.log('Found individual field matches:', imageIdMatches.length);
      
      for (let j = 0; j < imageIdMatches.length; j++) {
        const imageId = imageIdMatches[j].match(/"imageId":\s*"([^"]+)"/)[1];
        const direction = directionMatches[j].match(/"revisedCreativeDirection":\s*"([^"]+)"/)[1];
        
        result.imageUpdates.push({
          imageId: imageId,
          revisedCreativeDirection: direction
        });
        console.log('Added image update from pattern match:', imageId);
      }
    }
  }
}

console.log('=== PROCESSING COMPLETE ===');
console.log('Final briefId:', result.briefId);
console.log('Total imageUpdates:', result.imageUpdates.length);

// Remove duplicates if any
const uniqueUpdates = [];
const seenIds = new Set();

for (const update of result.imageUpdates) {
  if (!seenIds.has(update.imageId)) {
    uniqueUpdates.push(update);
    seenIds.add(update.imageId);
  }
}

result.imageUpdates = uniqueUpdates;
console.log('After deduplication:', result.imageUpdates.length);

return {
  json: result
};
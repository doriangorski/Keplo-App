/**
 * N8N JavaScript Code Node - Simple Data Transform
 * 
 * This is a simplified version that creates the basic JSON structure
 * expected by the webhook endpoint for individual image updates.
 * 
 * Use this version if you prefer the simpler format.
 */

// Get the input data from the previous node
const inputData = $input.all();

function extractImageUpdates(data) {
  const imageUpdates = [];
  
  for (const item of data) {
    // Check if this is a single image update (like the webhook logs show)
    if (item.imageId && item.revisedCreativeDirection) {
      imageUpdates.push({
        imageId: item.imageId,
        revisedCreativeDirection: item.revisedCreativeDirection
      });
      continue;
    }
    
    // Process text fields that contain JSON
    if (item.text) {
      const jsonMatch = item.text.match(/```json\s*\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        try {
          const parsedJson = JSON.parse(jsonMatch[1]);
          
          if (parsedJson.revisedElements && Array.isArray(parsedJson.revisedElements)) {
            for (const element of parsedJson.revisedElements) {
              imageUpdates.push({
                imageId: element.imageId,
                revisedCreativeDirection: element.revisedCreativeDirection
              });
            }
          }
        } catch (parseError) {
          console.log('JSON parsing error:', parseError.message);
        }
      }
    }
  }
  
  return imageUpdates;
}

// Extract the image updates
const imageUpdates = extractImageUpdates(inputData);

// Get briefId from the input data
let briefId = null;
for (const item of inputData) {
  if (item.body && item.body.briefId) {
    briefId = item.body.briefId;
    break;
  }
  if (item.briefId) {
    briefId = item.briefId;
    break;
  }
}

// Create the simple output structure
const result = {
  briefId: briefId || "unknown",
  imageUpdates: imageUpdates
};

console.log(`Processed ${imageUpdates.length} image updates for brief ${briefId}`);

// Return the data for the next node
return {
  json: result
};
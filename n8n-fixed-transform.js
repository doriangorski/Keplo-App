/**
 * N8N JavaScript Code Node - Fixed Data Transform
 * 
 * This code handles the specific data structure from your merge node
 * and transforms it into the format your webhook expects.
 */

// Get the input data from the previous node
const inputData = $input.all();

function transformMergedData(data) {
  try {
    console.log('Processing merged data...');
    
    // Initialize the result with extracted core info
    let result = {
      briefId: null,
      userId: null,
      webhookId: null,
      submissionTimestamp: new Date().toISOString(),
      imageUpdates: []
    };
    
    // Extract core information from the body section
    for (const item of data) {
      if (item.body) {
        result.briefId = item.body.briefId || result.briefId;
        result.userId = item.body.userId || result.userId;
        result.webhookId = item.body.webhookId || result.webhookId;
        break; // We only need one body section
      }
    }
    
    // Process all text fields that contain JSON with revised elements
    for (const item of data) {
      if (item.text && item.text.includes('```json')) {
        // Extract JSON from markdown code blocks
        const jsonMatch = item.text.match(/```json\s*\n([\s\S]*?)\n```/);
        if (jsonMatch) {
          try {
            const parsedJson = JSON.parse(jsonMatch[1]);
            console.log('Parsed JSON block:', parsedJson.briefId);
            
            // Extract core info if not already found
            result.briefId = result.briefId || parsedJson.briefId;
            result.webhookId = result.webhookId || parsedJson.webhookId;
            
            // Process revised elements
            if (parsedJson.revisedElements && Array.isArray(parsedJson.revisedElements)) {
              for (const element of parsedJson.revisedElements) {
                result.imageUpdates.push({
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
    
    console.log(`Transformed ${result.imageUpdates.length} image updates for brief ${result.briefId}`);
    
    return result;
    
  } catch (error) {
    console.error('Transform error:', error);
    
    // Return minimal structure on error
    return {
      briefId: "unknown",
      userId: "unknown",
      webhookId: "error-" + Date.now(),
      submissionTimestamp: new Date().toISOString(),
      imageUpdates: [],
      error: error.message
    };
  }
}

// Transform the merged data and return result
const transformedResult = transformMergedData(inputData);

return {
  json: transformedResult
};
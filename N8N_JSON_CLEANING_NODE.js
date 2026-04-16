// N8N Code Node for Cleaning AI JSON Output
// This node extracts JSON from AI text responses and cleans/validates the data

// Input: Array of items with 'text' field containing JSON wrapped in markdown
// Output: Clean JSON object ready for further processing

const items = $input.all();
const cleanedItems = [];

for (const item of items) {
  try {
    // Extract text from the item
    const text = item.json.text || item.json.content || JSON.stringify(item.json);
    
    // Remove markdown code blocks and extract JSON
    let jsonString = text;
    
    // Remove ```json and ``` markers
    jsonString = jsonString.replace(/```json\s*/g, '');
    jsonString = jsonString.replace(/```\s*$/g, '');
    
    // Remove any leading/trailing whitespace
    jsonString = jsonString.trim();
    
    // Parse the JSON
    const parsedData = JSON.parse(jsonString);
    
    // Clean and validate the criticalProductDevelopmentFixes array
    if (parsedData.criticalProductDevelopmentFixes && Array.isArray(parsedData.criticalProductDevelopmentFixes)) {
      const cleanedFixes = parsedData.criticalProductDevelopmentFixes.map((fix, index) => ({
        id: index + 1,
        fix: fix.fix || '',
        priority: fix.priority || index + 1,
        reason: fix.reason || '',
        // Add metadata
        processed_at: new Date().toISOString(),
        source: 'ai_analysis'
      }));
      
      cleanedItems.push({
        json: {
          criticalProductDevelopmentFixes: cleanedFixes,
          total_fixes: cleanedFixes.length,
          highest_priority: Math.min(...cleanedFixes.map(f => f.priority)),
          processing_status: 'success',
          processed_at: new Date().toISOString()
        }
      });
    } else {
      // Handle case where expected structure is not found
      cleanedItems.push({
        json: {
          error: 'Invalid data structure - criticalProductDevelopmentFixes not found or not an array',
          raw_data: parsedData,
          processing_status: 'error',
          processed_at: new Date().toISOString()
        }
      });
    }
    
  } catch (error) {
    // Handle JSON parsing errors
    cleanedItems.push({
      json: {
        error: `JSON parsing failed: ${error.message}`,
        raw_text: item.json.text || 'No text found',
        processing_status: 'error',
        processed_at: new Date().toISOString()
      }
    });
  }
}

return cleanedItems;
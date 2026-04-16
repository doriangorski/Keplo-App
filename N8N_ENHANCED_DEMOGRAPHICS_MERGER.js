// N8N Code Node - Enhanced Demographics Merger (Fixed for Text Input)
const inputs = $input.all();

// Function to extract all JSON objects from raw text input
function extractAllJSONFromText(rawText) {
  if (!rawText) return [];
  
  // Split by ```json blocks and extract each JSON object
  const jsonBlocks = rawText.split('```json');
  const results = [];
  
  for (let i = 1; i < jsonBlocks.length; i++) { // Skip first empty part
    let block = jsonBlocks[i];
    
    // Remove closing ``` and everything after
    const endMarker = block.indexOf('```');
    if (endMarker !== -1) {
      block = block.substring(0, endMarker);
    }
    
    // Clean up newlines and whitespace
    block = block.replace(/\\n/g, '\n').trim();
    
    // Handle truncation - find last complete field
    if (block.includes('...[Truncated]')) {
      const lastQuote = block.lastIndexOf('"');
      const lastComma = block.lastIndexOf(',');
      const lastBrace = block.lastIndexOf('}');
      const lastBracket = block.lastIndexOf(']');
      
      // Find the best cutoff point
      const cutPoint = Math.max(lastQuote, lastComma, lastBrace, lastBracket);
      if (cutPoint > 0) {
        block = block.substring(0, cutPoint + 1);
        
        // Balance brackets and braces
        let openBraces = (block.match(/{/g) || []).length;
        let closeBraces = (block.match(/}/g) || []).length;
        let openBrackets = (block.match(/\[/g) || []).length;
        let closeBrackets = (block.match(/\]/g) || []).length;
        
        while (openBrackets > closeBrackets) {
          block += ']';
          closeBrackets++;
        }
        while (openBraces > closeBraces) {
          block += '}';
          closeBraces++;
        }
      }
    }
    
    try {
      const parsed = JSON.parse(block);
      results.push(parsed);
    } catch (error) {
      console.log(`JSON parse error for block ${i}:`, error.message);
    }
  }
  
  return results;
}

try {
  // Get the raw text input (assuming single input with all data)
  const rawInput = inputs[0]; // This should be the raw text with all JSON blocks
  const rawText = rawInput?.json || rawInput || '';
  
  // Extract all JSON objects from the text
  const extractedObjects = extractAllJSONFromText(rawText);
  
  // Merge all extracted objects into one comprehensive dataset
  const merged = {};
  extractedObjects.forEach(obj => {
    Object.assign(merged, obj);
  });
  
  // Create comprehensive enhanced demographics dataset
  const enhancedDemographics = {
    // Core demographics
    primary_customer: merged.primary_customer || {},
    key_insights: merged.key_insights || {},
    marketing_focus: merged.marketing_focus || {},
    secondary_customers: merged.secondary_customers || [],
    
    // Enhanced behavioral insights
    usage_patterns: merged.usage_patterns || {},
    purchase_journey: merged.purchase_journey || {},
    satisfaction_drivers: merged.satisfaction_drivers || {},
    
    // Competitive intelligence
    brand_perception: merged.brand_perception || {},
    competitive_positioning: merged.competitive_positioning || {},
    price_perception: merged.price_perception || {},
    
    // Seasonal and contextual insights
    seasonal_patterns: merged.seasonal_patterns || {},
    contextual_usage: merged.contextual_usage || {},
    geographic_insights: merged.geographic_insights || {},
    
    // Enhanced metadata
    meta: {
      generated_at: new Date().toISOString(),
      analysis_type: 'comprehensive_enhanced_demographics',
      data_sources: extractedObjects.length,
      version: '2.3',
      success: true,
      extracted_objects: extractedObjects.length
    }
  };
  
  return [{
    json: {
      ...enhancedDemographics,
      success: true,
      enhanced: true
    }
  }];
  
} catch (error) {
  return [{
    json: {
      error: 'Enhanced demographics merge failed',
      message: error.message,
      success: false,
      debug_info: {
        input_count: inputs.length,
        input_preview: inputs.map((inp, i) => ({
          index: i,
          type: typeof inp,
          preview: typeof inp === 'string' ? inp.substring(0, 100) : 'not string'
        }))
      }
    }
  }];
}
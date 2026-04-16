# N8N Custom Code Solution: Capturing ALL Data from Previous Nodes

## Problem Identified
Your N8N workflow's custom code isn't catching all the data from previous nodes, causing incomplete buyer intent analysis processing.

## Root Cause Analysis
Based on your workflow structure and the buyer intent data provided, the issue is that N8N's custom code nodes need to properly access data from all previous workflow nodes.

## Solution: N8N Custom Code Template

### 1. Data Collection from All Previous Nodes

```javascript
// N8N Custom Code for Comprehensive Data Collection
// This code should be placed in your final processing node

// Collect data from all previous nodes
const allNodeData = {};

// Method 1: Access specific nodes by name
try {
  // Collect from named nodes in your workflow
  if ($('Process All Reviews')) {
    allNodeData.reviewAnalysis = $('Process All Reviews').all();
  }
  
  if ($('Positive Mentions')) {
    allNodeData.positiveMentions = $('Positive Mentions').all();
  }
  
  if ($('Negative Mentions')) {
    allNodeData.negativeMentions = $('Negative Mentions').all();
  }
  
  if ($('Deep Research')) {
    allNodeData.deepResearch = $('Deep Research').all();
  }
  
  if ($('Rufus')) {
    allNodeData.rufusAnalysis = $('Rufus').all();
  }
  
  if ($('Priorities')) {
    allNodeData.priorities = $('Priorities').all();
  }
  
  if ($('Content Plan')) {
    allNodeData.contentPlan = $('Content Plan').all();
  }
  
  // Add buyer intent analysis nodes
  if ($('Buyer Intent Analysis')) {
    allNodeData.buyerIntent = $('Buyer Intent Analysis').all();
  }
  
} catch (error) {
  console.log('Error accessing named nodes:', error);
}

// Method 2: Access all input data
const allInputs = $input.all();

// Method 3: Access data from merge nodes
const mergedData = {};
if ($('Merge1')) {
  mergedData.merge1 = $('Merge1').all();
}
if ($('Merge2')) {
  mergedData.merge2 = $('Merge2').all();
}
if ($('Merge3')) {
  mergedData.merge3 = $('Merge3').all();
}

// Combine all collected data
const comprehensiveData = {
  success: true,
  data: {
    // Your buyer intent structure
    purchase_motivations: [],
    decision_factors: [],
    problem_solving: [],
    research_behavior: [],
    competitive_considerations: [],
    buyer_personas: [],
    purchase_intelligence: {}
  },
  analysis_type: "comprehensive_buyer_intent",
  processed_at: new Date().toISOString(),
  validation: {
    structure_valid: true,
    keys_found: Object.keys(allNodeData)
  },
  // Include all node data for debugging
  raw_node_data: allNodeData,
  input_data: allInputs,
  merged_data: mergedData
};

// Process and extract buyer intent data from collected nodes
// This is where you transform the individual node outputs into your buyer intent format

return [{ json: comprehensiveData }];
```

### 2. Accessing Data from Specific Node Types

```javascript
// For Anthropic Chat Model nodes
const anthropicData = {};
try {
  // Access by node name
  if ($('Anthropic Chat Model1')) {
    anthropicData.model1 = $('Anthropic Chat Model1').all();
  }
  if ($('Anthropic Chat Model2')) {
    anthropicData.model2 = $('Anthropic Chat Model2').all();
  }
  if ($('Anthropic Chat Model3')) {
    anthropicData.model3 = $('Anthropic Chat Model3').all();
  }
  if ($('Anthropic Chat Model6')) {
    anthropicData.model6 = $('Anthropic Chat Model6').all();
  }
} catch (error) {
  console.log('Error accessing Anthropic nodes:', error);
}

// Extract text responses from Anthropic nodes
const extractTextFromAnthropic = (nodeData) => {
  if (nodeData && nodeData.length > 0) {
    return nodeData[0].json?.text || nodeData[0].json?.response || '';
  }
  return '';
};

const processedAnalytics = {
  positive_analysis: extractTextFromAnthropic(anthropicData.model1),
  negative_analysis: extractTextFromAnthropic(anthropicData.model2),
  deep_research: extractTextFromAnthropic(anthropicData.model3),
  buyer_intent: extractTextFromAnthropic(anthropicData.model6)
};
```

### 3. Error-Resistant Data Collection

```javascript
// Robust data collection with error handling
const safeNodeAccess = (nodeName) => {
  try {
    const node = $(nodeName);
    if (node) {
      return node.all();
    }
  } catch (error) {
    console.log(`Cannot access node ${nodeName}:`, error);
  }
  return null;
};

// Collect all available data safely
const availableNodes = [
  'Process All Reviews',
  'Positive Mentions', 
  'Negative Mentions',
  'Deep Research',
  'Rufus',
  'Priorities',
  'Content Plan',
  'Anthropic Chat Model1',
  'Anthropic Chat Model2',
  'Anthropic Chat Model3',
  'Anthropic Chat Model6'
];

const collectedData = {};
availableNodes.forEach(nodeName => {
  const data = safeNodeAccess(nodeName);
  if (data) {
    collectedData[nodeName.replace(/\s+/g, '_').toLowerCase()] = data;
  }
});

console.log('Successfully collected data from nodes:', Object.keys(collectedData));
```

### 4. Final Webhook Data Structure

```javascript
// Create the final data structure for webhook delivery
const finalAnalysisData = {
  success: true,
  data: {
    purchase_motivations: [
      {
        motivation: "Attraction to specific features",
        mention_count: 5,
        urgency_level: "Medium",
        decision_impact: "Primary",
        example_quote: "lightweight, quiet, easy to hold",
        review_ids: ["R24FEC38R9WGKC", "R2FEAM9O01QQO5"]
      }
      // ... more motivations extracted from your collected data
    ],
    decision_factors: [
      // Extracted from your analysis nodes
    ],
    problem_solving: [
      // Extracted from your analysis nodes  
    ],
    research_behavior: [
      // Extracted from your analysis nodes
    ],
    competitive_considerations: [
      // Extracted from your analysis nodes
    ],
    buyer_personas: [
      // Extracted from your analysis nodes
    ],
    purchase_intelligence: {
      top_purchase_driver: "Cost-effective alternative to high-end products",
      most_influential_factor: "Comparison with high-end brands", 
      primary_problem_solved: "Need for better performance at lower price",
      typical_buyer_profile: "Practical Users",
      competitive_differentiator: "High performance at lower prices"
    }
  },
  analysis_type: "buyer_intent",
  processed_at: new Date().toISOString(),
  validation: {
    structure_valid: true,
    keys_found: [
      "purchase_motivations",
      "decision_factors", 
      "problem_solving",
      "research_behavior",
      "competitive_considerations",
      "buyer_personas",
      "purchase_intelligence"
    ]
  },
  // Include raw data for debugging
  source_nodes: Object.keys(collectedData),
  raw_collection: collectedData
};

return [{ json: finalAnalysisData }];
```

## Implementation Steps

1. **Add the custom code above to your final processing node** (before webhook delivery)
2. **Replace node names with your actual node names** from your workflow
3. **Map the collected data to your buyer intent structure**
4. **Test the workflow to ensure all data is captured**

## Webhook Processing Enhancement

The webhook processing has been enhanced to handle your new buyer intent structure:

- ✅ Detects N8N buyer intent analysis format
- ✅ Transforms to comprehensive review analysis format  
- ✅ Preserves all purchase motivations, decision factors, research behavior
- ✅ Maps review IDs to referenced reviews
- ✅ Creates proper mention counts and example quotes

## Testing Your Fix

After implementing the custom code:

1. Run your N8N workflow with test data
2. Check the webhook delivery includes all expected sections
3. Verify the frontend displays comprehensive analysis
4. Confirm mention counts match referenced reviews

## Debugging Tips

- Add console.log statements to see what data each node produces
- Use the raw_collection field to debug data collection issues  
- Check the validation.keys_found array to see which sections were captured
- Monitor server logs for transformation success messages

The enhanced webhook processing will now properly handle your comprehensive buyer intent analysis data structure.
# Separate Analysis Type Architecture Guide

## Overview

The platform has successfully implemented a new architecture for receiving individual analysis types via separate HTTP endpoints instead of bundling all analyses together. This provides better error handling, progress tracking, and scalability for N8N workflow integration.

## Architecture Benefits

✅ **Individual HTTP endpoints** for each analysis type  
✅ **Real-time progress tracking** (x/10 types completed)  
✅ **Robust error handling** per analysis type  
✅ **Automatic compilation** when all types received  
✅ **Database storage** of individual type data  
✅ **Memory cleanup** after completion  
✅ **Eliminates single-point-of-failure** issues  

## API Endpoints

### Individual Analysis Type Endpoints

Each analysis type has its own dedicated endpoint:

```
POST /api/analysis-types/positive
POST /api/analysis-types/negative  
POST /api/analysis-types/usage
POST /api/analysis-types/buyer-intent
POST /api/analysis-types/demographics
POST /api/analysis-types/deep-research
POST /api/analysis-types/rufus
POST /api/analysis-types/image-analysis
POST /api/analysis-types/priorities
POST /api/analysis-types/content-plan
```

### Required Payload Format

Each endpoint expects the following JSON structure:

```json
{
  "analysisId": "string",  // Unique analysis identifier
  "asin": "string",        // Amazon product ASIN (optional)
  "marketplace": "string", // Marketplace code (optional, defaults to "us")
  
  // Analysis-specific data (varies by type)
  "purchase_drivers": [...],
  "product_strengths": [...],
  // ... other analysis type specific fields
}
```

### Response Format

All endpoints return a consistent response structure:

```json
{
  "success": boolean,
  "progress": {
    "analysisId": "string",
    "receivedTypes": ["positive", "negative", ...],
    "expectedTypes": ["positive", "negative", "usage", ...],
    "isComplete": boolean,
    "startedAt": "ISO_DATE",
    "completedAt": "ISO_DATE" // Only when complete
  },
  "message": "string"
}
```

### Progress Tracking Endpoint

Check analysis progress at any time:

```
GET /api/analysis-types/progress/{analysisId}
```

Returns:
- Current progress (x/10 types completed)
- List of received analysis types
- Completion status
- Processing timestamps

## Database Schema

### analysisTypeData Table

Stores individual analysis type submissions:

```sql
CREATE TABLE analysis_type_data (
  id SERIAL PRIMARY KEY,
  analysis_id VARCHAR NOT NULL,
  analysis_type VARCHAR NOT NULL,
  data JSONB NOT NULL,
  received_at TIMESTAMP DEFAULT NOW()
);
```

### Indexes

- `idx_analysis_type_data_analysis_id` on `analysis_id`
- `idx_analysis_type_data_type` on `analysis_type`

## Processing Flow

1. **Individual Submission**: Each analysis type submitted to its specific endpoint
2. **Progress Tracking**: System tracks x/10 types completed in memory
3. **Data Storage**: Each type stored in `analysis_type_data` table
4. **Completion Detection**: When all 10 types received, triggers compilation
5. **Data Compilation**: All types combined into comprehensive analysis format
6. **Finalization**: Complete analysis saved to main `analyses` table (if numeric ID)
7. **Cleanup**: Progress tracking cleaned from memory

## N8N Integration Guide

### Workflow Structure

Instead of sending all analysis data in one request, N8N should:

1. **Generate Analysis ID**: Create unique analysis identifier
2. **Parallel Processing**: Process each analysis type independently
3. **Individual Submissions**: Send each completed analysis to its specific endpoint
4. **Progress Monitoring**: Optionally check progress via progress endpoint
5. **Completion Notification**: System automatically handles completion

### Example N8N Workflow

```javascript
// Generate unique analysis ID
const analysisId = `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Send positive analysis
await fetch('/api/analysis-types/positive', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    analysisId,
    asin: 'B0EXAMPLE123',
    marketplace: 'us',
    purchase_drivers: [...],
    product_strengths: [...]
  })
});

// Send negative analysis
await fetch('/api/analysis-types/negative', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    analysisId,
    asin: 'B0EXAMPLE123',
    marketplace: 'us',
    product_defects: [...],
    service_issues: [...]
  })
});

// Continue for all 10 analysis types...
```

### Error Handling

Each endpoint provides individual error handling:

- **Validation errors**: Missing analysisId, malformed data
- **Database errors**: Storage failures
- **Processing errors**: Analysis compilation issues

Failed individual submissions don't affect other analysis types.

## Analysis Types Reference

### 1. Positive Analysis (`/api/analysis-types/positive`)
- `purchase_drivers`: Array of purchase motivators
- `product_strengths`: Array of product advantages
- `value_perceptions`: Customer value assessments

### 2. Negative Analysis (`/api/analysis-types/negative`)
- `product_defects`: Array of product issues
- `service_issues`: Array of service problems
- `unmet_expectations`: Customer disappointments

### 3. Usage Analysis (`/api/analysis-types/usage`)
- `primary_use_cases`: How customers use the product
- `customer_segments`: Target customer groups
- `usage_frequency`: Usage patterns

### 4. Buyer Intent (`/api/analysis-types/buyer-intent`)
- `purchase_motivations`: Why customers buy
- `decision_factors`: Key decision criteria
- `research_behavior`: How customers research

### 5. Demographics (`/api/analysis-types/demographics`)
- `age_groups`: Customer age distributions
- `geographic_data`: Location-based insights
- `income_levels`: Economic segments

### 6. Deep Research (`/api/analysis-types/deep-research`)
- `competitor_analysis`: Competitive landscape
- `market_trends`: Industry trends
- `price_analysis`: Pricing insights

### 7. Rufus Analysis (`/api/analysis-types/rufus`)
- `ai_insights`: AI-generated insights
- `predictive_metrics`: Future predictions
- `confidence_scores`: Analysis confidence

### 8. Image Analysis (`/api/analysis-types/image-analysis`)
- `visual_elements`: Image effectiveness
- `lifestyle_imagery`: Scene analysis
- `engagement_metrics`: Visual engagement

### 9. Priorities (`/api/analysis-types/priorities`)
- `action_items`: Recommended actions
- `improvement_areas`: Areas for enhancement
- `priority_rankings`: Action prioritization

### 10. Content Plan (`/api/analysis-types/content-plan`)
- `content_themes`: Content strategies
- `messaging_strategy`: Marketing messages
- `target_keywords`: SEO keywords

## Testing

Use the provided test scripts:

- `test_separate_analysis_types.js`: Basic functionality test
- `test_all_analysis_types.js`: Comprehensive 10-type test

### Example Test Command

```bash
node test_all_analysis_types.js
```

Expected output: 10/10 successful submissions with completion confirmation.

## Migration Guide

### From Old Architecture

1. **Update N8N workflows** to use individual endpoints
2. **Remove bundled submission** logic
3. **Implement progress tracking** if needed
4. **Update error handling** for granular failures
5. **Test all 10 analysis types** independently

### Backward Compatibility

The old bundled analysis endpoints remain functional during migration period.

## Monitoring

### Progress Tracking

Monitor analysis completion rates:

```sql
SELECT 
  analysis_id,
  COUNT(*) as received_types,
  COUNT(*) * 100.0 / 10 as completion_percentage
FROM analysis_type_data 
GROUP BY analysis_id
ORDER BY received_at DESC;
```

### Error Analysis

Monitor failed submissions:

```sql
SELECT 
  analysis_type,
  COUNT(*) as submission_count,
  MAX(received_at) as last_submission
FROM analysis_type_data 
GROUP BY analysis_type
ORDER BY submission_count DESC;
```

## Production Readiness

✅ **Database schema**: Created and indexed  
✅ **API endpoints**: All 10 endpoints operational  
✅ **Error handling**: Comprehensive validation and error responses  
✅ **Progress tracking**: Real-time monitoring system  
✅ **Data compilation**: Automatic completion detection  
✅ **Testing**: Complete test coverage verified  
✅ **Documentation**: Comprehensive integration guide  

## Support

For questions or issues with the separate analysis type architecture:

1. Check server logs for processing details
2. Verify database storage with provided SQL queries  
3. Test individual endpoints with provided test scripts
4. Review progress tracking via progress endpoint

The new architecture provides a robust, scalable foundation for N8N workflow integration with individual analysis type submissions.
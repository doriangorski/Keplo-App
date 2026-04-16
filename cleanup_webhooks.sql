-- Clean up webhook system by removing unnecessary endpoints
-- Keep only /api/webhook/processed as the single working endpoint

-- First, let's see current webhook-related analyses
SELECT id, webhook_id, asin, status, created_at 
FROM analyses 
WHERE webhook_id IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 10;
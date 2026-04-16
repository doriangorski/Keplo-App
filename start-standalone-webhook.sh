#!/bin/bash

# Start standalone webhook server on port 8080 for external access
echo "Starting standalone webhook server for AI Club signups..."
echo "Server will be accessible at: https://keplo-analytics.replit.app:8080/ai-club-webhook"

# Set NODE_ENV to production for better performance
export NODE_ENV=production

# Start the standalone webhook server
node standalone-webhook.js
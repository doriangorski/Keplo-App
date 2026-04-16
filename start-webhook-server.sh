#!/bin/bash

# Start standalone webhook server on port 3001
echo "Starting webhook server for external Zapier access..."
node webhook-server.js &

# Keep the script running
wait
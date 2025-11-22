#!/bin/bash
# Frontend startup script with memory optimization

# Set memory limit
export NODE_OPTIONS="--max-old-space-size=4096"

# Clear cache if needed
if [ "$1" == "clean" ]; then
  echo "Clearing cache..."
  rm -rf .nuxt node_modules/.cache
fi

# Start the development server
echo "Starting frontend with 4GB memory limit..."
npm run dev
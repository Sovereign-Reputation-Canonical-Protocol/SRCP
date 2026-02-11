#!/bin/bash

# Simple SRCP Development Server
# Serves the app on port 8000

echo "🚀 Starting SRCP Development Server..."
echo "📂 Serving from: $(pwd)"
echo "🌐 Open: http://localhost:8000/apps/index.html"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Try python3 first, fall back to python
if command -v python3 &> /dev/null; then
    python3 -m http.server 8000
elif command -v python &> /dev/null; then
    python -m http.server 8000
else
    echo "❌ Python not found. Install Python or use: npx serve"
    exit 1
fi

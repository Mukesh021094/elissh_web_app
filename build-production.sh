#!/bin/bash

echo "🚀 Building Frontend for Production..."

# Set production environment
export NODE_ENV=production

# Clear previous build and cache
echo "🧹 Cleaning previous build and cache..."
rm -rf dist/
rm -rf node_modules/.vite/
rm -rf node_modules/.cache/

# Install production dependencies
echo "📦 Installing production dependencies..."
npm ci --production=false

# Build for production
echo "🔨 Building for production..."
npm run build

# Check if build was successful
if [ -d "dist" ]; then
    echo "✅ Production build successful!"
    echo "📦 Build size:"
    du -sh dist/
    echo ""
    echo "📋 Build contents:"
    ls -la dist/
    echo ""
    echo "🎉 Ready to deploy! Copy dist/ folder to your web server."
    echo "📍 Build location: $(pwd)/dist/"
else
    echo "❌ Production build failed! Check the errors above."
    exit 1
fi
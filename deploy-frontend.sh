#!/bin/bash

echo "🚀 Starting Frontend Deployment..."

# Clear previous build
echo "🧹 Cleaning previous build..."
rm -rf dist/
rm -rf node_modules/.vite/

# Install dependencies (if needed)
echo "📦 Installing dependencies..."
npm install

# Build the frontend
echo "🔨 Building frontend..."
npm run build

# Check if build was successful
if [ -d "dist" ]; then
    echo "✅ Build successful!"
    
    # Copy build to web server directory (adjust path as needed)
    echo "📋 Deploying to web server..."
    
    # Backup current deployment
    if [ -d "/var/www/html/elissh-frontend" ]; then
        cp -r /var/www/html/elissh-frontend /var/www/html/elissh-frontend-backup-$(date +%Y%m%d_%H%M%S)
    fi
    
    # Deploy new build
    mkdir -p /var/www/html/elissh-frontend
    cp -r dist/* /var/www/html/elissh-frontend/
    
    # Set proper permissions
    chown -R www-data:www-data /var/www/html/elissh-frontend
    chmod -R 755 /var/www/html/elissh-frontend
    
    echo "🎉 Frontend deployed successfully!"
    echo "📍 Deployed to: /var/www/html/elissh-frontend"
    
else
    echo "❌ Build failed! Check the errors above."
    exit 1
fi
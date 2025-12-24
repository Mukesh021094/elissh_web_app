#!/bin/bash
# Sync source code to VPS before building

VPS_HOST="your-vps-ip"
VPS_USER="root"
VPS_PATH="/var/www/html/elissh"

echo "🔄 Syncing source code to VPS..."

# Sync entire src folder to VPS
rsync -avz --delete src/ $VPS_USER@$VPS_HOST:$VPS_PATH/src/

# Sync package files
rsync -avz package.json package-lock.json $VPS_USER@$VPS_HOST:$VPS_PATH/

# Sync config files
rsync -avz vite.config.ts tsconfig.json tailwind.config.js $VPS_USER@$VPS_HOST:$VPS_PATH/

echo "✅ Source code synced!"
echo "🏗️ Now run 'npm run build' on VPS to build with latest changes"
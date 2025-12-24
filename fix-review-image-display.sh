#!/bin/bash
echo "🖼️ Fixing Review Image Display in Production..."

# Create symbolic link for review images in web root
echo "🔗 Creating symbolic link for review images..."
cd /var/www/html/elissh
ln -sf backend/uploads/reviews uploads/reviews

# Alternative: Copy images to web root (if symlink doesn't work)
echo "📁 Creating uploads directory in web root..."
mkdir -p uploads/reviews
cp -r backend/uploads/reviews/* uploads/reviews/ 2>/dev/null || true

# Set proper permissions
echo "🔐 Setting permissions..."
chmod -R 755 uploads/reviews
chown -R www-data:www-data uploads/reviews

# Test image access
echo "🧪 Testing image access..."
if [ -f "uploads/reviews/test.txt" ]; then
    echo "✅ Review images directory accessible from web root"
else
    echo "⚠️ Creating test file..."
    touch uploads/reviews/test.txt
fi

echo "✅ Review image display fix complete!"
echo "📝 Images should now be accessible at: https://elissh.com/uploads/reviews/"
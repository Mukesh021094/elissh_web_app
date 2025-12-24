#!/bin/bash
echo "🔧 Fixing Review & Gallery Upload Issues in Production..."

# Create uploads directory with proper permissions
echo "📁 Creating uploads directories..."
mkdir -p /var/www/html/elissh/backend/uploads/reviews
chmod 755 /var/www/html/elissh/backend/uploads/reviews
chown www-data:www-data /var/www/html/elissh/backend/uploads/reviews

# Fix permissions for existing uploads
echo "🔐 Setting proper permissions..."
chmod -R 755 /var/www/html/elissh/backend/uploads/
chown -R www-data:www-data /var/www/html/elissh/backend/uploads/

# Test upload directory
echo "🧪 Testing upload directory..."
touch /var/www/html/elissh/backend/uploads/reviews/test.txt
if [ $? -eq 0 ]; then
    echo "✅ Upload directory is writable"
    rm /var/www/html/elissh/backend/uploads/reviews/test.txt
else
    echo "❌ Upload directory is not writable"
fi

echo "✅ Review upload fix complete!"
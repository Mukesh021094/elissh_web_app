#!/bin/bash
# Deploy script for production server

echo "🚀 Deploying to production server..."

# Copy dist folder to web server
echo "📁 Copying files to /var/www/html/elissh..."
sudo cp -r dist/* /var/www/html/elissh/

# Set proper permissions
echo "🔐 Setting permissions..."
sudo chown -R www-data:www-data /var/www/html/elissh/
sudo chmod -R 755 /var/www/html/elissh/

# Restart Apache to clear cache
echo "🔄 Restarting Apache..."
sudo systemctl restart apache2

echo "✅ Deployment complete!"
echo "🌐 Your site should now be updated at https://elissh.com"
# Review & Gallery Upload Fix for Production

## 🔍 Issue Analysis
The review and gallery image uploads are failing in production due to:
1. Missing uploads/reviews directory
2. Incorrect file permissions
3. Web server user (www-data) doesn't have write access

## 🛠️ Production Fix Commands

### Run these commands on your production server:

```bash
# Navigate to project directory
cd /var/www/html/elissh

# Create uploads directory for reviews
mkdir -p backend/uploads/reviews

# Set proper permissions
chmod 755 backend/uploads/reviews
chown www-data:www-data backend/uploads/reviews

# Fix all upload directories
chmod -R 755 backend/uploads/
chown -R www-data:www-data backend/uploads/

# Test if directory is writable
touch backend/uploads/reviews/test.txt && rm backend/uploads/reviews/test.txt
echo "✅ Upload directory test complete"

# Restart backend service
pm2 restart elissh-backend
```

## 🔧 Alternative Fix (if above doesn't work):

```bash
# More permissive permissions (use only if needed)
chmod -R 777 backend/uploads/
```

## 📋 Verification Steps

1. **Test Review Upload**:
   - Go to any product page
   - Try to submit a review with an image
   - Should work without "something went wrong" error

2. **Test Gallery Upload**:
   - Go to any product page
   - Try to upload a gallery image
   - Should work without errors

3. **Check Server Logs**:
   ```bash
   pm2 logs elissh-backend
   ```

## 🚨 Common Issues & Solutions

### Issue 1: Permission Denied
```bash
# Solution: Fix ownership
chown -R www-data:www-data /var/www/html/elissh/backend/uploads/
```

### Issue 2: Directory Not Found
```bash
# Solution: Create directory
mkdir -p /var/www/html/elissh/backend/uploads/reviews
```

### Issue 3: Disk Space Full
```bash
# Check disk space
df -h
# Clean up if needed
```

## 🔄 Quick Fix Script

Save this as `fix-uploads.sh` and run:

```bash
#!/bin/bash
cd /var/www/html/elissh
mkdir -p backend/uploads/reviews
chmod -R 755 backend/uploads/
chown -R www-data:www-data backend/uploads/
pm2 restart elissh-backend
echo "✅ Upload fix complete!"
```

Run with:
```bash
chmod +x fix-uploads.sh
./fix-uploads.sh
```

## 📁 Directory Structure After Fix

```
backend/uploads/
├── banners/          # Banner images (working)
├── products/         # Product images (working)  
└── reviews/          # Review & gallery images (fixed)
```

## 🎯 Expected Results

After applying the fix:
- ✅ Review image uploads work
- ✅ Gallery image uploads work  
- ✅ Images display correctly
- ✅ No "something went wrong" errors
- ✅ Admin can approve/reject images

## 📞 If Issues Persist

1. Check PM2 logs: `pm2 logs elissh-backend`
2. Check web server error logs
3. Verify file permissions: `ls -la backend/uploads/`
4. Test with curl:
   ```bash
   curl -X POST -F "image=@test.jpg" http://your-domain/api/reviews/gallery
   ```
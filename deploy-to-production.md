# Production Deployment Guide

## 🚀 Manual Deployment Process

### 1. Local Development & Testing
```bash
# Setup local banners (run once)
setup-local-banners.bat

# Start local development
npm run dev          # Frontend (Terminal 1)
cd backend && npm run dev  # Backend (Terminal 2)

# Test at: http://localhost:5173
```

### 2. Build for Production
```bash
# Build frontend
npm run build

# This creates a 'dist' folder with production files
```

### 3. Upload to Production Server

#### Files to Upload:
1. **Frontend Build**: Upload entire `dist/` folder contents to your web server
2. **Backend Changes**: Upload modified backend files:
   - `src/components/NewHeroSection.tsx` → Upload to server
   - `src/pages/Index.tsx` → Upload to server
   - `backend/scripts/seedNewArrivalBanners.js` → Upload to server
   - `backend/uploads/banners/` → Upload all banner images

#### Production Server Commands:
```bash
# After uploading files, run on server:
cd /var/www/html/elissh

# Copy images (if not already done)
cp src/assets/new_arrival_*.png backend/uploads/banners/
cp src/assets/hero_*.* backend/uploads/banners/

# Seed banners
cd backend
npm run seed-new-arrivals

# Seed hero banners
node -e "
import sequelize from './config/database.js';
import Banner from './models/Banner.js';

const seedHero = async () => {
  await sequelize.authenticate();
  
  await Banner.destroy({ where: { area: 'hero-slider' } });
  await Banner.create({
    name: 'Hero Top Banner',
    area: 'hero-slider',
    heading: 'Discover Beauty',
    subHeading: 'Premium Cosmetics Collection',
    image: '/uploads/banners/hero_top.jpg',
    link: '/products',
    buttonText: 'Shop Now',
    textColor: '#ffffff',
    overlayColor: '#000000',
    overlayOpacity: 0.3,
    textAlignment: 'center',
    isActive: true,
    sortOrder: 1
  });
  
  await Banner.destroy({ where: { area: ['hero-bottom-left', 'hero-bottom-right'] } });
  await Banner.bulkCreate([
    {
      name: 'Hero Bottom Left',
      area: 'hero-bottom-left',
      heading: 'Luxury Skincare',
      subHeading: 'Premium Collection',
      image: '/uploads/banners/hero_bottom_left.jpg',
      link: '/category/skincare',
      buttonText: 'Shop Now',
      textColor: '#ffffff',
      overlayColor: '#000000',
      overlayOpacity: 0.4,
      textAlignment: 'left',
      isActive: true,
      sortOrder: 1
    },
    {
      name: 'Hero Bottom Right',
      area: 'hero-bottom-right',
      heading: 'Makeup Essentials',
      subHeading: 'Beauty Must-Haves',
      image: '/uploads/banners/hero_bottom_right.png',
      link: '/category/makeup',
      buttonText: 'Explore',
      textColor: '#ffffff',
      overlayColor: '#000000',
      overlayOpacity: 0.4,
      textAlignment: 'right',
      isActive: true,
      sortOrder: 1
    }
  ]);
  
  console.log('✅ Hero banners seeded');
  await sequelize.close();
};

seedHero().catch(console.error);
"

# Restart backend
pm2 restart elissh-backend
```

## 📁 File Upload Locations

### Frontend Files (Upload to web server root):
- `dist/index.html` → `/var/www/html/elissh/`
- `dist/assets/` → `/var/www/html/elissh/assets/`
- All other `dist/` contents → `/var/www/html/elissh/`

### Backend Files (Upload to backend folder):
- Modified `.tsx` files → `/var/www/html/elissh/src/components/`
- Modified `.js` files → `/var/www/html/elissh/backend/scripts/`
- Banner images → `/var/www/html/elissh/backend/uploads/banners/`

## 🔄 Quick Deployment Checklist

### Before Each Deployment:
- [ ] Test locally with `npm run dev`
- [ ] Run `npm run build` successfully
- [ ] Check banner images are in `src/assets/`

### During Deployment:
- [ ] Upload `dist/` folder contents
- [ ] Upload modified backend files
- [ ] Copy banner images to uploads folder
- [ ] Run banner seeding commands
- [ ] Restart PM2 backend process

### After Deployment:
- [ ] Check website loads correctly
- [ ] Verify banners display properly
- [ ] Test banner clicks and navigation
- [ ] Check admin panel banner management

## 🛠️ Modified Files in This Update

### Frontend Components:
- `src/components/NewHeroSection.tsx` - Enhanced hero section with dynamic banners
- `src/pages/Index.tsx` - Updated new arrivals section (7 banners)

### Backend Scripts:
- `backend/scripts/seedNewArrivalBanners.js` - New arrival banners seeding
- `backend/package.json` - Added seed-new-arrivals script

### Assets:
- `src/assets/new_arrival_1.png` to `new_arrival_7.png` - New arrival images
- `src/assets/hero_top.jpg` - Hero top banner image
- `src/assets/hero_bottom_left.jpg` - Hero bottom left image
- `src/assets/hero_bottom_right.png` - Hero bottom right image

## 🔧 Environment Setup

### Local Development:
```bash
# Run once to setup banners
setup-local-banners.bat

# Daily development
npm run dev
cd backend && npm run dev
```

### Production Environment:
- Ensure PostgreSQL is running
- PM2 process manager for backend
- Web server serving static files from dist folder
- Proper file permissions for uploads folder

## 📞 Support

If you encounter issues:
1. Check browser console for errors
2. Verify backend logs: `pm2 logs elissh-backend`
3. Ensure database connection is working
4. Check file permissions on uploads folder
@echo off
echo 🔧 Setting up local banner environment...

echo 📁 Copying banner images to local uploads...
copy src\assets\new_arrival_*.png backend\uploads\banners\
copy src\assets\hero_*.* backend\uploads\banners\

echo 🌱 Seeding local database with banners...
cd backend
npm run seed-new-arrivals

echo 🎯 Seeding hero banners...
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

cd ..
echo ✅ Local banner setup complete!
echo 🌐 Start servers: npm run dev (frontend) and cd backend && npm run dev (backend)
pause
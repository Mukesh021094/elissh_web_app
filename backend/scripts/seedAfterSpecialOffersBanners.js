import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Banner from '../models/Banner.js';
import sequelize from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const seedAfterSpecialOffersBanners = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected successfully');

    // Source and destination paths
    const sourceDir = path.join(__dirname, '../../src/assets');
    const destDir = path.join(__dirname, '../uploads/banners');

    // Ensure destination directory exists
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const banners = [
      {
        name: 'Premium Beauty Collection Banner',
        area: 'after-special-offers',
        heading: 'Premium Beauty Collection',
        subHeading: 'Discover luxury cosmetics at unbeatable prices',
        buttonText: 'Shop Collection',
        link: '/category/makeup',
        image: '/uploads/banners/after-special-offers-1.jpg',
        isActive: true,
        sortOrder: 1,
        textColor: '#ffffff',
        textAlignment: 'center',
        overlayColor: '#000000',
        overlayOpacity: 0.4
      },
      {
        name: 'Skincare Essentials Banner',
        area: 'after-special-offers',
        heading: 'Skincare Essentials',
        subHeading: 'Nourish your skin with our premium range',
        buttonText: 'Explore Now',
        link: '/category/skincare',
        image: '/uploads/banners/after-special-offers-2.jpg',
        isActive: true,
        sortOrder: 2,
        textColor: '#ffffff',
        textAlignment: 'left',
        overlayColor: '#000000',
        overlayOpacity: 0.3
      },
      {
        name: 'Fragrance Paradise Banner',
        area: 'after-special-offers',
        heading: 'Fragrance Paradise',
        subHeading: 'Find your signature scent',
        buttonText: 'Discover',
        link: '/category/fragrance',
        image: '/uploads/banners/after-special-offers-3.jpg',
        isActive: true,
        sortOrder: 3,
        textColor: '#ffffff',
        textAlignment: 'right',
        overlayColor: '#000000',
        overlayOpacity: 0.35
      }
    ];

    // Copy images and create banner records
    for (const banner of banners) {
      const sourceFile = path.join(sourceDir, `after-special-offers-${banner.sortOrder}.jpg`);
      const destFile = path.join(destDir, `after-special-offers-${banner.sortOrder}.jpg`);

      // Copy image file if it exists
      if (fs.existsSync(sourceFile)) {
        fs.copyFileSync(sourceFile, destFile);
        console.log(`📁 Copied: after-special-offers-${banner.sortOrder}.jpg`);
      } else {
        console.log(`⚠️  Source image not found: ${sourceFile}`);
        continue;
      }

      // Create or update banner record
      const [bannerRecord, created] = await Banner.findOrCreate({
        where: { 
          area: banner.area,
          sortOrder: banner.sortOrder
        },
        defaults: banner
      });

      if (!created) {
        await bannerRecord.update(banner);
        console.log(`🔄 Updated banner: ${banner.heading}`);
      } else {
        console.log(`✅ Created banner: ${banner.heading}`);
      }
    }

    console.log('🎉 After Special Offers banners seeded successfully!');
    console.log('📍 Banner locations:');
    console.log('   - Banner 1: Full width after special offers');
    console.log('   - Banner 2: Left side of two-column layout');
    console.log('   - Banner 3: Right side of two-column layout');

  } catch (error) {
    console.error('❌ Error seeding after special offers banners:', error);
  } finally {
    await sequelize.close();
  }
};

// Run if called directly
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  seedAfterSpecialOffersBanners();
}

export default seedAfterSpecialOffersBanners;
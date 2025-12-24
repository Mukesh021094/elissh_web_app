import sequelize from './config/database.js';
import { Wishlist, User } from './models/index.js';

const testWishlist = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Check if Wishlist table exists
    await sequelize.sync();
    console.log('✅ Database synced');

    // Get all wishlists
    const wishlists = await Wishlist.findAll();
    console.log(`📊 Total wishlists: ${wishlists.length}`);

    // Show wishlist data
    wishlists.forEach(w => {
      console.log(`\nUser ${w.userId}:`);
      console.log(`Items: ${JSON.stringify(w.items, null, 2)}`);
    });

    // Test creating a wishlist
    const testUser = await User.findOne();
    if (testUser) {
      let wishlist = await Wishlist.findOne({ where: { userId: testUser.id } });
      if (!wishlist) {
        wishlist = await Wishlist.create({ userId: testUser.id, items: [] });
        console.log(`\n✅ Created wishlist for user ${testUser.id}`);
      }
      
      // Test adding item
      const items = wishlist.items || [];
      items.push({ productId: 1, addedAt: new Date() });
      wishlist.items = items;
      await wishlist.save();
      console.log(`✅ Added item to wishlist`);
      
      // Verify
      const updated = await Wishlist.findOne({ where: { userId: testUser.id } });
      console.log(`\n📋 Updated wishlist items: ${JSON.stringify(updated.items, null, 2)}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
};

testWishlist();
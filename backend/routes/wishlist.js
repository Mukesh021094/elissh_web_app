import express from 'express';
import { Wishlist, Product } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Get user wishlist
router.get('/', protect, async (req, res) => {
  try {
    console.log('Getting wishlist for user:', req.user.id);
    let wishlist = await Wishlist.findOne({ where: { userId: req.user.id } });
    console.log('Found wishlist:', wishlist ? { id: wishlist.id, items: wishlist.items } : 'null');

    if (!wishlist) {
      wishlist = await Wishlist.create({ userId: req.user.id, items: [] });
      console.log('Created new wishlist:', wishlist.id);
    }

    // Get product details for wishlist items
    if (wishlist.items && wishlist.items.length > 0) {
      console.log('Processing', wishlist.items.length, 'wishlist items');
      const productIds = wishlist.items.map(item => item.productId);
      const products = await Product.findAll({ where: { id: productIds } });
      
      wishlist.items = wishlist.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return {
          ...item,
          product: product ? {
            id: product.id,
            name: product.name,
            price: product.price,
            images: product.images,
            brand: product.brand
          } : null
        };
      });
    } else {
      console.log('No items in wishlist');
    }

    res.json({
      success: true,
      wishlist
    });
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Add item to wishlist
router.post('/add/:productId', protect, async (req, res) => {
  try {
    const { productId } = req.params;
    console.log('Adding product to wishlist:', productId, 'for user:', req.user.id);

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let wishlist = await Wishlist.findOne({ where: { userId: req.user.id } });
    if (!wishlist) {
      wishlist = await Wishlist.create({ userId: req.user.id, items: [] });
      console.log('Created new wishlist:', wishlist.id);
    }

    let items = wishlist.items || [];
    console.log('Current items before add:', items);
    const existingItem = items.find(item => item.productId === parseInt(productId));

    if (existingItem) {
      return res.status(400).json({ message: 'Item already in wishlist' });
    }

    items.push({ productId: parseInt(productId), addedAt: new Date() });
    console.log('Items after push:', items);
    
    wishlist.items = items;
    wishlist.changed('items', true); // Mark the JSON field as changed
    await wishlist.save();
    console.log('Wishlist saved, items:', wishlist.items);
    
    // Verify the save worked
    const savedWishlist = await Wishlist.findByPk(wishlist.id);
    console.log('Verified saved wishlist items:', savedWishlist.items);

    res.json({
      success: true,
      message: 'Item added to wishlist',
      wishlist
    });
  } catch (error) {
    console.error('Wishlist add error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Remove item from wishlist
router.delete('/remove/:productId', protect, async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ where: { userId: req.user.id } });
    if (!wishlist) {
      return res.status(404).json({ message: 'Wishlist not found' });
    }

    let items = wishlist.items || [];
    items = items.filter(item => item.productId !== parseInt(productId));
    
    wishlist.items = items;
    wishlist.changed('items', true); // Mark the JSON field as changed
    await wishlist.save();

    res.json({
      success: true,
      wishlist
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
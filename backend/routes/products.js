import express from 'express';
import { Op } from 'sequelize';
import { Product, Category } from '../models/index.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all products with filtering, sorting, and pagination
router.get('/', async (req, res) => {
  try {
    console.log('Backend: Products API called with query:', req.query);
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;

    // Build where clause
    let where = { isActive: true };
    console.log('Backend: Initial where clause:', where);
    
    if (req.query.category) {
      const categoryName = req.query.category;
      console.log('Backend: Looking for category:', categoryName);
      
      try {
        // First try exact match (case insensitive)
        const categoryRecord = await Category.findOne({
          where: { 
            name: { [Op.iLike]: categoryName }
          }
        });
        
        console.log('Backend: Found category record:', categoryRecord ? { id: categoryRecord.id, name: categoryRecord.name } : null);
        
        if (categoryRecord) {
          where.categoryId = categoryRecord.id;
          console.log('Backend: Filtering by categoryId:', categoryRecord.id);
        } else {
          console.log('Backend: No exact category match found for:', categoryName);
          // Return empty results if category doesn't exist
          where.categoryId = -1; // This will return no products
        }
      } catch (error) {
        console.error('Backend: Category lookup error:', error);
      }
    }
    
    if (req.query.brand) {
      const brands = req.query.brand.split(',');
      where.brand = { [Op.in]: brands };
    }
    
    if (req.query.minPrice || req.query.maxPrice) {
      where.price = {};
      if (req.query.minPrice) where.price[Op.gte] = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) where.price[Op.lte] = parseFloat(req.query.maxPrice);
    }
    
    if (req.query.minRating) {
      where.avgRating = { [Op.gte]: parseFloat(req.query.minRating) };
    }
    
    if (req.query.search) {
      const searchTerm = req.query.search;
      where[Op.or] = [
        { name: { [Op.iLike]: `%${searchTerm}%` } },
        { description: { [Op.iLike]: `%${searchTerm}%` } },
        { shortDescription: { [Op.iLike]: `%${searchTerm}%` } },
        { brand: { [Op.iLike]: `%${searchTerm}%` } }
      ];
    }

    // Build order clause
    let order = [];
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder || 'DESC';
    
    switch (sortBy) {
      case 'price':
        order = [['price', sortOrder]];
        break;
      case 'avgRating':
        order = [['avgRating', sortOrder]];
        break;
      case 'name':
        order = [['name', sortOrder]];
        break;
      default:
        order = [['createdAt', sortOrder]];
    }

    console.log('Backend: Products query where clause:', JSON.stringify(where, null, 2));
    
    // Debug: Let's see all products and their categoryIds
    const allProducts = await Product.findAll({
      attributes: ['id', 'name', 'categoryId'],
      limit: 5
    });
    console.log('Backend: Sample products with categoryIds:', allProducts.map(p => ({ id: p.id, name: p.name, categoryId: p.categoryId })));
    
    const { count, rows: products } = await Product.findAndCountAll({
      where,
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      order,
      offset,
      limit
    });
    
    console.log('Backend: Found products count:', count);
    console.log('Backend: Sample product categories:', products.slice(0, 3).map(p => ({ name: p.name, categoryId: p.categoryId, category: p.category?.name })));

    res.json({
      success: true,
      products,
      totalProducts: count,
      pagination: {
        page,
        pages: Math.ceil(count / limit),
        total: count,
        limit
      }
    });
  } catch (error) {
    console.error('Products API error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }]
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get featured products
router.get('/featured/list', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { isFeatured: true, isActive: true },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      limit: 8,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get products on sale
router.get('/sale/list', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: {
        isOnSale: true,
        isActive: true,
        [Op.or]: [
          { saleEndDate: { [Op.gte]: new Date() } },
          { saleEndDate: null }
        ]
      },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create product (Admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update product (Admin only)
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const [updated] = await Product.update(req.body, {
      where: { id: req.params.id }
    });

    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = await Product.findByPk(req.params.id);
    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete product (Admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const deleted = await Product.destroy({
      where: { id: req.params.id }
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
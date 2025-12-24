import express from 'express';
import { Op } from 'sequelize';
import { Product, Category } from '../models/index.js';

const router = express.Router();

// Get all unique brands with product count
router.get('/', async (req, res) => {
  try {
    const brands = await Product.findAll({
      attributes: [
        'brand',
        [Product.sequelize.fn('COUNT', Product.sequelize.col('Product.id')), 'productCount']
      ],
      where: {
        isActive: true,
        brand: {
          [Op.ne]: null,
          [Op.ne]: ''
        }
      },
      group: ['brand'],
      order: [['brand', 'ASC']]
    });

    res.json({ brands });
  } catch (error) {
    console.error('Error fetching brands:', error);
    res.status(500).json({ message: 'Failed to fetch brands' });
  }
});

// Get products by brand
router.get('/:brandName/products', async (req, res) => {
  try {
    const { brandName } = req.params;
    const { page = 1, limit = 12, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
    
    const offset = (page - 1) * limit;

    const products = await Product.findAndCountAll({
      where: {
        brand: {
          [Op.iLike]: brandName
        },
        isActive: true
      },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['name']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder]]
    });

    res.json({
      products: products.rows,
      totalProducts: products.count,
      totalPages: Math.ceil(products.count / limit),
      currentPage: parseInt(page),
      brandName
    });
  } catch (error) {
    console.error('Error fetching brand products:', error);
    res.status(500).json({ message: 'Failed to fetch brand products' });
  }
});

export default router;
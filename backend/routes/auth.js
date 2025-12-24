import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { Op } from 'sequelize';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Register
router.post('/register', [
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { firstName, lastName, email, password } = req.body;

    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      email,
      password
    });

    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user.id);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get current user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update profile
router.put('/profile', protect, async (req, res) => {
  try {
    await User.update(req.body, { where: { id: req.user.id } });
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'resetPasswordToken', 'resetPasswordExpire', 'verificationToken'] }
    });

    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Forgot password - send OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await user.update({
      resetPasswordToken: otp,
      resetPasswordExpire: otpExpire
    });

    // In production, send email here
    console.log(`Password reset OTP for ${email}: ${otp}`);

    res.json({
      success: true,
      message: 'OTP sent to your email'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({
      where: {
        email,
        resetPasswordToken: otp,
        resetPasswordExpire: { [Op.gt]: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({
      where: {
        email,
        resetPasswordToken: otp,
        resetPasswordExpire: { [Op.gt]: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    await user.update({
      password: newPassword,
      resetPasswordToken: null,
      resetPasswordExpire: null
    });

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user addresses
router.get('/addresses', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    res.json({
      success: true,
      addresses: user.addresses || []
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add new address
router.post('/addresses', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const addresses = [...(user.addresses || [])];
    
    const newAddress = {
      id: Date.now().toString(),
      ...req.body,
      isDefault: addresses.length === 0
    };
    
    addresses.push(newAddress);
    
    user.addresses = addresses;
    user.changed('addresses', true);
    await user.save();
    
    res.json({
      success: true,
      address: newAddress,
      addresses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update address
router.put('/addresses/:id', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const addresses = [...(user.addresses || [])];
    
    const addressIndex = addresses.findIndex(addr => addr.id === req.params.id);
    if (addressIndex === -1) {
      return res.status(404).json({ message: 'Address not found' });
    }
    
    addresses[addressIndex] = { 
      ...addresses[addressIndex], 
      ...req.body,
      id: addresses[addressIndex].id,
      isDefault: addresses[addressIndex].isDefault
    };
    
    user.addresses = addresses;
    user.changed('addresses', true);
    await user.save();
    
    res.json({
      success: true,
      address: addresses[addressIndex],
      addresses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete address
router.delete('/addresses/:id', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const addresses = [...(user.addresses || [])];
    
    const filteredAddresses = addresses.filter(addr => addr.id !== req.params.id);
    
    user.addresses = filteredAddresses;
    user.changed('addresses', true);
    await user.save();
    
    res.json({
      success: true,
      addresses: filteredAddresses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Set default address
router.put('/addresses/:id/default', protect, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const addresses = [...(user.addresses || [])];
    
    const updatedAddresses = addresses.map(addr => ({
      ...addr,
      isDefault: addr.id === req.params.id
    }));
    
    user.addresses = updatedAddresses;
    user.changed('addresses', true);
    await user.save();
    
    res.json({
      success: true,
      addresses: updatedAddresses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Change password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    await user.update({ password: newPassword });
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete account
router.delete('/delete-account', protect, async (req, res) => {
  try {
    await User.destroy({ where: { id: req.user.id } });
    
    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { protect, authorize } from '../middleware/auth.js';

// Ensure upload directories exist
const uploadDir = path.join(process.cwd(), 'uploads', 'products');
const videoUploadDir = path.join(process.cwd(), 'uploads', 'videos');
// Also ensure main directory uploads exist (for web server)
const mainUploadDir = path.join(process.cwd(), '..', 'uploads', 'products');
const mainVideoUploadDir = path.join(process.cwd(), '..', 'uploads', 'videos');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('Created upload directory:', uploadDir);
} else {
  console.log('Upload directory exists:', uploadDir);
}

if (!fs.existsSync(videoUploadDir)) {
  fs.mkdirSync(videoUploadDir, { recursive: true });
  console.log('Created video upload directory:', videoUploadDir);
} else {
  console.log('Video upload directory exists:', videoUploadDir);
}

if (!fs.existsSync(mainUploadDir)) {
  fs.mkdirSync(mainUploadDir, { recursive: true });
  console.log('Created main upload directory:', mainUploadDir);
} else {
  console.log('Main upload directory exists:', mainUploadDir);
}

if (!fs.existsSync(mainVideoUploadDir)) {
  fs.mkdirSync(mainVideoUploadDir, { recursive: true });
  console.log('Created main video upload directory:', mainVideoUploadDir);
} else {
  console.log('Main video upload directory exists:', mainVideoUploadDir);
}

// Helper function to copy file to main directory
const copyToMainDirectory = (filename, type = 'products') => {
  try {
    const sourcePath = path.join(process.cwd(), 'uploads', type, filename);
    // Use absolute path to main directory
    const destPath = `/var/www/html/elissh/uploads/${type}/${filename}`;
    
    console.log('Copying from:', sourcePath);
    console.log('Copying to:', destPath);
    
    if (fs.existsSync(sourcePath)) {
      // Ensure destination directory exists
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }
      
      fs.copyFileSync(sourcePath, destPath);
      console.log(`File copied to main directory: ${filename}`);
    } else {
      console.error('Source file does not exist:', sourcePath);
    }
  } catch (error) {
    console.error('Error copying file to main directory:', error);
  }
};

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('Multer destination called, uploadDir:', uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Configure multer for video uploads
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('Video multer destination called, videoUploadDir:', videoUploadDir);
    cb(null, videoUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const videoUpload = multer({
  storage: videoStorage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit for videos
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|webm|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype.startsWith('video/');

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Simple test route
router.post('/test-simple', (req, res) => {
  console.log('Simple test route hit');
  res.json({ success: true, message: 'Route working' });
});

// Test upload without auth
router.post('/test-image', (req, res) => {
  console.log('Test upload route hit');
  
  upload.single('image')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(500).json({ success: false, message: err.message });
    }
    
    console.log('File received:', req.file);
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const imageUrl = `/uploads/products/${req.file.filename}`;
    res.json({
      success: true,
      imageUrl,
      filename: req.file.filename
    });
  });
});

// Upload single image
router.post('/image', protect, authorize('admin'), upload.single('image'), (req, res) => {
  console.log('Upload route hit, user:', req.user?.email);
  console.log('File received:', req.file);
  
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // Copy file to main directory for web server
    copyToMainDirectory(req.file.filename, 'products');

    const imageUrl = `/uploads/products/${req.file.filename}`;
    console.log('Image uploaded successfully:', imageUrl);
    
    res.json({
      success: true,
      imageUrl,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('Upload processing error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Upload multiple images
router.post('/images', protect, authorize('admin'), upload.array('images', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    // Copy files to main directory
    req.files.forEach(file => {
      copyToMainDirectory(file.filename, 'products');
    });

    const imageUrls = req.files.map(file => `/uploads/products/${file.filename}`);
    console.log('Images uploaded successfully:', imageUrls);
    
    res.json({
      success: true,
      imageUrls,
      filenames: req.files.map(file => file.filename)
    });
  } catch (error) {
    console.error('Upload processing error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Upload multiple videos
router.post('/videos', protect, authorize('admin'), videoUpload.array('videos', 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No video files uploaded' });
    }

    // Copy files to main directory
    req.files.forEach(file => {
      copyToMainDirectory(file.filename, 'videos');
    });

    const videoUrls = req.files.map(file => `/uploads/videos/${file.filename}`);
    console.log('Videos uploaded successfully:', videoUrls);
    
    res.json({
      success: true,
      videoUrls,
      filenames: req.files.map(file => file.filename)
    });
  } catch (error) {
    console.error('Video upload processing error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    console.error('Multer error:', error);
    return res.status(400).json({ 
      success: false, 
      message: `Upload error: ${error.message}` 
    });
  }
  
  if (error) {
    console.error('Upload route error:', error);
    return res.status(500).json({ 
      success: false, 
      message: error.message || 'Upload failed' 
    });
  }
  
  next();
});

export default router;
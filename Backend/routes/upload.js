const express = require('express');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const router = express.Router();

// Upload image
router.post('/image', protect, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      imageUrl: `/uploads/${req.file.filename}`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Upload failed: ' + error.message
    });
  }
});

module.exports = router;
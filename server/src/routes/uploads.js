const express = require('express');
const path = require('path');
const multer = require('multer');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../data/uploads'),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// POST / - file upload
router.post('/', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    res.json({ path: '/uploads/' + req.file.filename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

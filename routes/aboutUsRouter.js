// routes/aboutUsRouter.js
import express from "express";
import multer from "multer";
import {
  uploadScreenshot,
  uploadAttachment,
  uploadMultipleFiles,
  uploadBase64Screenshot,
  deleteFile,
  listFiles,
  testConnection
} from "../controllers/aboutUsController.js";

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();

// File filter for screenshots (images only)
const screenshotFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed for screenshots!'), false);
  }
};

// File filter for attachments (multiple file types)
const attachmentFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed for attachments!'), false);
  }
};

// Multer configurations
const uploadScreenshotConfig = multer({
  storage: storage,
  fileFilter: screenshotFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB for screenshots
  }
});

const uploadAttachmentConfig = multer({
  storage: storage,
  fileFilter: attachmentFilter,
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB for attachments
  }
});

const uploadMultipleConfig = multer({
  storage: storage,
  fileFilter: attachmentFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per file
    files: 10 // Maximum 10 files
  }
});

// Test endpoint
router.get("/test", testConnection);

// Upload endpoints
router.post("/upload/screenshot", uploadScreenshotConfig.single('screenshot'), uploadScreenshot);
router.post("/upload/attachment", uploadAttachmentConfig.single('attachment'), uploadAttachment);
router.post("/upload/multiple", uploadMultipleConfig.array('files', 10), uploadMultipleFiles);

// Base64 upload endpoint (no multer needed)
router.post("/upload/base64-screenshot", uploadBase64Screenshot);

// File management endpoints
router.delete("/delete/:fileName", deleteFile);
router.get("/list", listFiles);

// Error handling middleware for multer errors
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files'
      });
    }
  }
  
  res.status(400).json({
    success: false,
    message: error.message
  });
});

export default router;
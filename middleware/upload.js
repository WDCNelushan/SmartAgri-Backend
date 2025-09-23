import multer from "multer";

// Configure multer for memory storage (we'll upload directly to Azure)
const storage = multer.memoryStorage();

// File filter function for images only
const imageFileFilter = (req, file, cb) => {
  // Check if the file is an image
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// File filter function for video content (video + thumbnail)
const videoContentFileFilter = (req, file, cb) => {
  // Allow both video and image files
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only video and image files are allowed!'), false);
  }
};

// Configure multer for regular image uploads
const upload = multer({
  storage: storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
    files: 10 // Maximum 10 files
  }
});

// Configure multer for video content uploads (video + thumbnail)
const videoUpload = multer({
  storage: storage,
  fileFilter: videoContentFileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit for video files
    files: 2 // Maximum 2 files (video + thumbnail)
  }
});

export default upload;
export { videoUpload };
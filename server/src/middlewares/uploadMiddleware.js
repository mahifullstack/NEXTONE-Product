const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Local uploads directory for fallback
const uploadDir = path.resolve(__dirname, '../../uploads/task-proof');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  // Ignored on read-only environments like Vercel / AWS Lambda
}

// Memory Storage (Best for direct Cloudinary stream upload without local disk clutter)
const memoryStorage = multer.memoryStorage();

// Disk Storage (Used if file needs to be staged on disk)
const diskStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const basename = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  },
});

// Allowed file types: images, audio/voice recordings, PDFs, docs, spreadsheets, text files, compressed archives
const fileFilter = (req, file, cb) => {
  const allowedExtensions = /\.(jpeg|jpg|png|gif|webp|svg|pdf|doc|docx|xls|xlsx|csv|ppt|pptx|txt|zip|rar|7z|mp3|wav|m4a|aac|ogg|amr|webm|3gp|flac|opus|m4r)$/i;
  const isExtAllowed = allowedExtensions.test(path.extname(file.originalname).toLowerCase());

  const isMimeAllowed =
    file.mimetype.startsWith('image/') ||
    file.mimetype.startsWith('audio/') ||
    file.mimetype.startsWith('video/') ||
    file.mimetype.startsWith('text/') ||
    file.mimetype.includes('pdf') ||
    file.mimetype.includes('msword') ||
    file.mimetype.includes('wordprocessingml') ||
    file.mimetype.includes('spreadsheet') ||
    file.mimetype.includes('excel') ||
    file.mimetype.includes('presentation') ||
    file.mimetype.includes('zip') ||
    file.mimetype.includes('octet-stream');

  if (isExtAllowed || isMimeAllowed) {
    cb(null, true);
  } else {
    cb(new Error('File format not supported. Supported: Images, Audio / Call Recordings (MP3, WAV, M4A, AAC, AMR, WEBM), Documents (PDF, DOCX, XLSX, TXT) and ZIP archives.'), false);
  }
};

// Default upload instance uses memory storage for seamless Cloudinary streaming
const upload = multer({
  storage: memoryStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max limit
  fileFilter,
});

// Disk-based upload instance if needed
const uploadDisk = multer({
  storage: diskStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter,
});

/**
 * Flexible field upload middleware:
 * Accepts any field names ('cameraPhoto', 'cameraImage', 'camera', 'capturedImage', 'proofFile', 'file', 'attachment', etc.)
 * and normalizes the uploaded file to req.file, while keeping all files in req.files
 */
const uploadFlexible = (fieldNames = [
  'cameraPhoto',
  'cameraImage',
  'camera',
  'capturedImage',
  'capturedPhoto',
  'proofCamera',
  'cameraFile',
  'photo',
  'proofFile',
  'file',
  'attachment',
  'proof',
  'document',
  'files',
  'attachments',
  'image',
  'doc',
  'proof_file',
  'upload',
]) => {
  const multerAny = upload.any();

  return (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    const isMultipart = contentType.toLowerCase().startsWith('multipart/');
    const hasBoundary = contentType.toLowerCase().includes('boundary=');

    const handleMulter = (err) => {
      if (err) return next(err);
      if (req.files && Array.isArray(req.files) && req.files.length > 0) {
        let matched = null;
        for (const field of fieldNames) {
          matched = req.files.find((f) => f.fieldname === field);
          if (matched) break;
        }
        req.file = matched || req.files[0];
      }
      next();
    };

    if (isMultipart && !hasBoundary) {
      req.once('data', (chunk) => {
        const str = chunk.toString('latin1', 0, Math.min(chunk.length, 512));
        const match = str.match(/^--([^\r\n]+)/);
        if (match && match[1]) {
          const boundary = match[1].trim();
          req.headers['content-type'] = `${contentType}; boundary=${boundary}`;
        }
        req.unshift(chunk);
        multerAny(req, res, handleMulter);
      });
    } else {
      multerAny(req, res, handleMulter);
    }
  };
};

module.exports = upload;
module.exports.upload = upload;
module.exports.uploadMemory = upload;
module.exports.uploadDisk = uploadDisk;
module.exports.uploadFlexible = uploadFlexible;

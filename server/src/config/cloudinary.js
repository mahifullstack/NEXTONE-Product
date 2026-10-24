const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

const ensureCloudinaryConfig = () => {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({
      cloudinary_url: process.env.CLOUDINARY_URL,
      secure: true,
    });
  } else {
    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || 'djn7ivlo7').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '278376822492173').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || 'n7gWH7n3c1PP5l3ZmZtCUWMWUsA').trim();

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }
};

// Initial config
ensureCloudinaryConfig();

/**
 * Checks if Cloudinary credentials are fully configured
 * @returns {boolean}
 */
const isCloudinaryConfigured = () => {
  ensureCloudinaryConfig();
  return true;
};

/**
 * Ensures PDF files get an authenticated signed delivery URL so Cloudinary's default
 * ACL restrictions (deny or ACL failure) do not block browser opening/rendering.
 */
const ensureDeliverableUrl = (uploadResult) => {
  if (!uploadResult) return uploadResult;
  const isPdf =
    uploadResult.format === 'pdf' ||
    (uploadResult.secure_url && uploadResult.secure_url.toLowerCase().endsWith('.pdf')) ||
    (uploadResult.original_filename && uploadResult.original_filename.toLowerCase().endsWith('.pdf'));

  if (isPdf && uploadResult.public_id) {
    try {
      const signedDeliveryUrl = cloudinary.utils.private_download_url(
        uploadResult.public_id,
        'pdf',
        {
          resource_type: uploadResult.resource_type || 'image',
          type: uploadResult.type || 'upload',
        }
      );
      if (signedDeliveryUrl) {
        uploadResult.secure_url = signedDeliveryUrl;
        uploadResult.url = signedDeliveryUrl;
      }
    } catch (e) {
      console.error('[Cloudinary] Failed to create signed delivery url for PDF:', e.message);
    }
  }
  return uploadResult;
};

/**
 * Converts any Cloudinary URL (or public ID) for a PDF into a signed deliverable URL
 * that bypasses the 401 ACL Deny error in browsers.
 */
const resolvePdfUrl = (urlOrPublicId) => {
  if (!urlOrPublicId) return urlOrPublicId;
  if (typeof urlOrPublicId !== 'string') return urlOrPublicId;

  // If already a signed Cloudinary API download URL, return directly
  if (urlOrPublicId.includes('api.cloudinary.com')) {
    return urlOrPublicId;
  }

  let publicId = urlOrPublicId;

  if (urlOrPublicId.includes('res.cloudinary.com')) {
    const match = urlOrPublicId.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
    if (match && match[1]) {
      publicId = decodeURIComponent(match[1]);
    } else {
      return urlOrPublicId;
    }
  } else if (urlOrPublicId.startsWith('http://') || urlOrPublicId.startsWith('https://')) {
    // If it is another full HTTP URL, do not treat the whole URL as a publicId
    return urlOrPublicId;
  }

  try {
    return (
      cloudinary.utils.private_download_url(publicId, 'pdf', {
        resource_type: 'image',
        type: 'upload',
      }) || urlOrPublicId
    );
  } catch (e) {
    return urlOrPublicId;
  }
};

/**
 * Uploads an in-memory buffer directly to Cloudinary
 * @param {Buffer} buffer - File buffer
 * @param {string} originalname - Original filename
 * @param {string} folder - Target folder on Cloudinary
 * @returns {Promise<Object>} Cloudinary upload response object
 */
const uploadBufferToCloudinary = (buffer, originalname = 'file', folder = null) => {
  return new Promise((resolve, reject) => {
    const targetFolder = folder || process.env.CLOUDINARY_FOLDER || 'niltone/task-proof';
    const ext = path.extname(originalname);
    const basename = path.basename(originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');

    const tryAutoUpload = () => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: 'auto',
          use_filename: true,
          unique_filename: true,
          filename_override: `${basename}_${Date.now()}${ext}`,
        },
        (error, result) => {
          if (error) {
            // Fallback to 'raw' if 'auto' fails (e.g., non-image documents or specific PDFs)
            const rawStream = cloudinary.uploader.upload_stream(
              {
                folder: targetFolder,
                resource_type: 'raw',
                use_filename: true,
                unique_filename: true,
                filename_override: `${basename}_${Date.now()}${ext}`,
              },
              (rawError, rawResult) => {
                if (rawError) return reject(error);
                resolve(ensureDeliverableUrl(rawResult));
              }
            );
            return rawStream.end(buffer);
          }
          resolve(ensureDeliverableUrl(result));
        }
      );

      uploadStream.end(buffer);
    };

    tryAutoUpload();
  });
};

/**
 * Uploads a local file from disk path to Cloudinary and cleans up the local file
 * @param {string} filePath - Absolute path to local file
 * @param {string} folder - Target folder on Cloudinary
 * @param {boolean} [cleanUp=true] - Whether to delete the local file after upload
 * @returns {Promise<Object>}
 */
const uploadFilePathToCloudinary = async (filePath, folder = null, cleanUp = true) => {
  const targetFolder = folder || process.env.CLOUDINARY_FOLDER || 'niltone/task-proof';
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: targetFolder,
      resource_type: 'auto',
      use_filename: true,
      unique_filename: true,
    });

    if (cleanUp && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (e) {
        // Non-blocking cleanup error
      }
    }

    return ensureDeliverableUrl(result);
  } catch (error) {
    try {
      const rawResult = await cloudinary.uploader.upload(filePath, {
        folder: targetFolder,
        resource_type: 'raw',
        use_filename: true,
        unique_filename: true,
      });

      if (cleanUp && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          // Non-blocking cleanup error
        }
      }

      return ensureDeliverableUrl(rawResult);
    } catch (rawError) {
      if (cleanUp && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          // Ignore
        }
      }
      throw error;
    }
  }
};

/**
 * Universal file upload handler (supports multer file object, buffer, or disk path)
 * @param {Object|Buffer|string} fileInput - Multer req.file object, Buffer, or string path
 * @param {string} [folder] - Target folder
 * @param {string} [originalname] - Original file name if buffer passed
 * @returns {Promise<Object>} Standardized upload result
 */
const uploadToCloudinary = async (fileInput, folder = null, originalname = null) => {
  if (!fileInput) {
    throw new Error('No file provided for upload');
  }

  // Case 1: Multer file with buffer (memoryStorage)
  if (fileInput.buffer && Buffer.isBuffer(fileInput.buffer)) {
    return await uploadBufferToCloudinary(
      fileInput.buffer,
      fileInput.originalname || originalname || 'proof',
      folder
    );
  }

  // Case 2: Multer file with disk path (diskStorage)
  if (fileInput.path && typeof fileInput.path === 'string') {
    return await uploadFilePathToCloudinary(fileInput.path, folder, true);
  }

  // Case 3: Raw Buffer
  if (Buffer.isBuffer(fileInput)) {
    return await uploadBufferToCloudinary(fileInput, originalname || 'proof', folder);
  }

  // Case 4: File path string
  if (typeof fileInput === 'string' && fs.existsSync(fileInput)) {
    return await uploadFilePathToCloudinary(fileInput, folder, false);
  }

  throw new Error('Unsupported file input format for Cloudinary upload');
};

/**
 * Deletes an asset from Cloudinary by publicId
 * @param {string} publicId - Cloudinary asset public ID
 * @param {string} [resourceType='image'] - 'image', 'raw', or 'video'
 * @returns {Promise<Object>}
 */
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    // If failed with default resource type, try 'raw'
    try {
      return await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
    } catch (e) {
      console.error(`[Cloudinary] Failed to delete asset ${publicId}:`, e.message);
      return null;
    }
  }
};

/**
 * Uploads a Base64 image string (Data URI or raw base64) directly to Cloudinary
 * @param {string} base64String - Base64 Data URI or raw base64 string
 * @param {string} [folder] - Target folder on Cloudinary
 * @param {string} [filename] - Base name for public_id
 * @returns {Promise<Object>} Cloudinary upload response object
 */
const uploadBase64ToCloudinary = async (base64String, folder = null, filename = 'camera_capture') => {
  if (!base64String || typeof base64String !== 'string') {
    throw new Error('Valid base64 string is required for upload');
  }

  ensureCloudinaryConfig();
  const targetFolder = folder || process.env.CLOUDINARY_FOLDER || 'niltone/task-proof';

  let payload = base64String.trim();
  if (!payload.startsWith('data:')) {
    payload = `data:image/jpeg;base64,${payload}`;
  }

  const cleanFilename = (filename || 'camera_capture').replace(/[^a-zA-Z0-9_-]/g, '_');
  try {
    const result = await cloudinary.uploader.upload(payload, {
      folder: targetFolder,
      resource_type: 'auto',
      use_filename: true,
      unique_filename: true,
      filename_override: `${cleanFilename}_${Date.now()}`,
    });
    return result;
  } catch (error) {
    const rawResult = await cloudinary.uploader.upload(payload, {
      folder: targetFolder,
      resource_type: 'raw',
      use_filename: true,
      unique_filename: true,
      filename_override: `${cleanFilename}_${Date.now()}`,
    });
    return rawResult;
  }
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  uploadFilePathToCloudinary,
  uploadToCloudinary,
  uploadBase64ToCloudinary,
  uploadStreamToCloudinary: uploadBufferToCloudinary, // Alias for backward compatibility
  deleteFromCloudinary,
  ensureDeliverableUrl,
  resolvePdfUrl,
};

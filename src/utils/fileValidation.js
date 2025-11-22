/**
 * File validation utility for image uploads
 * Validates file type, size, and filename
 */

/**
 * Allowed image MIME types
 */
const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
];

/**
 * Allowed file extensions
 */
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

/**
 * Maximum file size (5MB)
 */
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes

/**
 * Invalid filename characters
 */
const INVALID_FILENAME_CHARS = /[<>:"|?*\x00-\x1f]/;

/**
 * Validate image file before upload
 * @param {File} file - File object to validate
 * @returns {{valid: boolean, errors: string[]}} Validation result
 */
export function validateImageFile(file) {
  const errors = [];

  if (!file) {
    errors.push('No file selected');
    return { valid: false, errors };
  }

  // Check file type
  if (!ALLOWED_TYPES.includes(file.type)) {
    errors.push('Only PNG, JPEG, and WebP images are allowed');
  }

  // Check file extension (additional safety check)
  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some(ext => fileName.endsWith(ext));
  if (!hasValidExtension) {
    errors.push('File must have a .png, .jpg, .jpeg, or .webp extension');
  }

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  // Check filename (basic sanitization)
  if (INVALID_FILENAME_CHARS.test(file.name)) {
    errors.push('Filename contains invalid characters');
  }

  // Check if filename is too long (some systems have limits)
  if (file.name.length > 255) {
    errors.push('Filename is too long (maximum 255 characters)');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize filename by removing invalid characters
 * @param {string} filename - Original filename
 * @returns {string} Sanitized filename
 */
export function sanitizeFilename(filename) {
  if (!filename) return 'image';

  // Remove invalid characters
  let sanitized = filename.replace(INVALID_FILENAME_CHARS, '_');

  // Remove leading/trailing dots and spaces
  sanitized = sanitized.replace(/^[\s.]+|[\s.]+$/g, '');

  // Limit length
  if (sanitized.length > 255) {
    const ext = sanitized.substring(sanitized.lastIndexOf('.'));
    sanitized = sanitized.substring(0, 255 - ext.length) + ext;
  }

  // Ensure it's not empty
  if (!sanitized || sanitized.trim() === '') {
    sanitized = 'image';
  }

  return sanitized;
}

/**
 * Get file size in human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Human-readable file size
 */
export function getFileSizeString(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

/**
 * Check if file is an image based on MIME type
 * @param {File} file - File to check
 * @returns {boolean} True if file is an image
 */
export function isImageFile(file) {
  if (!file || !file.type) return false;
  return file.type.startsWith('image/');
}

export default {
  validateImageFile,
  sanitizeFilename,
  getFileSizeString,
  isImageFile,
  MAX_FILE_SIZE,
  ALLOWED_TYPES,
  ALLOWED_EXTENSIONS,
};


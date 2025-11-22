/**
 * Password validation utility with comprehensive checks
 */

/**
 * Common weak passwords to block
 */
const COMMON_PASSWORDS = [
  'password',
  'password123',
  '12345678',
  'qwerty123',
  'admin123',
  'welcome123',
  'letmein',
  'monkey123',
  '123456789',
  'password1',
  'qwerty',
  'abc123',
  'admin',
  'welcome',
  'letmein123',
  'monkey',
];

/**
 * Validate password against all requirements
 * @param {string} password - Password to validate
 * @returns {{valid: boolean, errors: string[]}} Validation result
 */
export function validatePassword(password) {
  const errors = [];

  if (!password || password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (password && password.length > 128) {
    errors.push('Password must be less than 128 characters');
  }

  if (password && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (password && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (password && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (password && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*()_+-=[]{};\':"|,.<>?)');
  }

  // Check common passwords
  if (password && COMMON_PASSWORDS.some(common => password.toLowerCase().includes(common.toLowerCase()))) {
    errors.push('Password is too common or easily guessable');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Get password strength score (0-4)
 * @param {string} password - Password to score
 * @returns {number} Strength score (0 = very weak, 4 = strong)
 */
export function getPasswordStrength(password) {
  if (!password) return 0;

  let score = 0;

  // Length check
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;

  // Character variety
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 1;

  return Math.min(score, 4);
}

/**
 * Get password strength label
 * @param {number} strength - Strength score (0-4)
 * @returns {string} Strength label
 */
export function getPasswordStrengthLabel(strength) {
  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return labels[strength] || 'Very Weak';
}

/**
 * Get password strength color (for UI)
 * @param {number} strength - Strength score (0-4)
 * @returns {string} Color name
 */
export function getPasswordStrengthColor(strength) {
  const colors = ['error', 'error', 'warning', 'info', 'success'];
  return colors[strength] || 'error';
}

/**
 * Check if password meets all requirements (for real-time validation)
 * @param {string} password - Password to check
 * @returns {Object} Requirements status
 */
export function checkPasswordRequirements(password) {
  if (!password) {
    return {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      special: false,
    };
  }

  return {
    length: password.length >= 8 && password.length <= 128,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };
}

export default {
  validatePassword,
  getPasswordStrength,
  getPasswordStrengthLabel,
  getPasswordStrengthColor,
  checkPasswordRequirements,
};

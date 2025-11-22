/**
 * Error handling utility for API errors
 * Handles rate limiting, production error sanitization, and user-friendly messages
 */

/**
 * Rate limit error class
 */
export class RateLimitError extends Error {
  constructor(message, retryAfter) {
    super(message);
    this.retryAfter = retryAfter;
    this.name = 'RateLimitError';
    this.status = 429;
  }
}

/**
 * Handle API errors with appropriate user messages
 * @param {Error} error - Error object from API call
 * @returns {Object} Error information object
 */
export function handleApiError(error) {
  const isProduction = import.meta.env.PROD;

  // Check if it's a rate limit error
  if (error.status === 429 || error.response?.status === 429) {
    const retryAfter = error.retryAfter || error.response?.headers['retry-after'];
    const message = error.message || error.response?.data?.message || 'Too many requests. Please try again later.';
    
    return {
      message: message,
      type: 'rate_limit',
      retryAfter: retryAfter,
      status: 429,
    };
  }

  // Generic error message (production)
  if (isProduction) {
    // Determine error type from status code
    const status = error.response?.status || error.status;
    let message = 'An error occurred. Please try again.';

    switch (status) {
      case 400:
        message = 'Invalid request. Please check your input.';
        break;
      case 401:
        message = 'Authentication required. Please login again.';
        break;
      case 403:
        message = 'Access denied. You do not have permission.';
        break;
      case 404:
        message = 'Resource not found.';
        break;
      case 409:
        message = 'Conflict. This resource already exists.';
        break;
      case 422:
        message = 'Validation error. Please check your input.';
        break;
      case 429:
        message = 'Too many requests. Please try again later.';
        break;
      case 500:
        message = 'Server error. Please try again later.';
        break;
      default:
        message = error.response?.data?.message || 'An error occurred. Please try again.';
    }

    return {
      message: message,
      type: 'generic',
      status: status,
    };
  }

  // Detailed error (development)
  const message = error.response?.data?.message || error.message || 'An error occurred';
  const details = error.response?.data?.errors;

  return {
    message: message,
    details: details,
    type: 'detailed',
    status: error.response?.status || error.status,
  };
}

/**
 * Show error notification based on error type
 * @param {Object} errorInfo - Error information from handleApiError
 * @param {Function} showNotification - Notification function (e.g., from MUI Snackbar)
 */
export function showErrorNotification(errorInfo, showNotification) {
  if (!showNotification) {
    console.error('Error:', errorInfo);
    return;
  }

  if (errorInfo.type === 'rate_limit') {
    const retryMessage = errorInfo.retryAfter
      ? ` Please wait ${errorInfo.retryAfter} seconds before trying again.`
      : ' Please wait a moment before trying again.';
    
    showNotification(
      errorInfo.message + retryMessage,
      'warning',
      { duration: 10000 } // Show for 10 seconds
    );
  } else {
    showNotification(
      errorInfo.message,
      'error',
      { duration: 5000 }
    );
  }
}

export default {
  handleApiError,
  showErrorNotification,
  RateLimitError,
};


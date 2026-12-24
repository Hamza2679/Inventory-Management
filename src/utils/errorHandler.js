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
 * Extract user-friendly error message from error object
 * Prioritizes server-provided messages over generic ones
 * @param {Error} error - Error object from API call
 * @returns {string} User-friendly error message
 */
export function extractErrorMessage(error) {
  // If error already has a message (from _handleError), use it
  if (error?.message) {
    return error.message;
  }

  // Try to extract from response data
  if (error?.response?.data) {
    const data = error.response.data;
    
    // Prioritize server message
    if (data.message) {
      return data.message;
    }
    
    if (data.error) {
      return data.error;
    }
    
    // Extract validation errors
    if (data.errors) {
      if (Array.isArray(data.errors)) {
        return data.errors.map(err => {
          if (typeof err === 'string') return err;
          return err.msg || err.message || JSON.stringify(err);
        }).join(', ');
      } else if (typeof data.errors === 'object') {
        return Object.entries(data.errors)
          .map(([field, msg]) => {
            const fieldName = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            return `${fieldName}: ${msg}`;
          })
          .join(', ');
      }
    }
  }

  // Fallback to generic message
  return 'An error occurred. Please try again.';
}

/**
 * Handle API errors with appropriate user messages
 * @param {Error} error - Error object from API call
 * @returns {Object} Error information object
 */
export function handleApiError(error) {
  // Check if it's a rate limit error
  if (error.status === 429 || error.response?.status === 429 || error.isRateLimit) {
    const retryAfter = error.retryAfter || error.response?.headers['retry-after'];
    const message = extractErrorMessage(error) || 'Too many requests. Please try again later.';
    
    return {
      message: message,
      type: 'rate_limit',
      retryAfter: retryAfter,
      status: 429,
    };
  }

  // Extract user-friendly message (prioritizes server messages)
  const message = extractErrorMessage(error);
  const status = error.status || error.response?.status;
  const details = error.response?.data?.errors || error.validationErrors;

  return {
    message: message,
    details: details,
    type: status === 422 ? 'validation' : status === 401 ? 'authentication' : 'generic',
    status: status,
    isNetworkError: error.isNetworkError || false,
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


export const Validators = {
  validateEmail(value) {
    if (!value || value.trim() === '') {
      return 'Email is required';
    }

    const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address';
    }

    return null;
  },

  validatePassword(value) {
    if (!value || value.trim() === '') {
      return 'Password is required';
    }

    // Use the comprehensive password validator
    const { validatePassword: validatePasswordComprehensive } = require('./passwordValidator');
    const result = validatePasswordComprehensive(value);
    if (!result.valid) {
      return result.errors[0];
    }

    return null;
  },

  validateName(value) {
    if (!value || value.trim() === '') {
      return 'Name is required';
    }

    if (value.length > 100) {
      return 'Name must be less than 100 characters';
    }

    return null;
  },

  validateRequired(value, fieldName) {
    if (!value || value.trim() === '') {
      return `${fieldName} is required`;
    }
    return null;
  },

  validatePrice(value) {
    if (!value || value.toString().trim() === '') {
      return 'Price is required';
    }

    const price = parseFloat(value);
    if (isNaN(price) || price < 0) {
      return 'Please enter a valid price';
    }

    return null;
  },

  validateQuantity(value) {
    if (!value || value.toString().trim() === '') {
      return 'Quantity is required';
    }

    const quantity = parseInt(value, 10);
    if (isNaN(quantity) || quantity < 0) {
      return 'Please enter a valid quantity';
    }

    return null;
  },
};


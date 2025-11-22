import { Typography } from '@mui/material';
import { format } from 'date-fns';
import React from 'react';

/**
 * DateDisplay Component
 * Displays dates in Ethiopian calendar format only
 * 
 * @param {string} gregorianDate - The Gregorian date (ISO string or Date object) - used as fallback
 * @param {string} ethiopianDate - The Ethiopian date in ISO format (YYYY-MM-DD)
 * @param {string} ethiopianFormatted - The formatted Ethiopian date (e.g., "6 Tir 2016")
 * @param {string} format - Display format: 'ethiopian-only', 'gregorian-only' (default: 'ethiopian-only')
 * @param {boolean} compact - Compact display mode (default: false)
 */
function DateDisplay({ 
  gregorianDate, 
  ethiopianDate, 
  ethiopianFormatted,
  format: formatType = 'ethiopian-only',
  compact = false,
  variant = 'body2',
  ...props
}) {
  // Ethiopian calendar only (default)
  if (formatType === 'ethiopian-only' || formatType === 'full') {
    // Prioritize formatted Ethiopian date, then ISO format, then fallback to Gregorian
    if (ethiopianFormatted) {
      const displayText = ethiopianFormatted.includes('EC') 
        ? ethiopianFormatted 
        : `${ethiopianFormatted} EC`;
      return (
        <Typography variant={variant} {...props}>
          {displayText}
        </Typography>
      );
    }
    
    if (ethiopianDate) {
      // Format ISO date (YYYY-MM-DD) to readable format if needed
      // The backend should provide formatted dates, but handle ISO as fallback
      return (
        <Typography variant={variant} {...props}>
          {ethiopianDate} EC
        </Typography>
      );
    }
    
    // Fallback to Gregorian only if Ethiopian date is not available
    if (gregorianDate) {
      try {
        const date = gregorianDate instanceof Date ? gregorianDate : new Date(gregorianDate);
        if (!isNaN(date.getTime())) {
          const gregorianDisplay = format(date, 'MMM dd, yyyy');
          return (
            <Typography variant={variant} {...props} sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
              {gregorianDisplay} (Gregorian)
            </Typography>
          );
        }
      } catch (e) {
        // Invalid date
      }
    }
    
    return <Typography variant={variant} {...props}>-</Typography>;
  }

  // Gregorian only (if explicitly requested)
  if (formatType === 'gregorian-only') {
    if (!gregorianDate) {
      return <Typography variant={variant} {...props}>-</Typography>;
    }
    
    try {
      const date = gregorianDate instanceof Date ? gregorianDate : new Date(gregorianDate);
      if (!isNaN(date.getTime())) {
        const gregorianDisplay = format(date, 'MMM dd, yyyy');
        return (
          <Typography variant={variant} {...props}>
            {gregorianDisplay}
          </Typography>
        );
      }
    } catch (e) {
      // Invalid date
    }
    
    return <Typography variant={variant} {...props}>-</Typography>;
  }

  // Default fallback
  return <Typography variant={variant} {...props}>-</Typography>;
}

export default DateDisplay;


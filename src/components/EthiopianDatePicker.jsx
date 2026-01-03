import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Grid,
  Box,
} from '@mui/material';
import React, { useState, useEffect } from 'react';
import {
  getEthiopianMonthName,
  getEthiopianMonthNameAmharic,
  getEthiopianMonthDays,
  formatEthiopianDateISO,
  parseEthiopianDateISO,
  gregorianToEthiopian,
  ethiopianToGregorian,
} from '../utils/ethiopianDate';

/**
 * EthiopianDatePicker Component
 * A date picker for selecting dates in the Ethiopian calendar
 * 
 * @param {string} value - Ethiopian date in YYYY-MM-DD format
 * @param {function} onChange - Callback when date changes (receives YYYY-MM-DD string)
 * @param {string} label - Label for the date picker
 * @param {boolean} fullWidth - Whether to take full width
 * @param {boolean} required - Whether the field is required
 * @param {string} error - Error message to display
 * @param {object} sx - Additional styles
 */
function EthiopianDatePicker({
  value = '',
  onChange,
  label = 'Date',
  fullWidth = true,
  required = false,
  error = false,
  sx = {},
  ...props
}) {
  // Parse current value or use today's Ethiopian date
  const getInitialDate = () => {
    if (value) {
      const parsed = parseEthiopianDateISO(value);
      if (parsed) return parsed;
    }
    // Default to today's Ethiopian date with error handling
    try {
      return gregorianToEthiopian(new Date());
    } catch (error) {
      // Fallback to a safe default date (approximately current Ethiopian year)
      const currentYear = new Date().getFullYear();
      const ethYear = currentYear - 7; // Approximate Ethiopian year
      return { year: ethYear, month: 1, day: 1 };
    }
  };

  const [selectedDate, setSelectedDate] = useState(getInitialDate());

  // Update selected date when value prop changes
  useEffect(() => {
    if (value) {
      const parsed = parseEthiopianDateISO(value);
      if (parsed) {
        setSelectedDate(parsed);
      }
    }
  }, [value]);

  // Generate year options (current year ± 50 years) with error handling
  let currentEthYear;
  try {
    currentEthYear = gregorianToEthiopian(new Date()).year;
  } catch (error) {
    // Fallback: approximate Ethiopian year from Gregorian year
    currentEthYear = new Date().getFullYear() - 7;
  }
  
  const years = [];
  for (let y = currentEthYear - 50; y <= currentEthYear + 50; y++) {
    years.push(y);
  }

  // Generate month options (1-13)
  const months = Array.from({ length: 13 }, (_, i) => i + 1);

  // Generate day options based on selected month and year with error handling
  let maxDays;
  try {
    maxDays = getEthiopianMonthDays(selectedDate.month, selectedDate.year);
    // Ensure maxDays is valid
    if (!maxDays || maxDays < 1 || maxDays > 31) {
      maxDays = 30; // Default fallback
    }
  } catch (error) {
    maxDays = 30; // Default fallback
  }
  const days = Array.from({ length: maxDays }, (_, i) => i + 1);

  // Ensure selected day is valid for the selected month
  useEffect(() => {
    if (selectedDate.day > maxDays) {
      setSelectedDate(prev => ({ ...prev, day: maxDays }));
    }
  }, [selectedDate.month, selectedDate.year, maxDays]);

  const handleYearChange = (event) => {
    try {
      const newYear = parseInt(event.target.value, 10);
      const newDate = { ...selectedDate, year: newYear };
      setSelectedDate(newDate);
      const isoDate = formatEthiopianDateISO(newDate.year, newDate.month, newDate.day);
      if (onChange) {
        onChange({ target: { value: isoDate } });
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error in handleYearChange:', error);
      }
    }
  };

  const handleMonthChange = (event) => {
    try {
      const newMonth = parseInt(event.target.value, 10);
      let newMaxDays;
      try {
        newMaxDays = getEthiopianMonthDays(newMonth, selectedDate.year);
        if (!newMaxDays || newMaxDays < 1) newMaxDays = 30;
      } catch (error) {
        newMaxDays = 30;
      }
      const newDay = Math.min(selectedDate.day, newMaxDays);
      const newDate = { ...selectedDate, month: newMonth, day: newDay };
      setSelectedDate(newDate);
      const isoDate = formatEthiopianDateISO(newDate.year, newDate.month, newDate.day);
      if (onChange) {
        onChange({ target: { value: isoDate } });
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error in handleMonthChange:', error);
      }
    }
  };

  const handleDayChange = (event) => {
    try {
      const newDay = parseInt(event.target.value, 10);
      const newDate = { ...selectedDate, day: newDay };
      setSelectedDate(newDate);
      const isoDate = formatEthiopianDateISO(newDate.year, newDate.month, newDate.day);
      if (onChange) {
        onChange({ target: { value: isoDate } });
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error in handleDayChange:', error);
      }
    }
  };

  return (
    <Box sx={{ width: fullWidth ? '100%' : 'auto', ...sx }} {...props}>
      <Grid container spacing={1}>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth required={required} error={!!error}>
            <InputLabel shrink>{label} - Year</InputLabel>
            <Select
              value={selectedDate.year}
              onChange={handleYearChange}
              label={`${label} - Year`}
              notched
            >
              {years.map((year) => (
                <MenuItem key={year} value={year}>
                  {year} EC
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth required={required} error={!!error}>
            <InputLabel shrink>{label} - Month</InputLabel>
            <Select
              value={selectedDate.month}
              onChange={handleMonthChange}
              label={`${label} - Month`}
              notched
            >
              {months.map((month) => (
                <MenuItem key={month} value={month}>
                  {getEthiopianMonthNameAmharic(month)} ({month})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth required={required} error={!!error}>
            <InputLabel shrink>{label} - Day</InputLabel>
            <Select
              value={selectedDate.day}
              onChange={handleDayChange}
              label={`${label} - Day`}
              notched
            >
              {days.map((day) => (
                <MenuItem key={day} value={day}>
                  {day}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>
      {error && (
        <Box sx={{ mt: 0.5, color: 'error.main', fontSize: '0.75rem' }}>
          {error}
        </Box>
      )}
    </Box>
  );
}

export default EthiopianDatePicker;


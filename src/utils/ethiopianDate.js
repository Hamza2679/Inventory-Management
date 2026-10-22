/**
 * Ethiopian Calendar Date Conversion Utilities
 * 
 * Ethiopian calendar has 13 months:
 * - 12 months of 30 days each (Meskerem through Hamle)
 * - 1 month (Pagume) with 5 days (6 in leap years)
 * 
 * Year offset: Ethiopian year ≈ Gregorian year - 7-8 years
 * Ethiopian New Year (Enkutatash) is on September 11 (September 12 in leap years)
 */

// Ethiopian month names
const ETHIOPIAN_MONTHS = [
  'Meskerem',    // 1
  'Tikimt',      // 2
  'Hidar',       // 3
  'Tahsas',      // 4
  'Tir',         // 5
  'Yekatit',     // 6
  'Megabit',     // 7
  'Miazia',      // 8
  'Ginbot',      // 9
  'Sene',        // 10
  'Hamle',       // 11
  'Nehase',      // 12
  'Pagume'       // 13
];

// Ethiopian month names in Amharic (optional, for future use)
const ETHIOPIAN_MONTHS_AMHARIC = [
  'መስከረም',    // 1
  'ጥቅምት',      // 2
  'ሕዳር',       // 3
  'ታኅሣሥ',      // 4
  'ጥር',         // 5
  'የካቲት',     // 6
  'መጋቢት',     // 7
  'ሚያዝያ',      // 8
  'ግንቦት',      // 9
  'ሰኔ',        // 10
  'ሐምሌ',       // 11
  'ነሐሴ',       // 12
  'ጳጉሜ'       // 13
];

/**
 * Check if a Gregorian year is a leap year
 */
function isGregorianLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Check if an Ethiopian year is a leap year
 * Ethiopian leap years occur when the corresponding Gregorian year is a leap year
 */
function isEthiopianLeapYear(ethYear) {
  return ethYear % 4 === 3;
}

const ETHIOPIAN_EPOCH_JDN = 1724220;

function ethiopianToJdn(year, month, day) {
  return ETHIOPIAN_EPOCH_JDN +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    day;
}

function gregorianToJdn(year, month, day) {
  const adjustedMonth = month <= 2 ? month + 12 : month;
  const adjustedYear = month <= 2 ? year - 1 : year;

  return day +
    Math.floor((153 * (adjustedMonth - 3) + 2) / 5) +
    365 * adjustedYear +
    Math.floor(adjustedYear / 4) -
    Math.floor(adjustedYear / 100) +
    Math.floor(adjustedYear / 400) +
    1721119;
}

function jdnToGregorian(jdn) {
  const shiftedJdn = jdn + 32044;
  const quadricent = Math.floor(shiftedJdn / 146097);
  const dayOfQuadricent = shiftedJdn % 146097;
  const cent = Math.floor(dayOfQuadricent / 36524);
  const dayOfCent = dayOfQuadricent % 36524;
  const quad = Math.floor(dayOfCent / 1461);
  const dayOfQuad = dayOfCent % 1461;
  const yearOfQuad = Math.floor(dayOfQuad / 365);
  const year = quadricent * 400 + cent * 100 + quad * 4 + yearOfQuad - 4800;
  const dayOfYear = dayOfQuad % 365;
  const month = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * month + 2) / 5) + 1;
  const gregorianMonth = month + 3 - 12 * Math.floor(month / 10);
  const gregorianYear = year + Math.floor(month / 10);

  return { year: gregorianYear, month: gregorianMonth, day };
}

/**
 * Get number of days in an Ethiopian month
 */
export function getEthiopianMonthDays(month, year) {
  if (month >= 1 && month <= 12) {
    return 30;
  } else if (month === 13) {
    // Pagume has 5 or 6 days
    return isEthiopianLeapYear(year) ? 6 : 5;
  }
  return 0;
}

/**
 * Convert Gregorian date to Ethiopian date
 * Uses the standard algorithm for Ethiopian calendar conversion
 * @param {Date|string} gregorianDate - Gregorian date
 * @returns {Object} { year, month, day } in Ethiopian calendar
 */
export function gregorianToEthiopian(gregorianDate) {
  try {
    const date = gregorianDate instanceof Date ? gregorianDate : new Date(gregorianDate);
    
    if (isNaN(date.getTime())) {
      throw new Error('Invalid Gregorian date');
    }

    const gregYear = date.getFullYear();
    const gregMonth = date.getMonth() + 1; // 1-12
    const gregDay = date.getDate();
    
    // Validate inputs
    if (gregYear < 1 || gregYear > 9999) {
      throw new Error('Year out of valid range');
    }
    if (gregMonth < 1 || gregMonth > 12) {
      throw new Error('Invalid month');
    }
    if (gregDay < 1 || gregDay > 31) {
      throw new Error('Invalid day');
    }

    const jdn = gregorianToJdn(gregYear, gregMonth, gregDay);
    const ethYear = Math.floor((4 * (jdn - ETHIOPIAN_EPOCH_JDN - 1) + 1463) / 1461);
    const daysSinceNewYear = jdn - ethiopianToJdn(ethYear, 1, 1);
    const month = Math.floor(daysSinceNewYear / 30) + 1;
    const day = (daysSinceNewYear % 30) + 1;
  
  // Validate final result
  if (month < 1 || month > 13) {
    throw new Error('Calculated month out of range');
  }
  if (day < 1 || day > 31) {
    throw new Error('Calculated day out of range');
  }
  
  return { year: ethYear, month, day };
  } catch (error) {
    // Re-throw with more context
    if (error.message.includes('Invalid') || error.message.includes('out of')) {
      throw error;
    }
    throw new Error(`Error converting Gregorian to Ethiopian: ${error.message}`);
  }
}

/**
 * Convert Ethiopian date to Gregorian date
 * @param {number} year - Ethiopian year
 * @param {number} month - Ethiopian month (1-13)
 * @param {number} day - Ethiopian day
 * @returns {Date} Gregorian date
 */
export function ethiopianToGregorian(year, month, day) {
  try {
    // Validate inputs
    if (typeof year !== 'number' || isNaN(year) || year < 1 || year > 9999) {
      throw new Error('Invalid Ethiopian year. Must be a number between 1 and 9999');
    }
    if (typeof month !== 'number' || isNaN(month) || month < 1 || month > 13) {
      throw new Error('Invalid Ethiopian month. Must be 1-13');
    }
    if (typeof day !== 'number' || isNaN(day) || day < 1) {
      throw new Error('Invalid Ethiopian day. Must be a positive number');
    }
    
    const maxDay = getEthiopianMonthDays(month, year);
    if (day > maxDay) {
      throw new Error(`Invalid day for month ${month}. Must be 1-${maxDay}`);
    }

    const gregorian = jdnToGregorian(ethiopianToJdn(year, month, day));
    const gregDate = new Date(0);
    gregDate.setHours(0, 0, 0, 0);
    gregDate.setFullYear(gregorian.year, gregorian.month - 1, gregorian.day);

    if (isNaN(gregDate.getTime())) {
      throw new Error('Invalid date calculated');
    }
    
    return gregDate;
  } catch (error) {
    // Re-throw with more context
    if (error.message.includes('Invalid') || error.message.includes('Must be')) {
      throw error;
    }
    throw new Error(`Error converting Ethiopian to Gregorian: ${error.message}`);
  }
}

/**
 * Format Ethiopian date to ISO string (YYYY-MM-DD)
 * @param {number} year - Ethiopian year
 * @param {number} month - Ethiopian month (1-13)
 * @param {number} day - Ethiopian day
 * @returns {string} ISO formatted date string
 */
export function formatEthiopianDateISO(year, month, day) {
  const monthStr = String(month).padStart(2, '0');
  const dayStr = String(day).padStart(2, '0');
  return `${year}-${monthStr}-${dayStr}`;
}

/**
 * Parse Ethiopian date from ISO string (YYYY-MM-DD)
 * @param {string} dateString - ISO formatted Ethiopian date
 * @returns {Object} { year, month, day }
 */
export function parseEthiopianDateISO(dateString) {
  if (!dateString || typeof dateString !== 'string') {
    return null;
  }
  
  const parts = dateString.split('-');
  if (parts.length !== 3) {
    return null;
  }
  
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  
  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    return null;
  }

  if (year < 1 || month < 1 || month > 13 || day < 1 || day > getEthiopianMonthDays(month, year)) {
    return null;
  }
  
  return { year, month, day };
}

/**
 * Format Ethiopian date for display (e.g., "6 Tir 2016")
 * @param {number} year - Ethiopian year
 * @param {number} month - Ethiopian month (1-13)
 * @param {number} day - Ethiopian day
 * @returns {string} Formatted date string
 */
export function formatEthiopianDateDisplay(year, month, day) {
  const monthName = ETHIOPIAN_MONTHS[month - 1] || '';
  return `${day} ${monthName} ${year}`;
}

/**
 * Get Ethiopian month name
 * @param {number} month - Month number (1-13)
 * @returns {string} Month name
 */
export function getEthiopianMonthName(month) {
  return ETHIOPIAN_MONTHS[month - 1] || '';
}

/**
 * Get Ethiopian month name in Amharic script
 * @param {number} month - Month number (1-13)
 * @returns {string} Month name in Amharic
 */
export function getEthiopianMonthNameAmharic(month) {
  return ETHIOPIAN_MONTHS_AMHARIC[month - 1] || '';
}

/**
 * Convert Ethiopian date string to Gregorian date string (for API calls)
 * @param {string} ethiopianDate - Ethiopian date in YYYY-MM-DD format
 * @returns {string} Gregorian date in YYYY-MM-DD format
 */
export function ethiopianToGregorianString(ethiopianDate) {
  if (!ethiopianDate) return null;
  
  const parsed = parseEthiopianDateISO(ethiopianDate);
  if (!parsed) return null;
  
  const gregDate = ethiopianToGregorian(parsed.year, parsed.month, parsed.day);
  return `${gregDate.getFullYear()}-${String(gregDate.getMonth() + 1).padStart(2, '0')}-${String(gregDate.getDate()).padStart(2, '0')}`;
}

/**
 * Convert Gregorian date string to Ethiopian date string
 * @param {string} gregorianDate - Gregorian date in YYYY-MM-DD format
 * @returns {string} Ethiopian date in YYYY-MM-DD format
 */
export function gregorianToEthiopianString(gregorianDate) {
  if (!gregorianDate) return null;
  
  try {
    const ethDate = gregorianToEthiopian(new Date(gregorianDate));
    return formatEthiopianDateISO(ethDate.year, ethDate.month, ethDate.day);
  } catch (error) {
    return null;
  }
}


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ethiopianToGregorian,
  ethiopianToGregorianString,
  formatEthiopianDateISO,
  getEthiopianMonthDays,
  gregorianToEthiopianString,
} from './ethiopianDate.js';

const toGregorianString = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

test('converts Ethiopian New Year across September 11 and September 12', () => {
  assert.equal(ethiopianToGregorianString('2015-01-01'), '2022-09-11');
  assert.equal(ethiopianToGregorianString('2016-01-01'), '2023-09-12');
  assert.equal(gregorianToEthiopianString('2022-09-11'), '2015-01-01');
  assert.equal(gregorianToEthiopianString('2023-09-12'), '2016-01-01');
});

test('handles Ethiopian leap years and Pagume limits', () => {
  assert.equal(getEthiopianMonthDays(13, 2015), 6);
  assert.equal(getEthiopianMonthDays(13, 2016), 5);
  assert.equal(ethiopianToGregorianString('2015-13-06'), '2023-09-11');
  assert.equal(ethiopianToGregorianString('2016-13-05'), '2024-09-10');
  assert.equal(ethiopianToGregorianString('2016-13-06'), null);
});

test('round-trips Ethiopian dates', () => {
  for (const date of ['2015-13-06', '2016-01-01', '2016-13-05', '2017-04-12']) {
    const gregorian = ethiopianToGregorianString(date);
    assert.equal(gregorianToEthiopianString(gregorian), date);
  }
});

test('formats Gregorian dates without a timezone day shift', () => {
  assert.equal(ethiopianToGregorianString('2016-01-01'), '2023-09-12');
  assert.equal(toGregorianString(ethiopianToGregorian(2016, 1, 1)), '2023-09-12');
});

test('converts Meskerem 1 through 30 consecutively', () => {
  const start = ethiopianToGregorian(2016, 1, 1);
  for (let day = 1; day <= 30; day++) {
    assert.equal(
      ethiopianToGregorianString(formatEthiopianDateISO(2016, 1, day)),
      toGregorianString(new Date(start.getFullYear(), start.getMonth(), start.getDate() + day - 1)),
    );
  }
  assert.equal(ethiopianToGregorianString('2016-01-30'), '2023-10-11');
});
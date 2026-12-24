import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import React, { useState } from 'react';
import { ethiopianBusinessDay, ethiopianDayLabel } from '../utils/businessDate';
import EthiopianDatePicker from './EthiopianDatePicker';

/**
 * Choose Today, Yesterday or another day.
 * value and onChange use an Ethiopian calendar day (YYYY-MM-DD); '' means today.
 */
const DayChoice = ({ value, onChange, title, sentence }) => {
  const [choice, setChoice] = useState(value ? 'other' : 'today');

  const handleChoice = (event, next) => {
    if (!next) return;
    setChoice(next);
    if (next === 'today') onChange('');
    else onChange(ethiopianBusinessDay(next === 'yesterday' ? 1 : 2));
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <ToggleButtonGroup exclusive color="primary" value={choice} onChange={handleChoice} aria-label={title}>
        <ToggleButton value="today">Today</ToggleButton>
        <ToggleButton value="yesterday">Yesterday</ToggleButton>
        <ToggleButton value="other">Other day</ToggleButton>
      </ToggleButtonGroup>
      {choice === 'other' && (
        <EthiopianDatePicker label="Date" value={value} onChange={(e) => onChange(e.target.value)} sx={{ mt: 2 }} />
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {sentence} {ethiopianDayLabel(value || ethiopianBusinessDay())} EC
      </Typography>
    </Box>
  );
};

export default DayChoice;

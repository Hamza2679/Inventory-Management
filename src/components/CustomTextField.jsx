import React from 'react';
import { TextField } from '@mui/material';

const CustomTextField = ({
  controller,
  labelText,
  prefixIcon: PrefixIcon,
  suffixIcon: SuffixIcon,
  ...props
}) => {
  return (
    <TextField
      {...props}
      label={labelText}
      fullWidth
      InputProps={{
        startAdornment: PrefixIcon ? <PrefixIcon sx={{ mr: 1, color: 'text.secondary' }} /> : null,
        endAdornment: SuffixIcon || null,
      }}
    />
  );
};

export default CustomTextField;


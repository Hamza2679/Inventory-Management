import React from 'react';
import { SvgIcon } from '@mui/material';

const InventoryIcon = (props) => {
  return (
    <SvgIcon {...props} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="30" fill="currentColor" opacity="0.1"/>
      {/* Interlocking curved arrows forming an S shape */}
      <path d="M 18 20 Q 24 16, 32 20 Q 40 24, 32 28 Q 24 32, 18 28" 
            stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M 46 28 Q 40 32, 32 28 Q 24 24, 32 20 Q 40 16, 46 20" 
            stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M 18 36 Q 24 32, 32 36 Q 40 40, 32 44 Q 24 48, 18 44" 
            stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M 46 44 Q 40 48, 32 44 Q 24 40, 32 36 Q 40 32, 46 36" 
            stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </SvgIcon>
  );
};

export default InventoryIcon;


import React from 'react';
import { useMediaQuery, useTheme } from '@mui/material';

export const ResponsiveLayout = ({ mobile, tablet, desktop }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  if (isMobile) {
    return mobile;
  }
  if (isTablet && tablet) {
    return tablet;
  }
  return desktop || mobile;
};

export const isMobile = (theme) => {
  return theme.breakpoints.down('sm');
};

export default ResponsiveLayout;


import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory2';

const Splash = () => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        gap: 3,
        backgroundColor: '#ffffff',
      }}
    >
      <Box
        sx={{
          p: 3,
          borderRadius: 3,
          backgroundColor: 'primary.main',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <InventoryIcon sx={{ fontSize: 60 }} />
      </Box>
      <Typography variant="h5" fontWeight="bold" color="primary">
        Inventory Management
      </Typography>
      <CircularProgress size={40} />
    </Box>
  );
};

export default Splash;


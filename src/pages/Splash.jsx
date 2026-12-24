import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory2';
import { useServerStarting } from '../utils/serverStatus';

const Splash = () => {
  const serverStarting = useServerStarting();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        gap: 3,
        backgroundColor: 'background.default',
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
      {serverStarting && (
        <Typography color="text.secondary" textAlign="center" sx={{ px: 2 }}>
          Server is starting, please wait. This can take up to two minutes.
        </Typography>
      )}
    </Box>
  );
};

export default Splash;


import React from 'react';
import {
  Dialog,
  DialogContent,
  IconButton,
  Box,
  Typography,
  CircularProgress,
} from '@mui/material';
import { Close } from '@mui/icons-material';

const ImageModal = ({ open, onClose, imageUrl, productName = null }) => {
  const [imageLoading, setImageLoading] = React.useState(true);
  const [imageError, setImageError] = React.useState(false);

  React.useEffect(() => {
    if (open && imageUrl) {
      setImageLoading(true);
      setImageError(false);
    }
  }, [open, imageUrl]);

  if (!imageUrl) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: 'rgba(0, 0, 0, 0.9)',
          color: 'white',
        },
      }}
    >
      <DialogContent sx={{ position: 'relative', p: 2 }}>
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'white',
            bgcolor: 'rgba(255, 255, 255, 0.1)',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.2)',
            },
            zIndex: 1,
          }}
        >
          <Close />
        </IconButton>
        
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '400px',
            position: 'relative',
          }}
        >
          {imageLoading && (
            <CircularProgress sx={{ color: 'white', mb: 2 }} />
          )}
          {imageError ? (
            <Typography variant="body1" color="error">
              Failed to load image
            </Typography>
          ) : (
            <Box
              component="img"
              src={imageUrl}
              alt={productName || 'Product image'}
              onLoad={() => setImageLoading(false)}
              onError={() => {
                setImageLoading(false);
                setImageError(true);
              }}
              sx={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                display: imageLoading ? 'none' : 'block',
                borderRadius: 1,
              }}
            />
          )}
        </Box>
        
        {productName && !imageError && (
          <Typography
            variant="h6"
            sx={{
              textAlign: 'center',
              mt: 2,
              color: 'white',
            }}
          >
            {productName}
          </Typography>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImageModal;


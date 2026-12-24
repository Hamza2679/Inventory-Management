import { PhotoCamera, Upload } from '@mui/icons-material';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import React, { useRef, useState } from 'react';
import { prepareImage, readAsDataUrl } from '../utils/imageFile';
import WebcamDialog from './WebcamDialog';

// Phones and tablets open their own camera app; computers use the webcam window
const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

/**
 * Choose a picture: take a photo or upload one.
 * onChange(file, previewUrl) receives a picture that is ready to upload.
 */
const ImagePicker = ({ label, preview, onChange, onError }) => {
  const cameraInput = useRef(null);
  const uploadInput = useRef(null);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const [preparing, setPreparing] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setPreparing(true);
    try {
      const ready = await prepareImage(file);
      onChange(ready, await readAsDataUrl(ready));
    } catch (error) {
      onError(error.message);
    } finally {
      setPreparing(false);
    }
  };

  const handleInput = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // so the same picture can be chosen again
    handleFile(file);
  };

  const handleTakePhoto = () => {
    if (!isTouchDevice() && navigator.mediaDevices?.getUserMedia) setWebcamOpen(true);
    else cameraInput.current.click();
  };

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{label}</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button variant="outlined" startIcon={<PhotoCamera />} onClick={handleTakePhoto} disabled={preparing}>
          Take photo
        </Button>
        <Button variant="outlined" startIcon={<Upload />} onClick={() => uploadInput.current.click()} disabled={preparing}>
          Upload
        </Button>
        {preparing && <CircularProgress size={24} sx={{ alignSelf: 'center' }} />}
      </Box>
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={handleInput} />
      <input ref={uploadInput} type="file" accept="image/*" hidden onChange={handleInput} />
      {preview && (
        <Box
          component="img"
          src={preview}
          alt="Preview"
          sx={{ display: 'block', mt: 2, maxWidth: '100%', width: 200, maxHeight: 200, objectFit: 'contain' }}
        />
      )}
      {webcamOpen && (
        <WebcamDialog
          onClose={() => setWebcamOpen(false)}
          onPhoto={(file) => {
            setWebcamOpen(false);
            handleFile(file);
          }}
        />
      )}
    </Box>
  );
};

export default ImagePicker;

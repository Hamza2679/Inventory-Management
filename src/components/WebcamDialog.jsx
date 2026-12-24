import { PhotoCamera } from '@mui/icons-material';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import { toJpegFile } from '../utils/imageFile';

const PROBLEMS = {
  NotAllowedError: 'The camera is blocked. Please allow the camera for this site in your browser, then try again.',
  NotFoundError: 'No camera was found on this computer. Please use Upload.',
  NotReadableError: 'Another program is using the camera. Please close it and try again.',
};

/** Take a photo with the computer's camera. */
const WebcamDialog = ({ onPhoto, onClose }) => {
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1600 } }, audio: false })
      .then((result) => {
        stream = result;
        if (closed) stop();
        else videoRef.current.srcObject = stream;
      })
      .catch((err) => !closed && setError(PROBLEMS[err.name] || 'The camera could not be opened. Please use Upload.'));
    return () => {
      closed = true;
      stop(); // turns the camera light off
    };
  }, []);

  const handleTake = async () => {
    try {
      const video = videoRef.current;
      onPhoto(await toJpegFile(video, video.videoWidth, video.videoHeight, `photo-${Date.now()}.jpg`));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Take photo</DialogTitle>
      <DialogContent>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            sx={{ width: '100%', minHeight: 200, bgcolor: 'black', borderRadius: 1, display: 'block' }}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" startIcon={<PhotoCamera />} onClick={handleTake} disabled={!ready || !!error}>
          Take photo
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default WebcamDialog;

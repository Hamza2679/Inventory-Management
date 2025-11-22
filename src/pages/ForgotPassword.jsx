import { ArrowBack, Email, Inventory2, Send } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Fade,
  InputAdornment,
  TextField,
  Typography,
  Zoom,
} from '@mui/material';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiService from '../services/api';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [backendMessage, setBackendMessage] = useState('');
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setResetToken('');
    setResetUrl('');
    setBackendMessage('');

    // Validation
    if (!email || !email.trim()) {
      setError('Email is required');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.forgotPassword(email.trim().toLowerCase());
      setSuccess(true);
      
      // Extract backend message from response
      const message = response.message || response.msg || response.data?.message || '';
      setBackendMessage(message);
      
      // In dev mode, the API returns the token
      if (response.resetToken) {
        setResetToken(response.resetToken);
        setResetUrl(response.resetUrl || `/reset-password?token=${response.resetToken}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to send password reset email. Please try again.');
      setBackendMessage('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 25%, #06b6d4 50%, #0ea5e9 75%, #0284c7 100%)',
        backgroundSize: '400% 400%',
        animation: mounted ? 'gradientShift 15s ease infinite' : 'none',
        '@keyframes gradientShift': {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        p: 2,
      }}
    >
      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1 }}>
        <Fade in={mounted} timeout={800}>
          <Zoom in={mounted} timeout={600}>
            <Card
              elevation={0}
              sx={{
                p: { xs: 4, md: 6 },
                borderRadius: 4,
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                position: 'relative',
                overflow: 'hidden',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '4px',
                  background: 'linear-gradient(90deg, #0cc7e8, #0891b2, #06b6d4, #0ea5e9, #0284c7)',
                  backgroundSize: '200% 100%',
                  animation: mounted ? 'shimmer 3s linear infinite' : 'none',
                  '@keyframes shimmer': {
                    '0%': { backgroundPosition: '0% 0%' },
                    '100%': { backgroundPosition: '200% 0%' },
                  },
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <Zoom in={mounted} timeout={800} style={{ transitionDelay: '200ms' }}>
                  <Box
                    sx={{
                      p: 3,
                      borderRadius: 3,
                      background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 8px 24px rgba(12, 199, 232, 0.4)',
                    }}
                  >
                    <Inventory2 sx={{ fontSize: { xs: 50, md: 60 } }} />
                  </Box>
                </Zoom>

                <Fade in={mounted} timeout={1000} style={{ transitionDelay: '400ms' }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography 
                      variant="h4" 
                      fontWeight="bold" 
                      sx={{
                        background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        mb: 1,
                      }}
                    >
                      Forgot Password?
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Enter your email address and we'll send you a password reset link
                    </Typography>
                  </Box>
                </Fade>

                {error && (
                  <Fade in={!!error}>
                    <Alert 
                      severity="error" 
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                      }}
                      onClose={() => setError('')}
                    >
                      {error}
                    </Alert>
                  </Fade>
                )}

                {success && (
                  <Fade in={success}>
                    <Alert 
                      severity="success" 
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                      }}
                    >
                      <Typography variant="body1" fontWeight="bold" gutterBottom>
                        Password reset link sent!
                      </Typography>
                      
                      {/* Display backend message if available */}
                      {backendMessage && (
                        <Typography variant="body2" sx={{ mb: 1, fontWeight: 'medium' }}>
                          {backendMessage}
                        </Typography>
                      )}
                      
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        A password reset link has been sent to <strong>{email}</strong> if an account with that email exists.
                      </Typography>
                      
                      <Box sx={{ mt: 2, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
                        <Typography variant="body2" fontWeight="bold" gutterBottom>
                          📧 Didn't receive the email?
                        </Typography>
                        <Typography variant="body2" component="div" sx={{ fontSize: '0.875rem' }}>
                          <Box component="ul" sx={{ m: 0, pl: 2 }}>
                            <li>Check your <strong>spam or junk folder</strong></li>
                            <li>Wait a few minutes - emails can take up to 5 minutes to arrive</li>
                            <li>Verify you entered the correct email address: <strong>{email}</strong></li>
                            <li>Make sure your email service isn't blocking messages from this domain</li>
                          </Box>
                        </Typography>
                      </Box>
                      
                      {resetToken && import.meta.env.DEV && (
                        <Box
                          sx={{
                            mt: 2,
                            p: 2,
                            bgcolor: 'background.default',
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            <strong>Dev Mode:</strong> Reset token (for testing):
                          </Typography>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              fontFamily: 'monospace',
                              wordBreak: 'break-all',
                              mb: 1,
                            }}
                          >
                            {resetToken}
                          </Typography>
                          <Button
                            variant="outlined"
                            size="small"
                            fullWidth
                            onClick={() => {
                              navigate(resetUrl || `/reset-password?token=${resetToken}`);
                            }}
                            sx={{ mt: 1 }}
                          >
                            Go to Reset Password Page
                          </Button>
                        </Box>
                      )}
                    </Alert>
                  </Fade>
                )}

                {!success && (
                  <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                    <Fade in={mounted} timeout={1200} style={{ transitionDelay: '600ms' }}>
                      <TextField
                        fullWidth
                        label="Email Address"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError('');
                        }}
                        required
                        disabled={loading}
                        error={!!error}
                        InputLabelProps={{
                          shrink: true,
                          sx: { 
                            backgroundColor: 'white',
                            px: 1,
                            ml: -1,
                          },
                        }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Email sx={{ color: 'primary.main' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{ 
                          mb: 3,
                        }}
                      />
                    </Fade>

                    <Fade in={mounted} timeout={1400} style={{ transitionDelay: '800ms' }}>
                      <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Send />}
                        sx={{ 
                          mb: 2, 
                          height: 56,
                          background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                          boxShadow: '0 4px 15px rgba(12, 199, 232, 0.4)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, #0891b2 0%, #0cc7e8 100%)',
                            boxShadow: '0 6px 20px rgba(12, 199, 232, 0.6)',
                            transform: 'translateY(-2px)',
                          },
                          transition: 'all 0.3s ease',
                        }}
                      >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                      </Button>
                    </Fade>
                  </Box>
                )}

                <Fade in={mounted} timeout={1600} style={{ transitionDelay: '1000ms' }}>
                  <Button
                    component={Link}
                    to="/login"
                    startIcon={<ArrowBack />}
                    sx={{
                      color: 'primary.main',
                      textTransform: 'none',
                    }}
                  >
                    Back to Login
                  </Button>
                </Fade>
              </Box>
            </Card>
          </Zoom>
        </Fade>
      </Container>
    </Box>
  );
};

export default ForgotPassword;


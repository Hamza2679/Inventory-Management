import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  InputAdornment,
  IconButton,
  Alert,
  Container,
  Fade,
  Zoom,
  CircularProgress,
} from '@mui/material';
import { 
  Lock, 
  Inventory2, 
  ArrowBack, 
  Visibility, 
  VisibilityOff,
  CheckCircle 
} from '@mui/icons-material';
import apiService from '../services/api';

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!token) {
      setError('Invalid or missing reset token. Please request a new password reset.');
    }
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const validatePassword = (password) => {
    if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Invalid or missing reset token. Please request a new password reset.');
      return;
    }

    // Validation
    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await apiService.resetPassword(token, formData.password);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login', { 
          replace: true,
          state: { message: 'Password reset successful! Please login with your new password.' }
        });
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to reset password. The token may be invalid or expired.');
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
                      Reset Password
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Enter your new password below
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
                      icon={<CheckCircle />}
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                      }}
                    >
                      <Typography variant="body1" fontWeight="bold" gutterBottom>
                        Password reset successful!
                      </Typography>
                      <Typography variant="body2">
                        Redirecting to login page...
                      </Typography>
                    </Alert>
                  </Fade>
                )}

                {!success && (
                  <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                    <Fade in={mounted} timeout={1200} style={{ transitionDelay: '600ms' }}>
                      <TextField
                        fullWidth
                        label="New Password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={handleChange}
                        required
                        disabled={loading || !token}
                        error={!!error && formData.password.length < 6}
                        helperText={formData.password.length > 0 && formData.password.length < 6 ? 'Minimum 6 characters' : ''}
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
                              <Lock sx={{ color: 'primary.main' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                                aria-label="toggle password visibility"
                              >
                                {showPassword ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{ 
                          mb: 2.5,
                        }}
                      />
                    </Fade>

                    <Fade in={mounted} timeout={1400} style={{ transitionDelay: '800ms' }}>
                      <TextField
                        fullWidth
                        label="Confirm New Password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        disabled={loading || !token}
                        error={!!error && formData.password !== formData.confirmPassword && formData.confirmPassword.length > 0}
                        helperText={formData.confirmPassword.length > 0 && formData.password !== formData.confirmPassword ? 'Passwords do not match' : ''}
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
                              <Lock sx={{ color: 'primary.main' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                edge="end"
                                aria-label="toggle password visibility"
                              >
                                {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{ 
                          mb: 3,
                        }}
                      />
                    </Fade>

                    <Fade in={mounted} timeout={1600} style={{ transitionDelay: '1000ms' }}>
                      <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        disabled={loading || !token}
                        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CheckCircle />}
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
                        {loading ? 'Resetting Password...' : 'Reset Password'}
                      </Button>
                    </Fade>
                  </Box>
                )}

                <Fade in={mounted} timeout={1800} style={{ transitionDelay: '1200ms' }}>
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

export default ResetPassword;


import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  IconButton,
  InputAdornment,
  Alert,
  Container,
  Grid,
  CircularProgress,
  Fade,
  Zoom,
  Divider,
} from '@mui/material';
import { 
  Email, 
  Lock, 
  Visibility, 
  VisibilityOff, 
  Inventory2, 
  Business,
  Person,
  Phone,
  LocationOn,
  ArrowForward,
  CheckCircle,
} from '@mui/icons-material';
import apiService from '../services/api';
import { checkAuthStatus } from '../store/slices/authSlice';
import PasswordInput from '../components/PasswordInput';
import { validatePassword } from '../utils/passwordValidator';

const RegisterBusiness = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading: authLoading, isAuthenticated } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    business_name: '',
    business_address: '',
    business_phone: '',
    business_email: '',
    owner_name: '',
    owner_email: '',
    owner_password: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    // Validation
    if (!formData.business_name || formData.business_name.trim().length < 2) {
      setErrorMessage('Business name is required (min 2 characters)');
      setIsLoading(false);
      return;
    }
    if (!formData.business_address || formData.business_address.trim().length < 5) {
      setErrorMessage('Business address is required (min 5 characters)');
      setIsLoading(false);
      return;
    }
    if (!formData.business_phone || formData.business_phone.trim().length < 10) {
      setErrorMessage('Business phone is required (min 10 characters)');
      setIsLoading(false);
      return;
    }
    if (!formData.business_email || !formData.business_email.includes('@')) {
      setErrorMessage('Valid business email is required');
      setIsLoading(false);
      return;
    }
    if (!formData.owner_name || formData.owner_name.trim().length < 2) {
      setErrorMessage('Owner name is required (min 2 characters)');
      setIsLoading(false);
      return;
    }
    if (!formData.owner_email || !formData.owner_email.includes('@')) {
      setErrorMessage('Valid owner email is required');
      setIsLoading(false);
      return;
    }
    // Validate password with new requirements
    const passwordValidation = validatePassword(formData.owner_password);
    if (!passwordValidation.valid) {
      setErrorMessage(passwordValidation.errors[0]);
      setIsLoading(false);
      return;
    }

    try {
      const businessData = {
        business_name: formData.business_name.trim(),
        business_address: formData.business_address.trim(),
        business_phone: formData.business_phone.trim(),
        business_email: formData.business_email.trim().toLowerCase(),
        owner_name: formData.owner_name.trim(),
        owner_email: formData.owner_email.trim().toLowerCase(),
        owner_password: formData.owner_password,
      };

      const response = await apiService.registerBusiness(businessData);
      
      // After successful registration, check auth status to update Redux state
      await dispatch(checkAuthStatus());
      
      // Navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(err?.message || 'Registration failed. Please try again.');
      setIsLoading(false);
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
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          animation: mounted ? 'pulse 8s ease-in-out infinite' : 'none',
          '@keyframes pulse': {
            '0%, 100%': { opacity: 0.5 },
            '50%': { opacity: 0.8 },
          },
        },
        p: 2,
      }}
    >
      {/* Animated background shapes */}
      <Box
        sx={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          zIndex: 0,
        }}
      >
        {[...Array(6)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: { xs: 80, md: 150 },
              height: { xs: 80, md: 150 },
              borderRadius: '50%',
              background: `rgba(255, 255, 255, ${0.03 + i * 0.015})`,
              top: `${15 + i * 12}%`,
              left: `${8 + i * 15}%`,
              animation: mounted ? `float ${7 + i * 2}s ease-in-out infinite` : 'none',
              animationDelay: `${i * 0.4}s`,
              '@keyframes float': {
                '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
                '50%': { transform: `translateY(-${15 + i * 8}px) rotate(${180 + i * 25}deg)` },
              },
            }}
          />
        ))}
      </Box>

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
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
                maxHeight: '90vh',
                overflowY: 'auto',
                '&::-webkit-scrollbar': {
                  width: '8px',
                },
                '&::-webkit-scrollbar-track': {
                  background: 'rgba(0, 0, 0, 0.05)',
                  borderRadius: '4px',
                },
                '&::-webkit-scrollbar-thumb': {
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: '4px',
                },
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
                      transform: mounted ? 'scale(1)' : 'scale(0.8)',
                      transition: 'transform 0.5s ease',
                      '&:hover': {
                        transform: 'scale(1.05) rotate(5deg)',
                        transition: 'transform 0.3s ease',
                      },
                    }}
                  >
                    <Business sx={{ fontSize: { xs: 50, md: 60 } }} />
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
                      Create Your Business Account
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Register your business and start managing your inventory
                    </Typography>
                  </Box>
                </Fade>

                {errorMessage && (
                  <Fade in={!!errorMessage}>
                    <Alert 
                      severity="error" 
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                        boxShadow: '0 4px 12px rgba(211, 47, 47, 0.2)',
                      }}
                    >
                      {errorMessage}
                    </Alert>
                  </Fade>
                )}

                <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                  <Fade in={mounted} timeout={1200} style={{ transitionDelay: '600ms' }}>
                    <Box
                      sx={{
                        mb: 3,
                        p: 2.5,
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, rgba(12, 199, 232, 0.08) 0%, rgba(8, 145, 178, 0.08) 100%)',
                        border: '1px solid rgba(12, 199, 232, 0.2)',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Business sx={{ color: 'primary.main' }} />
                        <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          Business Information
                        </Typography>
                      </Box>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Business Name *"
                            name="business_name"
                            value={formData.business_name}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && !formData.business_name}
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
                              },
                            }}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Business sx={{ color: 'primary.main' }} />
                                </InputAdornment>
                              ),
                            }}
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Business Email *"
                            name="business_email"
                            type="email"
                            value={formData.business_email}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && (!formData.business_email || !formData.business_email.includes('@'))}
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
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
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Business Address *"
                            name="business_address"
                            value={formData.business_address}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && !formData.business_address}
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
                              },
                            }}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <LocationOn sx={{ color: 'primary.main' }} />
                                </InputAdornment>
                              ),
                            }}
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Business Phone *"
                            name="business_phone"
                            type="tel"
                            value={formData.business_phone}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && !formData.business_phone}
                            placeholder="+1234567890"
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
                              },
                            }}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Phone sx={{ color: 'primary.main' }} />
                                </InputAdornment>
                              ),
                            }}
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Box>
                  </Fade>

                  <Fade in={mounted} timeout={1400} style={{ transitionDelay: '800ms' }}>
                    <Box
                      sx={{
                        mb: 3,
                        p: 2.5,
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, rgba(12, 199, 232, 0.08) 0%, rgba(8, 145, 178, 0.08) 100%)',
                        border: '1px solid rgba(12, 199, 232, 0.2)',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Person sx={{ color: 'primary.main' }} />
                        <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          Owner Information
                        </Typography>
                      </Box>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Owner Name *"
                            name="owner_name"
                            value={formData.owner_name}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && !formData.owner_name}
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
                              },
                            }}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Person sx={{ color: 'primary.main' }} />
                                </InputAdornment>
                              ),
                            }}
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>

                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Owner Email *"
                            name="owner_email"
                            type="email"
                            value={formData.owner_email}
                            onChange={handleChange}
                            required
                            error={!!errorMessage && (!formData.owner_email || !formData.owner_email.includes('@'))}
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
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
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>

                        <Grid item xs={12}>
                          <TextField
                            fullWidth
                            label="Password *"
                            name="owner_password"
                            type={showPassword ? 'text' : 'password'}
                            value={formData.owner_password}
                            onChange={handleChange}
                            required
                            inputProps={{ minLength: 6 }}
                            error={!!errorMessage && (!formData.owner_password || formData.owner_password.length < 6)}
                            helperText="Minimum 6 characters"
                            InputLabelProps={{
                              shrink: true,
                              sx: { 
                                backgroundColor: 'white',
                                px: 1,
                                ml: -1,
                                '&.Mui-focused': {
                                  color: 'primary.main',
                                },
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
                                    sx={{
                                      '&:hover': {
                                        backgroundColor: 'rgba(12, 199, 232, 0.1)',
                                      },
                                    }}
                                  >
                                    {showPassword ? <VisibilityOff /> : <Visibility />}
                                  </IconButton>
                                </InputAdornment>
                              ),
                            }}
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                                },
                              },
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Box>
                  </Fade>

                  <Fade in={mounted} timeout={1600} style={{ transitionDelay: '1000ms' }}>
                    <Button
                      type="submit"
                      fullWidth
                      variant="contained"
                      size="large"
                      disabled={isLoading || authLoading}
                      endIcon={!isLoading && <ArrowForward />}
                      startIcon={isLoading ? <CircularProgress size={20} color="inherit" /> : <CheckCircle />}
                      sx={{ 
                        mt: 2,
                        mb: 2, 
                        height: 56,
                        background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                        boxShadow: '0 4px 15px rgba(12, 199, 232, 0.4)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #0891b2 0%, #0cc7e8 100%)',
                          boxShadow: '0 6px 20px rgba(12, 199, 232, 0.6)',
                          transform: 'translateY(-2px)',
                        },
                        '&:active': {
                          transform: 'translateY(0)',
                        },
                        '&:disabled': {
                          background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                          opacity: 0.6,
                        },
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {isLoading ? 'Creating Account...' : 'Create Account'}
                    </Button>
                  </Fade>

                  <Fade in={mounted} timeout={1800} style={{ transitionDelay: '1200ms' }}>
                    <Box 
                      sx={{ 
                        textAlign: 'center', 
                        mt: 2,
                        p: 3,
                        borderRadius: 2,
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '2px solid rgba(12, 199, 232, 0.3)',
                        boxShadow: '0 4px 12px rgba(12, 199, 232, 0.1)',
                      }}
                    >
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          mb: 1.5,
                          fontWeight: 700,
                          color: '#0f172a',
                          fontSize: '1.1rem',
                        }}
                      >
                        Already have an account?
                      </Typography>
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          mb: 2,
                          lineHeight: 1.7,
                          color: '#334155',
                          fontSize: '0.95rem',
                        }}
                      >
                        Sign in to access your existing business account and manage your inventory. 
                        Log in with your email and password to continue tracking your products, sales, and reports.
                      </Typography>
                      <Link
                        to="/login"
                        style={{
                          color: '#ffffff',
                          textDecoration: 'none',
                          fontWeight: 'bold',
                          fontSize: '1rem',
                          transition: 'all 0.3s ease',
                          display: 'inline-block',
                          padding: '10px 28px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)',
                          border: 'none',
                          boxShadow: '0 4px 12px rgba(12, 199, 232, 0.3)',
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'linear-gradient(135deg, #0891b2 0%, #0cc7e8 100%)';
                          e.target.style.boxShadow = '0 6px 16px rgba(12, 199, 232, 0.4)';
                          e.target.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 100%)';
                          e.target.style.boxShadow = '0 4px 12px rgba(12, 199, 232, 0.3)';
                          e.target.style.transform = 'translateY(0)';
                        }}
                      >
                        Sign In →
                      </Link>
                    </Box>
                  </Fade>
                </Box>
              </Box>
            </Card>
          </Zoom>
        </Fade>
      </Container>
    </Box>
  );
};

export default RegisterBusiness;

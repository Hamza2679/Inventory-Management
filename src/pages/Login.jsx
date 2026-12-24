import { ArrowForward, Email, Inventory2, Lock, Visibility, VisibilityOff } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Fade,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
  Zoom,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearError, loginUser } from '../store/slices/authSlice';
import { getReturnPath } from '../utils/returnPath';
import { useServerStarting, wakeServer } from '../utils/serverStatus';

const Login = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error, isAuthenticated } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [mounted, setMounted] = useState(false);
  const [rateLimitCooldown, setRateLimitCooldown] = useState(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const serverStarting = useServerStarting();

  // Start waking the server while the person types
  useEffect(() => {
    wakeServer();
  }, []);

  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) {
      navigate(getReturnPath(location), { replace: true });
    }
    // Check for success message from password reset
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      // Clear the state to prevent showing message on refresh
      window.history.replaceState({}, document.title);
    }
  }, [isAuthenticated, navigate, location]);

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  // Handle rate limit cooldown countdown
  useEffect(() => {
    if (rateLimitCooldown && cooldownSeconds > 0) {
      const timer = setInterval(() => {
        setCooldownSeconds((prev) => {
          if (prev <= 1) {
            setRateLimitCooldown(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [rateLimitCooldown, cooldownSeconds]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
    dispatch(clearError());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    dispatch(clearError());

    // Validation
    if (!formData.email || !formData.email.trim()) {
      setErrorMessage('Email is required');
      return;
    }
    if (!formData.email.includes('@')) {
      setErrorMessage('Please enter a valid email address');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setErrorMessage('Password is required (minimum 6 characters)');
      return;
    }

    try {
      await dispatch(loginUser({ 
        email: formData.email.trim().toLowerCase(), 
        password: formData.password 
      })).unwrap();
    } catch (err) {
      // Handle error - err can be a string or an object with error details
      const errorObj = typeof err === 'string' ? { message: err } : err;
      const errorMessage = errorObj?.message || 'Login failed. Please check your credentials.';
      const isRateLimit = errorMessage.toLowerCase().includes('too many') || 
                         errorMessage.toLowerCase().includes('rate limit') ||
                         errorObj?.isRateLimit || 
                         errorObj?.status === 429;
      
      if (isRateLimit) {
        // Try to extract retry-after information
        const retryAfterSeconds = errorObj?.retryAfterSeconds || 
          (errorObj?.retryAfter ? parseInt(errorObj.retryAfter, 10) : null) ||
          60; // Default to 60 seconds if not provided
        
        setRateLimitCooldown(new Date(Date.now() + retryAfterSeconds * 1000));
        setCooldownSeconds(retryAfterSeconds);
        setErrorMessage(errorMessage || 'Too many login attempts. Please wait before trying again.');
      } else {
        setErrorMessage(errorMessage);
      }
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
        background: isDarkMode
          ? 'linear-gradient(135deg, #082f49 0%, #0f172a 40%, #164e63 70%, #0c4a6e 100%)'
          : 'linear-gradient(135deg, #0cc7e8 0%, #0891b2 25%, #06b6d4 50%, #0ea5e9 75%, #0284c7 100%)',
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
        {[...Array(5)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: { xs: 100, md: 200 },
              height: { xs: 100, md: 200 },
              borderRadius: '50%',
              background: `rgba(255, 255, 255, ${0.05 + i * 0.02})`,
              top: `${20 + i * 15}%`,
              left: `${10 + i * 20}%`,
              animation: mounted ? `float ${6 + i * 2}s ease-in-out infinite` : 'none',
              animationDelay: `${i * 0.5}s`,
              '@keyframes float': {
                '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
                '50%': { transform: `translateY(-${20 + i * 10}px) rotate(${180 + i * 30}deg)` },
              },
            }}
          />
        ))}
      </Box>

      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1 }}>
        <Fade in={mounted} timeout={800}>
          <Zoom in={mounted} timeout={600}>
            <Card
              elevation={0}
              sx={{
                p: { xs: 4, md: 6 },
                borderRadius: 4,
                backgroundColor: theme.palette.background.paper,
                backgroundImage: isDarkMode
                  ? 'linear-gradient(145deg, rgba(26, 26, 26, 0.98), rgba(15, 23, 42, 0.96))'
                  : 'linear-gradient(145deg, rgba(255, 255, 255, 0.98), rgba(248, 250, 252, 0.96))',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${theme.palette.primary.main}${isDarkMode ? '55' : '33'}`,
                boxShadow: isDarkMode
                  ? '0 18px 45px rgba(0, 0, 0, 0.5), 0 8px 24px rgba(12, 199, 232, 0.16)'
                  : '0 8px 32px 0 rgba(31, 38, 135, 0.28)',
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
                      transform: mounted ? 'scale(1)' : 'scale(0.8)',
                      transition: 'transform 0.5s ease',
                      '&:hover': {
                        transform: 'scale(1.05) rotate(5deg)',
                        transition: 'transform 0.3s ease',
                      },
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
                      Welcome Back
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Sign in to your inventory management system
                    </Typography>
                  </Box>
                </Fade>

                {successMessage && (
                  <Fade in={!!successMessage}>
                    <Alert 
                      severity="success" 
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                        boxShadow: '0 4px 12px rgba(46, 125, 50, 0.2)',
                        mb: 2,
                      }}
                      onClose={() => setSuccessMessage('')}
                    >
                      {successMessage}
                    </Alert>
                  </Fade>
                )}

                {serverStarting && (
                  <Alert severity="info" icon={<CircularProgress size={20} />} sx={{ width: '100%', borderRadius: 2 }}>
                    Server is starting, please wait. This can take up to two minutes.
                  </Alert>
                )}

                {(error || errorMessage) && (
                  <Fade in={!!(error || errorMessage)}>
                    <Alert 
                      severity="error" 
                      sx={{ 
                        width: '100%',
                        borderRadius: 2,
                        boxShadow: '0 4px 12px rgba(211, 47, 47, 0.2)',
                      }}
                    >
                      <Box>
                        <Typography variant="body2">
                          {errorMessage || (error && typeof error === 'object' ? error.message : error) || 'An error occurred'}
                        </Typography>
                        {cooldownSeconds > 0 && (
                          <Typography variant="body2" sx={{ mt: 1, fontWeight: 'bold' }}>
                            Please wait {cooldownSeconds} second{cooldownSeconds !== 1 ? 's' : ''} before trying again.
                          </Typography>
                        )}
                      </Box>
                    </Alert>
                  </Fade>
                )}

                <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                  <Fade in={mounted} timeout={1200} style={{ transitionDelay: '600ms' }}>
                    <TextField
                      fullWidth
                      label="Email Address"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      error={!!errorMessage && (!formData.email || !formData.email.includes('@'))}
                      helperText={errorMessage && !formData.email.includes('@') ? errorMessage : ''}
                      InputLabelProps={{
                        shrink: true,
                        sx: { 
                          backgroundColor: theme.palette.background.paper,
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
                        mb: 2.5,
                        '& .MuiOutlinedInput-root': {
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                          },
                        },
                      }}
                    />
                  </Fade>

                  <Fade in={mounted} timeout={1400} style={{ transitionDelay: '800ms' }}>
                    <TextField
                      fullWidth
                      label="Password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange}
                      required
                      inputProps={{ minLength: 6 }}
                      error={!!errorMessage && (!formData.password || formData.password.length < 6)}
                      helperText={errorMessage && formData.password.length < 6 ? errorMessage : 'Minimum 6 characters'}
                      InputLabelProps={{
                        shrink: true,
                        sx: { 
                          backgroundColor: theme.palette.background.paper,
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
                        mb: 3,
                        '& .MuiOutlinedInput-root': {
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 12px rgba(12, 199, 232, 0.15)',
                          },
                        },
                      }}
                    />
                  </Fade>

                  <Fade in={mounted} timeout={1600} style={{ transitionDelay: '1000ms' }}>
                    <Box sx={{ mb: 2 }}>
                      <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        disabled={isLoading || cooldownSeconds > 0}
                        startIcon={isLoading ? <CircularProgress size={20} color="inherit" /> : null}
                        endIcon={!isLoading && cooldownSeconds === 0 && <ArrowForward />}
                        sx={{ 
                          mb: 1.5, 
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
                          transition: 'all 0.3s ease',
                        }}
                      >
                        {isLoading ? 'Signing In...' : cooldownSeconds > 0 ? `Please wait ${cooldownSeconds}s...` : 'Sign In'}
                      </Button>
                      <Box sx={{ textAlign: 'right' }}>
                        <Link
                          to="/forgot-password"
                          style={{
                            color: '#0cc7e8',
                            textDecoration: 'none',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.textDecoration = 'underline';
                            e.target.style.color = '#0891b2';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.textDecoration = 'none';
                            e.target.style.color = '#0cc7e8';
                          }}
                        >
                          Forgot Password?
                        </Link>
                      </Box>
                    </Box>
                  </Fade>

                  <Fade in={mounted} timeout={1800} style={{ transitionDelay: '1200ms' }}>
                    <Box 
                      sx={{ 
                        textAlign: 'center', 
                        mb: 2,
                        p: 3,
                        borderRadius: 2,
                        backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.72)',
                        border: `1px solid ${theme.palette.primary.main}${isDarkMode ? '66' : '4d'}`,
                        boxShadow: isDarkMode
                          ? '0 8px 20px rgba(0, 0, 0, 0.25)'
                          : '0 4px 12px rgba(12, 199, 232, 0.1)',
                      }}
                    >
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          mb: 1.5,
                          fontWeight: 700,
                          color: 'text.primary',
                          fontSize: '1.1rem',
                        }}
                      >
                        Don&apos;t have an account yet?
                      </Typography>
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          mb: 2,
                          lineHeight: 1.7,
                          color: 'text.secondary',
                          fontSize: '0.95rem',
                        }}
                      >
                        Create a new business account to get started with inventory management. 
                        Register your business and owner details to begin tracking your products, sales, and expenses.
                      </Typography>
                      <Link
                        to="/register"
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
                        Create Account →
                      </Link>
                    </Box>
                  </Fade>

                  <Fade in={mounted} timeout={2000} style={{ transitionDelay: '1400ms' }}>
                    <Box
                      sx={{
                        p: 2.5,
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, rgba(12, 199, 232, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                        border: '1px solid rgba(12, 199, 232, 0.3)',
                      }}
                    >
                      <Typography variant="body2" textAlign="center" sx={{ fontWeight: 600, color: '#0891b2', mb: 1 }}>
                        Demo Credentials:
                      </Typography>
                      <Typography variant="body2" textAlign="center" sx={{ color: 'text.secondary', lineHeight: 1.8 }}>
                        <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>Email:</Box>{' '}
                        <Box component="span" sx={{ color: 'primary.light', fontWeight: 600 }}>admin@example.com</Box>
                        <br />
                        <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>Password:</Box>{' '}
                        <Box component="span" sx={{ color: 'primary.light', fontWeight: 600 }}>Admin@123</Box>
                      </Typography>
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

export default Login;

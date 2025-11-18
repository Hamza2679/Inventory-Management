import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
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
} from '@mui/material';
import { Email, Lock, Visibility, VisibilityOff, Inventory2 } from '@mui/icons-material';
import { loginUser, clearError } from '../store/slices/authSlice';

const schema = yup.object({
  email: yup.string().email('Please enter a valid email').required('Please enter your email'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .required('Please enter your password'),
});

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error, isAuthenticated } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const onSubmit = async (data) => {
    dispatch(loginUser({ email: data.email.trim(), password: data.password }));
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: (theme) =>
          theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #121212 0%, #1A1A1A 50%, rgba(12, 199, 232, 0.1) 100%)'
            : 'linear-gradient(135deg, #ffffff 0%, rgba(12, 199, 232, 0.05) 50%, rgba(12, 199, 232, 0.1) 100%)',
        p: 2,
      }}
    >
      <Container maxWidth="sm">
        <Card
          elevation={8}
          sx={{
            p: 5,
            borderRadius: 3,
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
            <Box
              sx={{
                p: 2.5,
                borderRadius: 2.5,
                backgroundColor: 'primary.main',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Inventory2 sx={{ fontSize: 60 }} />
            </Box>

            <Typography variant="h4" fontWeight="bold" textAlign="center">
              Welcome Back
            </Typography>
            <Typography variant="body1" color="text.secondary" textAlign="center">
              Sign in to your inventory management system
            </Typography>

            {error && (
              <Alert severity="error" sx={{ width: '100%' }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ width: '100%' }}>
              <TextField
                {...register('email')}
                fullWidth
                label="Email"
                type="email"
                error={!!errors.email}
                helperText={errors.email?.message}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Email color="action" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2.5 }}
              />

              <TextField
                {...register('password')}
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                error={!!errors.password}
                helperText={errors.password?.message}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock color="action" />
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
                sx={{ mb: 3 }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={isLoading}
                sx={{ mb: 3, height: 56 }}
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Button>

              <Box
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  backgroundColor: (theme) =>
                    theme.palette.mode === 'dark' ? '#2A2A2A' : 'rgba(12, 199, 232, 0.1)',
                  border: (theme) =>
                    `1px solid ${theme.palette.mode === 'dark' ? '#404040' : 'rgba(12, 199, 232, 0.2)'}`,
                }}
              >
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  Demo Credentials:
                  <br />
                  Email: admin@example.com
                  <br />
                  Password: Admin@123
                </Typography>
              </Box>
            </Box>
          </Box>
        </Card>
      </Container>
    </Box>
  );
};

export default Login;


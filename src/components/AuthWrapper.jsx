import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuthStatus } from '../store/slices/authSlice';
import Splash from '../pages/Splash';
import Login from '../pages/Login';

const AuthWrapper = ({ children }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, user } = useSelector((state) => state.auth);
  const hasCheckedAuth = useRef(false);
  const checkPromiseRef = useRef(null);

  // Only check auth status once on mount (prevent StrictMode double-mounting)
  useEffect(() => {
    if (!hasCheckedAuth.current && !checkPromiseRef.current) {
      hasCheckedAuth.current = true;
      // Store the promise to prevent duplicate calls
      checkPromiseRef.current = dispatch(checkAuthStatus());
      checkPromiseRef.current.finally(() => {
        // Clear after a delay to allow remounting if needed
        setTimeout(() => {
          checkPromiseRef.current = null;
        }, 1000);
      });
    }
  }, [dispatch]);

  // Navigate to login only after loading is complete and user is not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
        navigate('/login', { replace: true });
    }
  }, [isLoading, isAuthenticated, navigate]);

  if (isLoading) {
    return <Splash />;
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return children;
};

export default AuthWrapper;


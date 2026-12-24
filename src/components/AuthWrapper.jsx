import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuthStatus } from '../store/slices/authSlice';
import Splash from '../pages/Splash';
import Login from '../pages/Login';

const AuthWrapper = ({ children }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isLoading, user } = useSelector((state) => state.auth);
  const hasCheckedAuth = useRef(false);
  const checkPromiseRef = useRef(null);
  const hasRedirected = useRef(false);

  // Check auth once on mount, and only while the user is not known yet, so that
  // moving between pages needs no extra request
  useEffect(() => {
    if (!user && !hasCheckedAuth.current && !checkPromiseRef.current) {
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

  // Navigate to login only after loading is complete and user is confirmed unauthenticated
  // Preserve the current route so user can return after login
  useEffect(() => {
    if (!isLoading && !isAuthenticated && !hasRedirected.current) {
      hasRedirected.current = true;
      // Preserve the current location so user can return after login
      navigate('/login', { 
        replace: true,
        state: { from: location.pathname + location.search }
      });
    }
  }, [isLoading, isAuthenticated, navigate, location]);

  if (isLoading) {
    return <Splash />;
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return children;
};

export default AuthWrapper;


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

  // Only check auth status once on mount
  useEffect(() => {
    if (!hasCheckedAuth.current) {
      hasCheckedAuth.current = true;
    dispatch(checkAuthStatus());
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


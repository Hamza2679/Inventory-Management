import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuthStatus } from './store/slices/authSlice';
import Splash from './pages/Splash';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Profile from './pages/Profile';
import AuthWrapper from './components/AuthWrapper';

const App = () => {
  const dispatch = useDispatch();
  const { isLoading, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(checkAuthStatus());
  }, [dispatch]);

  if (isLoading) {
    return <Splash />;
  }

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
      <Route
        path="/dashboard"
        element={
          <AuthWrapper>
            <Dashboard />
          </AuthWrapper>
        }
      />
      <Route
        path="/products"
        element={
          <AuthWrapper>
            <Products />
          </AuthWrapper>
        }
      />
      <Route
        path="/sales"
        element={
          <AuthWrapper>
            <Sales />
          </AuthWrapper>
        }
      />
      <Route
        path="/reports"
        element={
          <AuthWrapper>
            <Reports />
          </AuthWrapper>
        }
      />
      <Route
        path="/users"
        element={
          <AuthWrapper>
            <Users />
          </AuthWrapper>
        }
      />
      <Route
        path="/profile"
        element={
          <AuthWrapper>
            <Profile />
          </AuthWrapper>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

export default App;


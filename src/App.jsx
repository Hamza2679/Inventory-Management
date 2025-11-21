import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuthStatus } from './store/slices/authSlice';
import Splash from './pages/Splash';
import Login from './pages/Login';
import RegisterBusiness from './pages/RegisterBusiness';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import AddProduct from './pages/AddProduct';
import Sales from './pages/Sales';
import AddSale from './pages/AddSale';
import Stock from './pages/Stock';
import Categories from './pages/Categories';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Users from './pages/Users';
import AddUser from './pages/AddUser';
import Profile from './pages/Profile';
import Pricing from './pages/Pricing';
import AuthWrapper from './components/AuthWrapper';

const App = () => {
  const dispatch = useDispatch();
  const { isLoading, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    // Dispatch auth check in background (non-blocking)
    dispatch(checkAuthStatus()).catch((error) => {
      console.error('Auth check failed:', error);
      // Don't let errors block the app
    });
  }, [dispatch]);

  // Skip loading screen - go directly to dashboard
  // if (isLoading) {
  //   return <Splash />;
  // }

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
      <Route path="/register" element={!isAuthenticated ? <RegisterBusiness /> : <Navigate to="/dashboard" />} />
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
        path="/products/add"
        element={
          <AuthWrapper>
            <AddProduct />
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
        path="/sales/add"
        element={
          <AuthWrapper>
            <AddSale />
          </AuthWrapper>
        }
      />
      <Route
        path="/stock"
        element={
          <AuthWrapper>
            <Stock />
          </AuthWrapper>
        }
      />
      <Route
        path="/categories"
        element={
          <AuthWrapper>
            <Categories />
          </AuthWrapper>
        }
      />
      <Route
        path="/pricing"
        element={
          <AuthWrapper>
            <Pricing />
          </AuthWrapper>
        }
      />
      <Route
        path="/expenses"
        element={
          <AuthWrapper>
            <Expenses />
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
        path="/users/add"
        element={
          <AuthWrapper>
            <AddUser />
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


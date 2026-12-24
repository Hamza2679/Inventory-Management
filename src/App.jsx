import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthWrapper from './components/AuthWrapper';
import AddProduct from './pages/AddProduct';
import AddSale from './pages/AddSale';
import AddUser from './pages/AddUser';
import Categories from './pages/Categories';
import Credits from './pages/Credits/Credits';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import ForgotPassword from './pages/ForgotPassword';
import Login from './pages/Login';
import Pricing from './pages/Pricing';
import Products from './pages/Products';
import Profile from './pages/Profile';
import PurchaseTracker from './pages/PurchaseTracker/PurchaseTracker';
import RegisterBusiness from './pages/RegisterBusiness';
import Reports from './pages/Reports';
import ResetPassword from './pages/ResetPassword';
import Sales from './pages/Sales';
import Stock from './pages/Stock';
import Users from './pages/Users';
import { checkAuthStatus } from './store/slices/authSlice';
import { getReturnPath } from './utils/returnPath';

// Pages for people who are not signed in. Others go back to the page they were on.
const GuestOnly = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated } = useSelector((state) => state.auth);
  return isAuthenticated ? <Navigate to={getReturnPath(location)} replace /> : children;
};

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Dispatch auth check in background (non-blocking)
    dispatch(checkAuthStatus()).catch((error) => {
      if (import.meta.env.DEV) {
        console.error('Auth check failed:', error);
      }
      // Don't let errors block the app
    });
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
      <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterBusiness /></GuestOnly>} />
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
        path="/credits"
        element={
          <AuthWrapper>
            <Credits />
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
      <Route
        path="/purchase-tracker"
        element={
          <AuthWrapper>
            <PurchaseTracker />
          </AuthWrapper>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

export default App;


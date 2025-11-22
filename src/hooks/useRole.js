import { useSelector } from 'react-redux';
import { UserRole } from '../models/User';

/**
 * Custom hook for role-based access control
 * Returns role checking functions and current user role
 */
export const useRole = () => {
  const { user } = useSelector((state) => state.auth);
  
  const userRole = user?.role || UserRole.EMPLOYEE;
  
  const isOwner = userRole === UserRole.OWNER;
  const isAdmin = userRole === UserRole.ADMIN;
  const isEmployee = userRole === UserRole.EMPLOYEE;
  
  // Owner and Admin have same permissions (admin is owner's assistant)
  const isOwnerOrAdmin = isOwner || isAdmin;
  
  // Check if user has permission for a specific role
  const hasRole = (requiredRole) => {
    if (requiredRole === UserRole.OWNER) return isOwner;
    if (requiredRole === UserRole.ADMIN) return isOwnerOrAdmin;
    if (requiredRole === UserRole.EMPLOYEE) return true; // Everyone is at least employee
    return false;
  };
  
  // Check if user has any of the specified roles
  const hasAnyRole = (...roles) => {
    return roles.some(role => hasRole(role));
  };
  
  // Check if user has all of the specified roles (useful for future multi-role support)
  const hasAllRoles = (...roles) => {
    return roles.every(role => hasRole(role));
  };
  
  return {
    user,
    userRole,
    isOwner,
    isAdmin,
    isEmployee,
    isOwnerOrAdmin,
    hasRole,
    hasAnyRole,
    hasAllRoles,
  };
};

export default useRole;


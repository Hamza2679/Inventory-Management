import { Lock } from '@mui/icons-material';
import { Box, Card, CardContent, Typography } from '@mui/material';
import React from 'react';
import { useRole } from '../hooks/useRole';

/**
 * Component that restricts access based on user role
 * Shows access denied message if user doesn't have required role
 */
const RoleGuard = ({ 
  children, 
  requiredRole, 
  requiredRoles = null,
  fallback = null,
  showAccessDenied = true 
}) => {
  const { hasRole, hasAnyRole, userRole } = useRole();
  
  // Check if user has required role(s)
  let hasAccess = false;
  
  if (requiredRoles && Array.isArray(requiredRoles)) {
    // Check if user has any of the required roles
    hasAccess = hasAnyRole(...requiredRoles);
  } else if (requiredRole) {
    // Check if user has the specific required role
    hasAccess = hasRole(requiredRole);
  } else {
    // No role requirement, allow access
    hasAccess = true;
  }
  
  // If user has access, render children
  if (hasAccess) {
    return <>{children}</>;
  }
  
  // If custom fallback provided, render it
  if (fallback) {
    return <>{fallback}</>;
  }
  
  // If showAccessDenied is false, render nothing
  if (!showAccessDenied) {
    return null;
  }
  
  // Default: Show access denied message
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
      <Card sx={{ maxWidth: 500, textAlign: 'center', p: 3 }}>
        <CardContent>
          <Lock sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom fontWeight="bold">
            Access Denied
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            You don't have permission to access this page.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Required role: {requiredRoles ? requiredRoles.join(' or ') : requiredRole || 'N/A'}
            <br />
            Your role: {userRole}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default RoleGuard;


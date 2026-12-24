import {
  Add,
  Assessment,
  AttachMoney,
  Category,
  DarkMode,
  Dashboard as DashboardIcon,
  Delete,
  Edit,
  ExpandLess,
  ExpandMore,
  History,
  Inventory2,
  LocalShipping,
  LightMode,
  Logout,
  MenuBook,
  MoreHoriz,
  People,
  Person,
  PriceCheck,
  Receipt,
  ShoppingCart,
  Warehouse,
  Warning,
} from '@mui/icons-material';
import InventoryIcon from './InventoryIcon';
import {
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRole } from '../hooks/useRole';
import apiService from '../services/api';
import { logoutUser } from '../store/slices/authSlice';
import { toggleTheme } from '../store/slices/themeSlice';

const drawerWidth = 240;

const DashboardLayout = ({ children }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  const { user } = useSelector((state) => state.auth);
  const { mode } = useSelector((state) => state.theme);
  const { isOwnerOrAdmin } = useRole();

  const activitiesLoadingRef = useRef(false);

  // Load the list only when somebody opens it
  useEffect(() => {
    if (activitiesOpen) loadActivities();
  }, [activitiesOpen]);

  const loadActivities = async () => {
    // Prevent concurrent requests
    if (activitiesLoadingRef.current) {
      return;
    }
    
    try {
      activitiesLoadingRef.current = true;
      setLoadingActivities(true);
      const data = await apiService.getMyActivities();
      // Sort by created_at descending and take first 10
      const sorted = data
        .sort((a, b) => {
          const dateA = new Date(a.created_at || a.createdAt || 0);
          const dateB = new Date(b.created_at || b.createdAt || 0);
          return dateB - dateA;
        })
        .slice(0, 10);
      setActivities(sorted);
    } catch (err) {
      // Error loading activities - logged in development only
      if (import.meta.env.DEV) {
        console.error('Error loading activities:', err);
      }
      setActivities([]);
    } finally {
      setLoadingActivities(false);
      activitiesLoadingRef.current = false;
    }
  };

  // Build menu items based on user role
  const menuItems = [
    { label: 'Dashboard', icon: DashboardIcon, path: '/dashboard' },
    { label: 'Products', icon: Inventory2, path: '/products' },
    { label: 'Pricing', icon: PriceCheck, path: '/pricing' }, // All users can view, but only owner/admin can edit
    { label: 'Categories', icon: Category, path: '/categories' },
    { label: 'Stock', icon: Warehouse, path: '/stock' },
    { label: 'Purchase Tracker', icon: LocalShipping, path: '/purchase-tracker' },
    { label: 'Sales', icon: ShoppingCart, path: '/sales' },
    { label: 'Credit', icon: MenuBook, path: '/credits' },
    { label: 'Expenses', icon: Receipt, path: '/expenses' },
    // Users - Owner/Admin only
    ...(isOwnerOrAdmin ? [{ label: 'Users', icon: People, path: '/users' }] : []),
    // Reports - Owner/Admin only
    ...(isOwnerOrAdmin ? [{ label: 'Reports', icon: Assessment, path: '/reports' }] : []),
    { label: 'Profile', icon: Person, path: '/profile' },
  ];

  // The bottom bar of phones has room for the pages used most; "More" opens the full menu
  const bottomItems = ['/dashboard', '/products', '/sales', '/credits'].map((path) => menuItems.find((item) => item.path === path));
  const isAt = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate('/login', { replace: true });
    setLogoutDialogOpen(false);
  };

  // Get activity icon based on type
  const getActivityIcon = (activity) => {
    const type = activity.type?.toLowerCase() || activity.action?.toLowerCase() || '';
    if (type.includes('sale') || type.includes('sell')) return <ShoppingCart color="success" />;
    if (type.includes('product') || type.includes('inventory')) return <Inventory2 color="primary" />;
    if (type.includes('stock')) return <Warehouse color="info" />;
    if (type.includes('category')) return <Category color="secondary" />;
    if (type.includes('expense')) return <Receipt color="error" />;
    if (type.includes('create') || type.includes('add')) return <Add color="success" />;
    if (type.includes('update') || type.includes('edit')) return <Edit color="warning" />;
    if (type.includes('delete') || type.includes('remove')) return <Delete color="error" />;
    if (type.includes('low') || type.includes('alert')) return <Warning color="warning" />;
    if (type.includes('payment') || type.includes('money')) return <AttachMoney color="success" />;
    return <History color="action" />;
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Unknown time';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  // Get activity description
  const getActivityDescription = (activity) => {
    const description = activity.description || activity.message || '';
    const entity = activity.entity_type || activity.entityType || '';
    const entityName = activity.entity_name || activity.entityName || '';
    
    if (description) return description;
    if (entity && entityName) {
      return `${entity}: ${entityName}`;
    }
    return activity.type || activity.action || 'Activity';
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            p: 1,
            borderRadius: 1,
            backgroundColor: 'primary.main',
            color: 'white',
          }}
        >
          <InventoryIcon />
          <Typography variant="h6" noWrap component="div" fontWeight="bold">
            Inventory
          </Typography>
        </Box>
      </Toolbar>
      
      {/* User Info Section */}
      {user && (
        <Box sx={{ 
          p: 2, 
          bgcolor: 'background.default',
          background: (theme) => theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(12, 199, 232, 0.15) 0%, rgba(12, 199, 232, 0.08) 100%)'
            : 'linear-gradient(135deg, rgba(12, 199, 232, 0.05) 0%, rgba(12, 199, 232, 0.02) 100%)',
          borderTop: (theme) => theme.palette.mode === 'dark'
            ? '1px solid rgba(12, 199, 232, 0.2)'
            : '1px solid rgba(12, 199, 232, 0.08)',
          borderBottom: (theme) => theme.palette.mode === 'dark'
            ? '1px solid rgba(12, 199, 232, 0.2)'
            : '1px solid rgba(12, 199, 232, 0.08)',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{ 
              bgcolor: 'primary.main', 
              width: 40, 
              height: 40,
              background: 'linear-gradient(135deg, #0CC7E8 0%, #0AA5C0 100%)',
              boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.3)',
            }}>
              {user.name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
            </Avatar>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="subtitle2" fontWeight="bold" noWrap>
                {user.name || user.email}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {user.role || 'User'}
              </Typography>
            </Box>
          </Box>
        </Box>
      )}

      <Divider />

      <List sx={{ flexGrow: 1, overflow: 'auto' }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = isAt(item.path);
          return (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                selected={isActive}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: 2,
                  mx: 1,
                  my: 0.5,
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  color: 'text.primary',
                  '&:hover': {
                    backgroundColor: (theme) => theme.palette.mode === 'dark'
                      ? 'rgba(12, 199, 232, 0.15)'
                      : 'rgba(12, 199, 232, 0.08)',
                    transform: 'translateX(4px)',
                  },
                  '&.Mui-selected': {
                    background: 'linear-gradient(135deg, #0CC7E8 0%, #0AA5C0 100%)',
                    color: 'white',
                    boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #0AB8D4 0%, #0CC7E8 100%)',
                      transform: 'translateX(4px)',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'white',
                    },
                  },
                }}
              >
                <ListItemIcon>
                  <Icon color={isActive ? 'inherit' : 'action'} />
                </ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider />

      {/* Recent Activities Section */}
      <Box>
        <ListItemButton 
          onClick={() => setActivitiesOpen(!activitiesOpen)}
          sx={{
            borderRadius: 2,
            mx: 1,
            my: 0.5,
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            '&:hover': {
              backgroundColor: 'rgba(12, 199, 232, 0.08)',
            },
          }}
        >
          <ListItemIcon>
            <History />
          </ListItemIcon>
          <ListItemText primary="Recent Activity" />
          {activitiesOpen ? <ExpandLess /> : <ExpandMore />}
        </ListItemButton>
        <Collapse in={activitiesOpen} timeout="auto" unmountOnExit>
          <Box sx={{ maxHeight: 300, overflow: 'auto', p: 1 }}>
            {loadingActivities ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : activities.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                No recent activity
              </Typography>
            ) : (
              <List dense>
                {activities.map((activity, index) => (
                  <ListItem key={activity.id || index} sx={{ px: 1, py: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      {getActivityIcon(activity)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography variant="body2" noWrap>
                          {getActivityDescription(activity)}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          {formatTimeAgo(activity.created_at || activity.createdAt)}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </Collapse>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          zIndex: (theme) => ({ xs: theme.zIndex.appBar, md: theme.zIndex.drawer + 1 }),
        }}
      >
        <Toolbar>
          {isMobile && (
            <IconButton
              color="inherit"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2 }}
            >
              <InventoryIcon />
            </IconButton>
          )}
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Inventory Management
          </Typography>
          <IconButton color="inherit" onClick={() => dispatch(toggleTheme())}>
            {mode === 'dark' ? <LightMode /> : <DarkMode />}
          </IconButton>
          <IconButton color="inherit" onClick={() => setLogoutDialogOpen(true)}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      {!isMobile && (
        <Box
          component="nav"
          sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        >
          <Drawer
            variant="permanent"
            sx={{
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: drawerWidth,
                background: (theme) => theme.palette.mode === 'dark' 
                  ? 'linear-gradient(180deg, #1A1A1A 0%, #0F0F0F 100%)'
                  : 'linear-gradient(180deg, #FFFFFF 0%, #FAFBFC 100%)',
                borderRight: (theme) => theme.palette.mode === 'dark'
                  ? '1px solid rgba(12, 199, 232, 0.2)'
                  : '1px solid rgba(12, 199, 232, 0.08)',
                boxShadow: (theme) => theme.palette.mode === 'dark'
                  ? '2px 0px 8px rgba(0, 0, 0, 0.5), 0px 0px 16px rgba(12, 199, 232, 0.1)'
                  : '2px 0px 8px rgba(0, 0, 0, 0.04)',
              },
            }}
            open
          >
            {drawer}
          </Drawer>
        </Box>
      )}

      {isMobile && (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background: (theme) => theme.palette.mode === 'dark' 
                ? 'linear-gradient(180deg, #1A1A1A 0%, #0F0F0F 100%)'
                : 'linear-gradient(180deg, #FFFFFF 0%, #FAFBFC 100%)',
              borderRight: (theme) => theme.palette.mode === 'dark'
                ? '1px solid rgba(12, 199, 232, 0.2)'
                : '1px solid rgba(12, 199, 232, 0.08)',
            },
          }}
        >
          {drawer}
        </Drawer>
      )}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0, // wide tables scroll in their own box instead of stretching the page
          p: { xs: 2, md: 3 },
          width: { xs: '100%', md: `calc(100% - ${drawerWidth}px)` },
          mt: { xs: 7, sm: 8 },
          pb: { xs: 'calc(80px + env(safe-area-inset-bottom))', md: 3 },
        }}
      >
        {children}
      </Box>

      {isMobile && (
        <BottomNavigation
          value={bottomItems.find((item) => isAt(item.path))?.path || 'more'}
          onChange={(event, newValue) => {
            if (newValue === 'more') setMobileOpen(true);
            else handleNavigation(newValue);
          }}
          showLabels
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: (theme) => theme.zIndex.appBar,
            height: 'auto',
            pb: 'env(safe-area-inset-bottom)',
            borderTop: 1,
            borderColor: 'divider',
            '& .MuiBottomNavigationAction-root': { minWidth: 0, px: 0.5, height: 56 },
          }}
        >
          {bottomItems.map(({ path, label, icon: Icon }) => (
            <BottomNavigationAction key={path} value={path} label={label} icon={<Icon />} />
          ))}
          <BottomNavigationAction value="more" label="More" icon={<MoreHoriz />} />
        </BottomNavigation>
      )}

      <Dialog open={logoutDialogOpen} onClose={() => setLogoutDialogOpen(false)}>
        <DialogTitle>Logout</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to logout?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleLogout} variant="contained" color="primary">
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DashboardLayout;


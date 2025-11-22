import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Avatar,
  Grid,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Person, Business, Edit } from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import { useSelector, useDispatch } from 'react-redux';
import apiService from '../services/api';
import { checkAuthStatus } from '../store/slices/authSlice';

const Profile = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [business, setBusiness] = useState(null);
  const [loadingBusiness, setLoadingBusiness] = useState(false);
  
  // Edit Profile State
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Edit Business State
  const [editBusinessOpen, setEditBusinessOpen] = useState(false);
  const [businessFormData, setBusinessFormData] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
  });
  const [businessError, setBusinessError] = useState('');
  const [businessLoading, setBusinessLoading] = useState(false);

  const isOwner = user?.isOwner || user?.role === 'owner';

  // Load business data if owner
  useEffect(() => {
    if (isOwner) {
      loadBusiness();
    }
  }, [isOwner]);

  const loadBusiness = async () => {
    setLoadingBusiness(true);
    try {
      const businessData = await apiService.getBusiness();
      setBusiness(businessData);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading business:', err);
      }
    } finally {
      setLoadingBusiness(false);
    }
  };

  // Edit Profile Handlers
  const handleEditProfileClick = () => {
    setProfileFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
    setProfileError('');
    setEditProfileOpen(true);
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileFormData(prev => ({ ...prev, [name]: value }));
    setProfileError('');
  };

  const handleProfileSubmit = async () => {
    setProfileError('');
    setProfileLoading(true);

    // Validation
    if (!profileFormData.name || profileFormData.name.trim().length < 2) {
      setProfileError('Name is required (min 2 characters)');
      setProfileLoading(false);
      return;
    }
    if (!profileFormData.email || !profileFormData.email.includes('@')) {
      setProfileError('Valid email is required');
      setProfileLoading(false);
      return;
    }

    try {
      const updateData = {
        name: profileFormData.name.trim(),
        email: profileFormData.email.trim().toLowerCase(),
        phone: profileFormData.phone.trim() || null,
      };

      await apiService.updateUser(user.id, updateData);
      
      // Refresh user data
      await dispatch(checkAuthStatus());
      
      setEditProfileOpen(false);
    } catch (err) {
      setProfileError(err?.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  // Edit Business Handlers
  const handleEditBusinessClick = () => {
    setBusinessFormData({
      name: business?.name || '',
      address: business?.address || '',
      phone: business?.phone || '',
      email: business?.email || '',
    });
    setBusinessError('');
    setEditBusinessOpen(true);
  };

  const handleBusinessChange = (e) => {
    const { name, value } = e.target;
    setBusinessFormData(prev => ({ ...prev, [name]: value }));
    setBusinessError('');
  };

  const handleBusinessSubmit = async () => {
    setBusinessError('');
    setBusinessLoading(true);

    // Validation
    if (!businessFormData.name || businessFormData.name.trim().length < 2) {
      setBusinessError('Business name is required (min 2 characters)');
      setBusinessLoading(false);
      return;
    }
    if (!businessFormData.address || businessFormData.address.trim().length < 5) {
      setBusinessError('Business address is required (min 5 characters)');
      setBusinessLoading(false);
      return;
    }
    if (!businessFormData.phone || businessFormData.phone.trim().length < 10) {
      setBusinessError('Business phone is required (min 10 characters)');
      setBusinessLoading(false);
      return;
    }
    if (!businessFormData.email || !businessFormData.email.includes('@')) {
      setBusinessError('Valid business email is required');
      setBusinessLoading(false);
      return;
    }

    try {
      const updateData = {
        name: businessFormData.name.trim(),
        address: businessFormData.address.trim(),
        phone: businessFormData.phone.trim(),
        email: businessFormData.email.trim().toLowerCase(),
      };

      await apiService.updateBusiness(updateData);
      
      // Refresh business data
      await loadBusiness();
      
      setEditBusinessOpen(false);
    } catch (err) {
      setBusinessError(err?.message || 'Failed to update business');
    } finally {
      setBusinessLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Profile
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center', p: 4 }}>
              <Avatar
                sx={{
                  width: 120,
                  height: 120,
                  bgcolor: 'primary.main',
                  mx: 'auto',
                  mb: 2,
                }}
              >
                <Person sx={{ fontSize: 60 }} />
              </Avatar>
              <Typography variant="h5" fontWeight="bold" gutterBottom>
                {user?.name || 'User'}
              </Typography>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                {user?.email}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Role: {user?.role || 'Staff'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Personal Information
              </Typography>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Name"
                    value={user?.name || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Email"
                    value={user?.email || ''}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={user?.phone || 'N/A'}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Role"
                    value={user?.role || 'Staff'}
                    disabled
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button 
                    variant="contained" 
                    startIcon={<Edit />}
                    onClick={handleEditProfileClick}
                    sx={{ mt: 2 }}
                  >
                    Edit Profile
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {isOwner && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Business />
                  <Typography variant="h6" fontWeight="bold">
                    Business Information
                  </Typography>
                </Box>
                {loadingBusiness ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Business Name"
                        value={business?.name || 'N/A'}
                        disabled
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Business Email"
                        value={business?.email || 'N/A'}
                        disabled
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Business Address"
                        value={business?.address || 'N/A'}
                        disabled
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Business Phone"
                        value={business?.phone || 'N/A'}
                        disabled
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Button 
                        variant="contained" 
                        startIcon={<Edit />}
                        onClick={handleEditBusinessClick}
                        sx={{ mt: 2 }}
                      >
                        Edit Business
                      </Button>
                    </Grid>
                  </Grid>
                )}
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Edit Profile Dialog */}
      <Dialog open={editProfileOpen} onClose={() => setEditProfileOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Profile</DialogTitle>
        <DialogContent>
          {profileError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {profileError}
            </Alert>
          )}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Name *"
                name="name"
                value={profileFormData.name}
                onChange={handleProfileChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Email *"
                name="email"
                type="email"
                value={profileFormData.email}
                onChange={handleProfileChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phone"
                name="phone"
                type="tel"
                value={profileFormData.phone}
                onChange={handleProfileChange}
                placeholder="+1234567890"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditProfileOpen(false)} disabled={profileLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleProfileSubmit} 
            variant="contained"
            disabled={profileLoading}
            startIcon={profileLoading ? <CircularProgress size={20} /> : null}
          >
            {profileLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Business Dialog */}
      <Dialog open={editBusinessOpen} onClose={() => setEditBusinessOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Business</DialogTitle>
        <DialogContent>
          {businessError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {businessError}
            </Alert>
          )}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Name *"
                name="name"
                value={businessFormData.name}
                onChange={handleBusinessChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Email *"
                name="email"
                type="email"
                value={businessFormData.email}
                onChange={handleBusinessChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Address *"
                name="address"
                value={businessFormData.address}
                onChange={handleBusinessChange}
                required
                multiline
                rows={2}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Business Phone *"
                name="phone"
                type="tel"
                value={businessFormData.phone}
                onChange={handleBusinessChange}
                required
                placeholder="+1234567890"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditBusinessOpen(false)} disabled={businessLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleBusinessSubmit} 
            variant="contained"
            disabled={businessLoading}
            startIcon={businessLoading ? <CircularProgress size={20} /> : null}
          >
            {businessLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Profile;


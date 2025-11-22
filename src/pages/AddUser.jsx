import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Card,
  TextField,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
} from '@mui/material';
import { ArrowBack, Save } from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import { useCreateUserMutation } from '../store/api/usersApi';
import { UserRole } from '../models/User';
import PasswordInput from '../components/PasswordInput';
import { validatePassword } from '../utils/passwordValidator';

const AddUser = () => {
  const navigate = useNavigate();
  const [createUser, { isLoading, error }] = useCreateUserMutation();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: UserRole.EMPLOYEE,
    employee_id: '',
    department: '',
    position: '',
    phone: '',
  });
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation
    if (!formData.name || formData.name.length < 2) {
      setErrorMessage('Name is required (min 2 characters)');
      return;
    }
    if (!formData.email || !formData.email.includes('@')) {
      setErrorMessage('Valid email is required');
      return;
    }
    // Validate password with new requirements
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.valid) {
      setErrorMessage(passwordValidation.errors[0]);
      return;
    }
    if (formData.role === UserRole.EMPLOYEE && !formData.employee_id) {
      setErrorMessage('Employee ID is required for employees');
      return;
    }

    try {
      const userData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        employee_id: formData.role === UserRole.EMPLOYEE ? formData.employee_id.trim() : null,
        department: formData.department.trim() || null,
        position: formData.position.trim() || null,
        phone: formData.phone.trim() || null,
      };

      await createUser(userData).unwrap();
      navigate('/users');
    } catch (err) {
      setErrorMessage(err?.data?.message || err?.message || 'Failed to create user');
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/users')}
          sx={{ mb: 2 }}
        >
          Back to Users
        </Button>
        <Typography variant="h4" fontWeight="bold">
          Add New User
        </Typography>
      </Box>

      <Card sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Full Name *"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                error={!!errorMessage && !formData.name}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Email *"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
                error={!!errorMessage && (!formData.email || !formData.email.includes('@'))}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <PasswordInput
                label="Password *"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                error={!!errorMessage}
                showStrength={true}
                showRequirements={true}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Role *"
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <MenuItem value={UserRole.EMPLOYEE}>Employee</MenuItem>
                <MenuItem value={UserRole.ADMIN}>Admin</MenuItem>
              </TextField>
            </Grid>

            {formData.role === UserRole.EMPLOYEE && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Employee ID *"
                    name="employee_id"
                    value={formData.employee_id}
                    onChange={handleChange}
                    required
                    error={!!errorMessage && !formData.employee_id}
                    helperText="Unique identifier for the employee"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="e.g., Sales, Warehouse, Management"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Position"
                    name="position"
                    value={formData.position}
                    onChange={handleChange}
                    placeholder="e.g., Sales Associate, Manager"
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1234567890"
              />
            </Grid>

            {errorMessage && (
              <Grid item xs={12}>
                <Alert severity="error">{errorMessage}</Alert>
              </Grid>
            )}

            {error && (
              <Grid item xs={12}>
                <Alert severity="error">
                  {error?.data?.message || error?.message || 'Failed to create user'}
                </Alert>
              </Grid>
            )}

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/users')}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={isLoading ? <CircularProgress size={20} /> : <Save />}
                  disabled={isLoading}
                >
                  {isLoading ? 'Creating...' : 'Create User'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Card>
    </DashboardLayout>
  );
};

export default AddUser;


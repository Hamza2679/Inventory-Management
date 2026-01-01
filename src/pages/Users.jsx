import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Person,
} from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import {
  useGetUsersQuery,
  useDeleteUserMutation,
  useUpdateUserMutation,
} from '../store/api/usersApi';
import { UserRole } from '../models/User';

const Users = () => {
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editError, setEditError] = useState('');
  const [deletingUserId, setDeletingUserId] = useState(null);

  const { data: users = [], isLoading } = useGetUsersQuery();
  const [deleteUser] = useDeleteUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();

  // Helper function for alphabetical sorting by name
  const sortByName = (items) => {
    return [...items].sort((a, b) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  };

  // Sort users alphabetically by name
  const sortedUsers = sortByName(users);

  const handleDeleteClick = (user) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (selectedUser) {
      setDeletingUserId(selectedUser.id);
      try {
        await deleteUser(selectedUser.id).unwrap();
        setDeleteDialogOpen(false);
        setSelectedUser(null);
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('Error deleting user:', err);
        }
      } finally {
        setDeletingUserId(null);
      }
    }
  };

  const handleEditClick = (user) => {
    setSelectedUser(user);
    setEditFormData({
      name: user.name || '',
      email: user.email || '',
      role: user.role || UserRole.EMPLOYEE,
      employee_id: user.employee_id || '',
      department: user.department || '',
      position: user.position || '',
      phone: user.phone || '',
    });
    setEditError('');
    setEditDialogOpen(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
    setEditError('');
  };

  const handleEditSubmit = async () => {
    if (!selectedUser) return;

    setEditError('');

    // Validation
    if (!editFormData.name || editFormData.name.length < 2) {
      setEditError('Name is required (min 2 characters)');
      return;
    }
    if (!editFormData.email || !editFormData.email.includes('@')) {
      setEditError('Valid email is required');
      return;
    }

    try {
      const updateData = {
        name: editFormData.name.trim(),
        email: editFormData.email.trim().toLowerCase(),
        role: editFormData.role,
        employee_id: editFormData.role === UserRole.EMPLOYEE ? editFormData.employee_id.trim() : null,
        department: editFormData.department.trim() || null,
        position: editFormData.position.trim() || null,
        phone: editFormData.phone.trim() || null,
      };

      await updateUser({ id: selectedUser.id, ...updateData }).unwrap();
      setEditDialogOpen(false);
      setSelectedUser(null);
    } catch (err) {
      setEditError(err?.data?.message || err?.message || 'Failed to update user');
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case UserRole.OWNER:
        return 'error';
      case UserRole.ADMIN:
        return 'primary';
      case UserRole.EMPLOYEE:
        return 'default';
      default:
        return 'default';
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Users
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<Add />}
          onClick={() => navigate('/users/add')}
        >
          Add User
        </Button>
      </Box>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>Loading users...</Typography>
        </Box>
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Employee ID</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Position</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Person />
                        {user.name}
                      </Box>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={user.role?.toUpperCase() || 'N/A'}
                        color={getRoleColor(user.role)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{user.employee_id || 'N/A'}</TableCell>
                    <TableCell>{user.department || 'N/A'}</TableCell>
                    <TableCell>{user.position || 'N/A'}</TableCell>
                    <TableCell>{user.phone || 'N/A'}</TableCell>
                    <TableCell align="right">
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => handleEditClick(user)}
                      >
                        <Edit />
                      </IconButton>
                      {user.role !== UserRole.OWNER && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteClick(user)}
                        >
                          <Delete />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Full Name *"
                name="name"
                value={editFormData.name || ''}
                onChange={handleEditChange}
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Email *"
                name="email"
                type="email"
                value={editFormData.email || ''}
                onChange={handleEditChange}
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Role *"
                name="role"
                value={editFormData.role || UserRole.EMPLOYEE}
                onChange={handleEditChange}
                required
              >
                <MenuItem value={UserRole.EMPLOYEE}>Employee</MenuItem>
                <MenuItem value={UserRole.ADMIN}>Admin</MenuItem>
                {selectedUser?.role === UserRole.OWNER && (
                  <MenuItem value={UserRole.OWNER}>Owner</MenuItem>
                )}
              </TextField>
            </Grid>
            {editFormData.role === UserRole.EMPLOYEE && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Employee ID *"
                    name="employee_id"
                    value={editFormData.employee_id || ''}
                    onChange={handleEditChange}
                    required
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Department"
                    name="department"
                    value={editFormData.department || ''}
                    onChange={handleEditChange}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Position"
                    name="position"
                    value={editFormData.position || ''}
                    onChange={handleEditChange}
                  />
                </Grid>
              </>
            )}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Phone Number"
                name="phone"
                value={editFormData.phone || ''}
                onChange={handleEditChange}
              />
            </Grid>
            {editError && (
              <Grid item xs={12}>
                <Alert severity="error">{editError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} disabled={isUpdating}>
            Cancel
          </Button>
          <Button 
            onClick={handleEditSubmit} 
            variant="contained" 
            disabled={isUpdating}
            startIcon={isUpdating ? <CircularProgress size={20} /> : null}
          >
            {isUpdating ? 'Updating...' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete User</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete user {selectedUser?.name}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={deletingUserId !== null}>Cancel</Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            variant="contained"
            disabled={deletingUserId !== null}
            startIcon={deletingUserId !== null ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {deletingUserId !== null ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Users;


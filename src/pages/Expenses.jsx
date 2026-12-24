import {
  Add,
  AttachMoney,
  Delete,
  Edit,
  FilterList,
  Search
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import DateDisplay from '../components/DateDisplay';
import EthiopianDatePicker from '../components/EthiopianDatePicker';
import { Expense } from '../models/Expense';
import apiService from '../services/api';
import { ethiopianToGregorianString, gregorianToEthiopianString, formatEthiopianDateDisplay, parseEthiopianDateISO } from '../utils/ethiopianDate';
import { sortByLabel } from '../utils/sorting';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    type: '',
    frequency: '',
  });

  // Dialog states
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [expenseDialogMode, setExpenseDialogMode] = useState('add');
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [expenseFormData, setExpenseFormData] = useState({
    amount: '',
    type: '',
    description: '',
    frequency: '',
    expense_date: new Date().toISOString().split('T')[0],
  });
  const [expenseError, setExpenseError] = useState('');

  // Expense types and frequencies
  const expenseTypes = [
    'Transportation',
    'Rental',
    'HR',
    'Utilities',
    'Marketing',
    'Office Supplies',
    'Maintenance',
    'Insurance',
    'Taxes',
    'Other',
  ];

  const expenseFrequencies = [
    { value: 'one-time', label: 'One-time' },
    { value: 'daily', label: 'Daily' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
  ];

  // Load expenses
  useEffect(() => {
    loadExpenses();
  }, [filters]);

  const loadExpenses = async () => {
    try {
      setIsLoading(true);
      const params = {};
      // Convert Ethiopian dates to Gregorian before sending to API
      if (filters.startDate) {
        const gregDate = ethiopianToGregorianString(filters.startDate);
        if (gregDate) params.startDate = gregDate;
      }
      if (filters.endDate) {
        const gregDate = ethiopianToGregorianString(filters.endDate);
        if (gregDate) params.endDate = gregDate;
      }
      if (filters.type) params.type = filters.type;
      if (filters.frequency) params.frequency = filters.frequency;

      const expensesData = await apiService.getExpenses(params);
      setExpenses(expensesData.map(item => Expense.fromJson(item)));
      setError('');
    } catch (err) {
      setError('Failed to load expenses');
      if (import.meta.env.DEV) {
        console.error('Error loading expenses:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.type?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Helper function for sorting by expense date, newest first
  const sortByExpenseDate = (items) => {
    return [...items].sort(
      (a, b) => new Date(b.expense_date) - new Date(a.expense_date)
    );
  };

  // Sort filtered expenses newest first
  const sortedExpenses = sortByExpenseDate(filteredExpenses);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      type: '',
      frequency: '',
    });
  };

  const handleOpenAddExpense = () => {
    setExpenseDialogMode('add');
    setSelectedExpense(null);
    // Set default to today's Ethiopian date
    const todayEth = gregorianToEthiopianString(new Date().toISOString().split('T')[0]);
    setExpenseFormData({
      amount: '',
      type: '',
      description: '',
      frequency: '',
      expense_date: todayEth || '',
    });
    setExpenseError('');
    setExpenseDialogOpen(true);
  };

  const handleOpenEditExpense = (expense) => {
    setExpenseDialogMode('edit');
    setSelectedExpense(expense);
    // Convert Gregorian expense_date to Ethiopian for the form
    let expenseDateEth = '';
    if (expense.expense_date) {
      const gregDate = new Date(expense.expense_date).toISOString().split('T')[0];
      expenseDateEth = gregorianToEthiopianString(gregDate) || '';
    }
    if (!expenseDateEth) {
      const todayEth = gregorianToEthiopianString(new Date().toISOString().split('T')[0]);
      expenseDateEth = todayEth || '';
    }
    setExpenseFormData({
      amount: expense.amount || '',
      type: expense.type || '',
      description: expense.description || '',
      frequency: expense.frequency || '',
      expense_date: expenseDateEth,
    });
    setExpenseError('');
    setExpenseDialogOpen(true);
  };

  const handleExpenseChange = (e) => {
    const { name, value } = e.target;
    setExpenseFormData(prev => ({ ...prev, [name]: value }));
    setExpenseError('');
  };

  const handleExpenseSubmit = async () => {
    setExpenseError('');

    if (!expenseFormData.amount || parseFloat(expenseFormData.amount) <= 0) {
      setExpenseError('Amount must be greater than 0');
      return;
    }
    if (!expenseFormData.type) {
      setExpenseError('Please select an expense type');
      return;
    }
    if (!expenseFormData.expense_date) {
      setExpenseError('Please select an expense date');
      return;
    }

    try {
      // Convert Ethiopian date to Gregorian before sending to API
      const gregExpenseDate = ethiopianToGregorianString(expenseFormData.expense_date);
      if (!gregExpenseDate) {
        setExpenseError('Invalid date selected');
        return;
      }

      // Build expense data object - API expects 'expense_type' not 'type'
      const expenseData = {
        expense_type: expenseFormData.type.trim(),
        amount: parseFloat(expenseFormData.amount),
        expense_date: gregExpenseDate,
      };

      // Add optional fields only if they have values
      if (expenseFormData.description && expenseFormData.description.trim()) {
        expenseData.description = expenseFormData.description.trim();
      }
      // Set default frequency to 'one-time' if not provided
      expenseData.frequency = (expenseFormData.frequency && expenseFormData.frequency.trim()) 
        ? expenseFormData.frequency.trim() 
        : 'one-time';

      if (import.meta.env.DEV) {
        console.log('Sending expense data:', JSON.stringify(expenseData, null, 2));
      }

      if (expenseDialogMode === 'add') {
        await apiService.createExpense(expenseData);
        setSuccess('Expense created successfully');
      } else {
        await apiService.updateExpense(selectedExpense.id, expenseData);
        setSuccess('Expense updated successfully');
      }

      setExpenseDialogOpen(false);
      await loadExpenses();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Expense error details:', {
          message: err?.message,
          response: err?.response?.data,
          status: err?.response?.status,
          fullError: err,
        });
      }
      
      // Show more detailed error message
      let errorMessage = err?.message || 'Failed to save expense';
      
      // Try to extract more specific error details
      if (err?.response?.data) {
        const errorData = err.response.data;
        if (import.meta.env.DEV) {
          console.error('Full error data:', JSON.stringify(errorData, null, 2));
        }
        
        if (errorData.errors && Array.isArray(errorData.errors)) {
          const validationErrors = errorData.errors
            .map(e => {
              if (typeof e === 'string') return e;
              if (e.msg) return e.msg;
              if (e.message) return e.message;
              if (e.param && e.msg) return `${e.param}: ${e.msg}`;
              return JSON.stringify(e);
            })
            .join(', ');
          errorMessage = `${errorMessage}. Details: ${validationErrors}`;
        } else if (errorData.errors && typeof errorData.errors === 'object') {
          const validationErrors = Object.entries(errorData.errors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join(', ');
          errorMessage = `${errorMessage}. Details: ${validationErrors}`;
        } else if (errorData.message) {
          errorMessage = errorData.message;
        }
      }
      
      setExpenseError(errorMessage);
    }
  };

  const handleDeleteExpense = async (expense) => {
    if (!window.confirm(`Are you sure you want to delete this expense?`)) {
      return;
    }

    try {
      await apiService.deleteExpense(expense.id);
      setSuccess('Expense deleted successfully');
      await loadExpenses();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to delete expense');
    }
  };

  // Calculate totals
  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const totalByType = filteredExpenses.reduce((acc, exp) => {
    const type = exp.type || 'Other';
    acc[type] = (acc[type] || 0) + (exp.amount || 0);
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Expenses
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={handleOpenAddExpense}
        >
          Add Expense
        </Button>
      </Box>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, bgcolor: 'error.light', color: 'error.contrastText' }}>
            <Typography variant="h6" fontWeight="bold">
              Total Expenses
            </Typography>
            <Typography variant="h4" fontWeight="bold">
              Br {totalExpenses.toFixed(2)}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
            <Typography variant="h6" fontWeight="bold">
              Total Count
            </Typography>
            <Typography variant="h4" fontWeight="bold">
              {sortedExpenses.length}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2, bgcolor: 'info.light', color: 'info.contrastText' }}>
            <Typography variant="h6" fontWeight="bold">
              This Month
            </Typography>
            <Typography variant="h4" fontWeight="bold">
              Br {filteredExpenses
                .filter(exp => {
                  const expDate = new Date(exp.expense_date);
                  const now = new Date();
                  return expDate.getMonth() === now.getMonth() &&
                         expDate.getFullYear() === now.getFullYear();
                })
                .reduce((sum, exp) => sum + (exp.amount || 0), 0)
                .toFixed(2)}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<FilterList />}
              onClick={() => setShowFilters(!showFilters)}
              sx={{ height: '56px' }}
            >
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </Button>
          </Grid>
        </Grid>

        {showFilters && (
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12} md={3}>
              <EthiopianDatePicker
                label="Start Date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange({ target: { name: 'startDate', value: e.target.value } })}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <EthiopianDatePicker
                label="End Date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange({ target: { name: 'endDate', value: e.target.value } })}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                select
                label="Type"
                name="type"
                value={filters.type}
                onChange={handleFilterChange}
              >
                <MenuItem value="">All Types</MenuItem>
                {sortByLabel(expenseTypes).map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                select
                label="Frequency"
                name="frequency"
                value={filters.frequency}
                onChange={handleFilterChange}
              >
                <MenuItem value="">All Frequencies</MenuItem>
                {sortByLabel(expenseFrequencies, (frequency) => frequency.label).map((freq) => (
                  <MenuItem key={freq.value} value={freq.value}>
                    {freq.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <Button variant="outlined" onClick={clearFilters}>
                Clear Filters
              </Button>
            </Grid>
          </Grid>
        )}
      </Card>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && sortedExpenses.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <AttachMoney sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {searchTerm || Object.values(filters).some(f => f) 
              ? 'No expenses found matching your criteria' 
              : 'No expenses found. Add your first expense!'}
          </Typography>
        </Card>
      )}

      {!isLoading && sortedExpenses.length > 0 && (
        <Card>
          <List>
            {sortedExpenses.map((expense) => (
              <ListItem key={expense.id}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'error.main' }}>
                    <AttachMoney />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
                  primary={
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1 }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {expense.type}
                      </Typography>
                      {expense.frequency && (
                        <Chip label={expense.frequency} size="small" color="secondary" />
                      )}
                    </Box>
                  }
                  secondary={
                    <>
                      {expense.description && (
                        <Typography variant="body2" color="text.secondary">
                          {expense.description}
                        </Typography>
                      )}
                      <Typography variant="body2" color="text.secondary">
                        Date: <DateDisplay
                          gregorianDate={expense.expense_date}
                          ethiopianDate={expense.expenseDateEthiopian}
                          ethiopianFormatted={expense.expenseDateEthiopianFormatted}
                          format="ethiopian-only"
                          variant="body2"
                          component="span"
                        />
                      </Typography>
                    </>
                  }
                />
                <Box sx={{ textAlign: 'right', ml: 1, mr: { xs: 0.5, sm: 2 }, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <Typography variant="h6" color="error.main" fontWeight="bold" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                    Br {expense.amount?.toFixed(2) || '0.00'}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => handleOpenEditExpense(expense)}
                >
                  <Edit />
                </IconButton>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => handleDeleteExpense(expense)}
                >
                  <Delete />
                </IconButton>
              </ListItem>
            ))}
          </List>
        </Card>
      )}

      {/* Add/Edit Expense Dialog */}
      <Dialog open={expenseDialogOpen} onClose={() => setExpenseDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {expenseDialogMode === 'add' ? 'Add Expense' : 'Edit Expense'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Amount *"
                name="amount"
                type="number"
                value={expenseFormData.amount}
                onChange={handleExpenseChange}
                required
                inputProps={{ min: 0, step: 0.01 }}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Br</Typography>,
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Type *"
                name="type"
                value={expenseFormData.type}
                onChange={handleExpenseChange}
                required
              >
                <MenuItem value="">Select Type</MenuItem>
                {sortByLabel(expenseTypes).map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <EthiopianDatePicker
                label="Date *"
                value={expenseFormData.expense_date}
                onChange={(e) => handleExpenseChange({ target: { name: 'expense_date', value: e.target.value } })}
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Frequency"
                name="frequency"
                value={expenseFormData.frequency}
                onChange={handleExpenseChange}
              >
                <MenuItem value="">One-time (default)</MenuItem>
                {sortByLabel(expenseFrequencies, (frequency) => frequency.label).map((freq) => (
                  <MenuItem key={freq.value} value={freq.value}>
                    {freq.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={expenseFormData.description}
                onChange={handleExpenseChange}
                multiline
                rows={3}
              />
            </Grid>
            {expenseError && (
              <Grid item xs={12}>
                <Alert severity="error">{expenseError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExpenseDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleExpenseSubmit} variant="contained">
            {expenseDialogMode === 'add' ? 'Create' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Expenses;


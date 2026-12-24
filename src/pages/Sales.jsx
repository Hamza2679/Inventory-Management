import {
  AddShoppingCart,
  CheckCircle,
  Clear,
  DateRange,
  Search,
  ShoppingCart,
  Undo,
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
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  TextField,
  Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import DateDisplay from '../components/DateDisplay';
import EthiopianDatePicker from '../components/EthiopianDatePicker';
import { useGetSalesQuery, useRefundSaleMutation } from '../store/api/salesApi';
import { formatEthiopianDateDisplay, parseEthiopianDateISO } from '../utils/ethiopianDate';

const PAGE_SIZE = 50;

const Sales = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const { data: salesData, isLoading } = useGetSalesQuery();
  const [refundSale, { isLoading: isRefunding }] = useRefundSaleMutation();
  
  // Date filter state (Ethiopian dates in YYYY-MM-DD format)
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  // Thousands of rows at once make phones very slow
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  
  // Refund dialog state
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [refundFormData, setRefundFormData] = useState({
    quantity: '',
    reason: '',
  });
  const [refundError, setRefundError] = useState('');
  const [refundSuccess, setRefundSuccess] = useState(false);

  const sales = salesData?.data || [];

  // Filter sales by search term and date range
  const filteredSales = sales.filter((sale) => {
    // Search filter
    const matchesSearch = 
      sale.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customerName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    // Both sides are Ethiopian calendar days (YYYY-MM-DD), so they compare as text
    if (fromDate || toDate) {
      const saleDay = sale.saleDateEthiopian;
      if (!saleDay) return false;
      if (fromDate && saleDay < fromDate) return false;
      if (toDate && saleDay > toDate) return false;
    }
    
    return true;
  });

  // Helper function for sorting by sale date (newest first)
  const sortBySaleDate = (items) => {
    return [...items].sort((a, b) => {
      const dateA = a.saleDate || a.createdAt;
      const dateB = b.saleDate || b.createdAt;
      
      // Handle null/undefined dates - put them at the end
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;
      
      const dateAObj = dateA instanceof Date ? dateA : new Date(dateA);
      const dateBObj = dateB instanceof Date ? dateB : new Date(dateB);
      
      // Sort in descending order (newest first)
      return dateBObj - dateAObj;
    });
  };

  // Apply date filtering first, then sort by date
  const sortedSales = sortBySaleDate(filteredSales);

  // Profit of a sale after refunds. costPrice is the cost of the whole sale.
  const calculateProfit = (sale) => {
    const hasCost = sale.costPrice !== null && sale.quantity > 0;
    const costPerUnit = hasCost ? sale.costPrice / sale.quantity : 0;
    const perUnit = sale.unitPrice - costPerUnit;

    return {
      hasCost,
      costPerUnit,
      perUnit,
      total: perUnit * sale.remainingQuantity,
      margin: sale.unitPrice > 0 ? (perUnit / sale.unitPrice) * 100 : 0,
    };
  };

  const handleOpenRefundDialog = (sale) => {
    setSelectedSale(sale);
    setRefundFormData({
      quantity: sale.remainingQuantity.toString(),
      reason: '',
    });
    setRefundError('');
    setRefundSuccess(false);
    setRefundDialogOpen(true);
  };

  const handleCloseRefundDialog = () => {
    setRefundDialogOpen(false);
    setSelectedSale(null);
    setRefundFormData({ quantity: '', reason: '' });
    setRefundError('');
    setRefundSuccess(false);
  };

  const handleRefundSubmit = async () => {
    setRefundError('');
    setRefundSuccess(false);
    
    const quantity = Number(refundFormData.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      setRefundError('Quantity must be a whole number greater than 0');
      return;
    }
    
    if (quantity > selectedSale.remainingQuantity) {
      setRefundError(`Quantity cannot exceed ${selectedSale.remainingQuantity}`);
      return;
    }
    
    if (refundFormData.reason.trim().length < 3) {
      setRefundError('Please write the reason for the refund (at least 3 letters)');
      return;
    }

    try {
      await refundSale({
        saleId: selectedSale.id,
        refundData: {
          quantity,
          reason: refundFormData.reason.trim(),
        },
      }).unwrap();
      
      // Show success message
      setRefundSuccess(true);
      
      // Close dialog after a short delay to show success message
      setTimeout(() => {
        handleCloseRefundDialog();
      }, 1500);
    } catch (err) {
      // RTK Query errors can have error.message (from _handleError) or err.data.message
      // Check both formats to ensure we get the user-friendly error message
      const errorMessage = err?.message || err?.data?.message || 'Failed to process refund';
      setRefundError(errorMessage);
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Sales
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<AddShoppingCart />}
          onClick={() => navigate('/sales/add')}
        >
          New Sale
        </Button>
      </Box>

      <Card sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              placeholder="Search sales..."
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
          <Grid item xs={12} md={4}>
            <Button
              fullWidth
              variant={dateFilterOpen || fromDate || toDate ? "contained" : "outlined"}
              startIcon={<DateRange />}
              onClick={() => setDateFilterOpen(!dateFilterOpen)}
              sx={{ height: '56px' }}
            >
              Filter by Date
            </Button>
          </Grid>
        </Grid>
        
        {/* Date Filter Section */}
        {dateFilterOpen && (
          <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
            <Grid container spacing={2} alignItems="flex-start">
              <Grid item xs={12} md={6}>
                <EthiopianDatePicker
                  label="From Date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <EthiopianDatePicker
                  label="To Date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </Grid>
              <Grid item xs={12}>
                <Button
                  variant="outlined"
                  startIcon={<Clear />}
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                  }}
                  disabled={!fromDate && !toDate}
                >
                  Clear Dates
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}
        
        {/* Show active date filters as chips */}
        {(fromDate || toDate) && !dateFilterOpen && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {fromDate && (() => {
              const parsed = parseEthiopianDateISO(fromDate);
              const displayText = parsed ? formatEthiopianDateDisplay(parsed.year, parsed.month, parsed.day) : fromDate;
              return (
                <Chip
                  label={`From: ${displayText}`}
                  onDelete={() => setFromDate('')}
                  color="primary"
                  variant="outlined"
                />
              );
            })()}
            {toDate && (() => {
              const parsed = parseEthiopianDateISO(toDate);
              const displayText = parsed ? formatEthiopianDateDisplay(parsed.year, parsed.month, parsed.day) : toDate;
              return (
                <Chip
                  label={`To: ${displayText}`}
                  onDelete={() => setToDate('')}
                  color="primary"
                  variant="outlined"
                />
              );
            })()}
          </Box>
        )}
      </Card>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>Loading sales...</Typography>
        </Box>
      )}

      {!isLoading && sortedSales.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <ShoppingCart sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No sales found
          </Typography>
        </Card>
      )}

      {!isLoading && sortedSales.length > 0 && (
        <Card>
          <List>
            {sortedSales.slice(0, visibleCount).map((sale) => (
              <ListItem 
                key={sale.id}
                alignItems="flex-start"
                sx={{
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  ...(sale.isRefunded && {
                    backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08),
                    borderLeft: '4px solid',
                    borderLeftColor: 'error.main',
                    borderRadius: '4px',
                    mb: 0.5,
                    '&:hover': {
                      backgroundColor: (theme) => alpha(theme.palette.error.main, 0.12),
                    },
                  }),
                }}
              >
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: sale.isRefunded ? 'error.main' : 'success.main' }}>
                    {sale.isRefunded ? <Undo /> : <ShoppingCart />}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  sx={{ flex: '1 1 0', minWidth: 0, overflowWrap: 'anywhere' }}
                  primaryTypographyProps={{ component: 'div' }}
                  secondaryTypographyProps={{ component: 'div' }}
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {sale.productName}
                      </Typography>
                      {sale.isRefunded ? (
                        <>
                          <Chip
                            label={`Net Qty: ${sale.remainingQuantity} of ${sale.quantity}`}
                            size="small"
                            color="warning"
                          />
                          <Chip
                            label={sale.isFullyRefunded ? 'Refunded' : 'Partly refunded'}
                            size="small"
                            color="error"
                            icon={<CheckCircle />}
                          />
                        </>
                      ) : (
                        <Chip label={`Qty: ${sale.quantity}`} size="small" />
                      )}
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" color="text.secondary">
                        Customer: {sale.customerName || 'N/A'} • Contact: {sale.customerContact || 'N/A'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <DateDisplay
                          gregorianDate={sale.saleDate}
                          ethiopianDate={sale.saleDateEthiopian}
                          ethiopianFormatted={sale.saleDateEthiopianFormatted}
                          format="ethiopian-only"
                          variant="body2"
                          component="span"
                        />
                        {' • Sold by: '}{sale.soldBy || sale.employeeName || sale.employee_name || 'N/A'}
                      </Typography>
                      {(() => {
                        const profit = calculateProfit(sale);
                        if (profit.hasCost) {
                          return (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                              Cost: Br {profit.costPerUnit.toFixed(2)}/unit • 
                              {' Profit: '}
                              <Typography 
                                component="span" 
                                variant="body2" 
                                sx={{ 
                                  color: profit.perUnit >= 0 ? 'success.main' : 'error.main',
                                  fontWeight: 'bold'
                                }}
                              >
                                Br {profit.perUnit.toFixed(2)}/unit
                              </Typography>
                              {' • Total Profit: '}
                              <Typography 
                                component="span" 
                                variant="body2" 
                                sx={{ 
                                  color: profit.total >= 0 ? 'success.main' : 'error.main',
                                  fontWeight: 'bold'
                                }}
                              >
                                Br {profit.total.toFixed(2)}
                              </Typography>
                              {' • Margin: '}
                              <Typography 
                                component="span" 
                                variant="body2" 
                                sx={{ 
                                  color: profit.margin >= 0 ? 'success.main' : 'error.main',
                                  fontWeight: 'bold'
                                }}
                              >
                                {profit.margin.toFixed(1)}%
                              </Typography>
                            </Typography>
                          );
                        }
                        return null;
                      })()}
                      {sale.isRefunded && (
                        <Typography variant="body2" color="error.main" sx={{ mt: 0.5 }}>
                          Refunded: {sale.refundQuantity} units{sale.refundReason ? ` • Reason: ${sale.refundReason}` : ''}{sale.refundedBy ? ` • By: ${sale.refundedBy}` : ''}
                          {sale.refundDate && (
                            <>
                              {' • '}
                              <DateDisplay
                                gregorianDate={sale.refundDate}
                                ethiopianDate={sale.refundDateEthiopian}
                                ethiopianFormatted={sale.refundDateEthiopianFormatted}
                                format="ethiopian-only"
                                variant="body2"
                                component="span"
                              />
                            </>
                          )}
                        </Typography>
                      )}
                    </>
                  }
                />
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'row', sm: 'column' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'center', sm: 'flex-end' },
                    textAlign: { xs: 'left', sm: 'right' },
                    gap: 1,
                    pl: { xs: 7, sm: 2 },
                    width: { xs: '100%', sm: 'auto' },
                    flexShrink: 0,
                  }}
                >
                  <Box>
                    <Typography variant="h6" color={sale.isRefunded ? 'error.main' : 'success.main'} fontWeight="bold">
                    Br {(sale.unitPrice * sale.remainingQuantity).toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Br {sale.unitPrice?.toFixed(2)} each
                  </Typography>
                  </Box>
                  {!sale.isFullyRefunded && (
                    <Button
                      variant="outlined"
                      color="error"
                      size="small"
                      startIcon={<Undo />}
                      onClick={() => handleOpenRefundDialog(sale)}
                    >
                      Refund
                    </Button>
                  )}
                </Box>
              </ListItem>
            ))}
          </List>
          {sortedSales.length > visibleCount && (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Showing {visibleCount} of {sortedSales.length} sales
              </Typography>
              <Button variant="outlined" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                Show more
              </Button>
            </Box>
          )}
        </Card>
      )}

      {/* Refund Dialog */}
      <Dialog open={refundDialogOpen} onClose={handleCloseRefundDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Process Refund</DialogTitle>
        <DialogContent>
          {selectedSale && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="bold">
                  Product: {selectedSale.productName}
                </Typography>
                <Typography variant="body2">
                  Original Quantity: {selectedSale.quantity} units
                  {selectedSale.isRefunded && ` (${selectedSale.refundQuantity} already refunded)`}
                </Typography>
                <Typography variant="body2">
                  Unit Price: Br {selectedSale.unitPrice?.toFixed(2)}
                </Typography>
              </Alert>

              {refundSuccess && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  Refund processed successfully! The sale has been marked as refunded and inventory has been restored.
                </Alert>
              )}

              {refundError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {refundError}
                </Alert>
              )}

              <TextField
                fullWidth
                label="Refund Quantity"
                type="number"
                value={refundFormData.quantity}
                onChange={(e) => setRefundFormData({ ...refundFormData, quantity: e.target.value })}
                margin="normal"
                inputProps={{ min: 1, max: selectedSale.remainingQuantity }}
                helperText={`Maximum: ${selectedSale.remainingQuantity} units`}
              />

              <TextField
                fullWidth
                label="Refund Reason"
                multiline
                rows={4}
                value={refundFormData.reason}
                onChange={(e) => setRefundFormData({ ...refundFormData, reason: e.target.value })}
                margin="normal"
                placeholder="Enter the reason for this refund..."
                required
              />

              <Alert severity="warning" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  This will return {refundFormData.quantity || 0} units to stock and give back Br {((Number(refundFormData.quantity) || 0) * selectedSale.unitPrice).toFixed(2)} to the customer.
                </Typography>
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseRefundDialog} disabled={isRefunding}>
            Cancel
          </Button>
          <Button
            onClick={handleRefundSubmit}
            variant="contained"
            color="error"
            disabled={isRefunding || refundSuccess}
            startIcon={isRefunding ? <CircularProgress size={16} /> : <Undo />}
          >
            {isRefunding ? 'Processing...' : 'Process Refund'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Sales;


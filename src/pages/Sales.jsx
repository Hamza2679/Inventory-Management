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
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import DateDisplay from '../components/DateDisplay';
import EthiopianDatePicker from '../components/EthiopianDatePicker';
import { useGetSalesQuery, useRefundSaleMutation } from '../store/api/salesApi';
import { ethiopianToGregorianString, formatEthiopianDateDisplay, parseEthiopianDateISO } from '../utils/ethiopianDate';

const Sales = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const { data: salesData, isLoading } = useGetSalesQuery();
  const [refundSale, { isLoading: isRefunding }] = useRefundSaleMutation();
  
  // Date filter state (Ethiopian dates in YYYY-MM-DD format)
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  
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
    
    // Date filter (convert Ethiopian dates to Gregorian for comparison)
    if (fromDate || toDate) {
      const saleDate = sale.saleDate || sale.createdAt;
      if (!saleDate) return false; // Exclude sales without dates if filtering
      
      const saleDateObj = saleDate instanceof Date ? saleDate : new Date(saleDate);
      
      // Convert Ethiopian filter dates to Gregorian for comparison
      let fromDateObj = null;
      let toDateObj = null;
      
      if (fromDate) {
        const gregFromDate = ethiopianToGregorianString(fromDate);
        if (gregFromDate) {
          fromDateObj = new Date(gregFromDate);
          fromDateObj.setHours(0, 0, 0, 0);
        }
      }
      
      if (toDate) {
        const gregToDate = ethiopianToGregorianString(toDate);
        if (gregToDate) {
          toDateObj = new Date(gregToDate);
          toDateObj.setHours(23, 59, 59, 999);
        }
      }
      
      saleDateObj.setHours(0, 0, 0, 0);
      
      if (fromDateObj && saleDateObj < fromDateObj) return false;
      if (toDateObj && saleDateObj > toDateObj) return false;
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

  // Calculate profit for a sale
  // Uses net_quantity (quantity - refunded_quantity) to match backend calculations
  const calculateProfit = (sale) => {
    const salePrice = parseFloat(sale.salePrice || sale.unitPrice || sale.sale_price || 0);
    const costPrice = parseFloat(sale.costPrice || sale.cost_price || 0);
    const totalQuantity = parseInt(sale.quantity || 0);
    const refundedQuantity = parseInt(sale.refundQuantity || sale.refund_quantity || 0);
    
    // Use net_quantity from backend if available, otherwise calculate it
    const netQuantity = sale.net_quantity !== undefined 
      ? parseInt(sale.net_quantity || 0)
      : Math.max(0, totalQuantity - refundedQuantity);
    
    const profitPerUnit = salePrice - costPrice;
    // Calculate profit based on net quantity (excluding refunded items)
    const totalProfit = profitPerUnit * netQuantity;
    const margin = salePrice > 0 ? ((profitPerUnit / salePrice) * 100) : 0;
    
    return {
      perUnit: profitPerUnit,
      total: totalProfit,
      margin: margin,
      hasCost: costPrice > 0,
      netQuantity: netQuantity,
      totalQuantity: totalQuantity,
      refundedQuantity: refundedQuantity
    };
  };

  const handleOpenRefundDialog = (sale) => {
    setSelectedSale(sale);
    setRefundFormData({
      quantity: sale.quantity.toString(),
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
    
    if (!refundFormData.quantity || parseFloat(refundFormData.quantity) <= 0) {
      setRefundError('Quantity must be greater than 0');
      return;
    }
    
    if (parseFloat(refundFormData.quantity) > selectedSale.quantity) {
      setRefundError(`Quantity cannot exceed ${selectedSale.quantity}`);
      return;
    }
    
    if (!refundFormData.reason || refundFormData.reason.trim() === '') {
      setRefundError('Please provide a reason for the refund');
      return;
    }

    try {
      await refundSale({
        saleId: selectedSale.id,
        refundData: {
          quantity: parseInt(refundFormData.quantity),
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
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
            {sortedSales.map((sale) => (
              <ListItem 
                key={sale.id}
                sx={{
                  ...(sale.isRefunded && {
                    backgroundColor: 'error.light',
                    opacity: 0.9,
                    borderLeft: '4px solid',
                    borderLeftColor: 'error.main',
                    borderRadius: '4px',
                    mb: 0.5,
                    '&:hover': {
                      backgroundColor: 'error.light',
                      opacity: 1,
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
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {sale.productName}
                      </Typography>
                      {(() => {
                        const netQty = sale.net_quantity !== undefined 
                          ? sale.net_quantity 
                          : (sale.quantity - (sale.refundQuantity || sale.refund_quantity || 0));
                        const totalQty = sale.quantity;
                        const refundedQty = sale.refundQuantity || sale.refund_quantity || 0;
                        
                        // Show net quantity with refund info if applicable
                        if (refundedQty > 0) {
                          return (
                            <>
                              <Chip 
                                label={`Net Qty: ${netQty} of ${totalQty}`} 
                                size="small" 
                                color="warning"
                                title={`${refundedQty} units refunded`}
                              />
                              <Chip 
                                label="Refunded" 
                                size="small" 
                                color="error" 
                                icon={<CheckCircle />}
                              />
                            </>
                          );
                        }
                        return <Chip label={`Qty: ${totalQty}`} size="small" />;
                      })()}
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
                              Cost: Br {parseFloat(sale.costPrice || sale.cost_price || 0).toFixed(2)} • 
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
                          Refunded: {sale.refundQuantity || sale.quantity} units • {sale.refundReason ? `Reason: ${sale.refundReason}` : ''}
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
                <Box sx={{ textAlign: 'right', mr: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box>
                    <Typography variant="h6" color={sale.isRefunded ? 'error.main' : 'success.main'} fontWeight="bold">
                    Br {sale.totalPrice?.toFixed(2) || '0.00'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Br {sale.unitPrice?.toFixed(2)} each
                  </Typography>
                  </Box>
                  {!sale.isRefunded && (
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
                inputProps={{ min: 1, max: selectedSale.quantity }}
                helperText={`Maximum: ${selectedSale.quantity} units`}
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
                  This will restore {refundFormData.quantity || 0} units to inventory and mark this sale as refunded.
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
            disabled={isRefunding}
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


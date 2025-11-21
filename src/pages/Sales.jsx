import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Card,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  Avatar,
  ListItemText,
  Chip,
  Grid,
} from '@mui/material';
import {
  AddShoppingCart,
  Search,
  ShoppingCart,
  DateRange,
} from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import { useGetSalesQuery } from '../store/api/salesApi';
import { format } from 'date-fns';

const Sales = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const { data: salesData, isLoading } = useGetSalesQuery();

  const sales = salesData?.data || [];

  const filteredSales = sales.filter((sale) => {
    return (
      sale.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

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
              variant="outlined"
              startIcon={<DateRange />}
              sx={{ height: '56px' }}
            >
              Filter by Date
            </Button>
          </Grid>
        </Grid>
      </Card>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>Loading sales...</Typography>
        </Box>
      )}

      {!isLoading && filteredSales.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <ShoppingCart sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No sales found
          </Typography>
        </Card>
      )}

      {!isLoading && filteredSales.length > 0 && (
        <Card>
          <List>
            {filteredSales.map((sale) => (
              <ListItem key={sale.id}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <ShoppingCart />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {sale.productName}
                      </Typography>
                      <Chip label={`Qty: ${sale.quantity}`} size="small" />
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" color="text.secondary">
                        Customer: {sale.customerName} • Contact: {sale.customerContact}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Date: {sale.saleDate ? format(new Date(sale.saleDate), 'MMM dd, yyyy') : 'N/A'} • Sold by: {sale.soldBy}
                      </Typography>
                    </>
                  }
                />
                <Box sx={{ textAlign: 'right', mr: 2 }}>
                  <Typography variant="h6" color="success.main" fontWeight="bold">
                    Br {sale.totalPrice?.toFixed(2) || '0.00'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Br {sale.unitPrice?.toFixed(2)} each
                  </Typography>
                </Box>
              </ListItem>
            ))}
          </List>
        </Card>
      )}
    </DashboardLayout>
  );
};

export default Sales;


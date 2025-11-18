import React from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Inventory2,
  AttachMoney,
  Category,
  Analytics,
  ShoppingCart,
  Warning,
} from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import DashboardCard from '../components/DashboardCard';
import { useGetProductsQuery } from '../store/api/productsApi';

const Dashboard = () => {
  const { data: products = [], isLoading } = useGetProductsQuery();

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, product) => sum + (product.price || 0), 0);
  const categories = new Set(products.map((p) => p.category)).size;
  const averagePrice =
    totalProducts > 0 ? (totalValue / totalProducts).toFixed(2) : '0.00';

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2, mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Total Products"
            value={totalProducts.toString()}
            icon={Inventory2}
            color="#0CC7E8"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Total Value"
            value={`$${totalValue.toFixed(2)}`}
            icon={AttachMoney}
            color="#4caf50"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Categories"
            value={categories.toString()}
            icon={Category}
            color="#ff9800"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Average Price"
            value={`$${averagePrice}`}
            icon={Analytics}
            color="#9c27b0"
          />
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            Recent Activity
          </Typography>
          <List>
            <ListItem>
              <ListItemIcon>
                <ShoppingCart color="success" />
              </ListItemIcon>
              <ListItemText
                primary="New sale recorded"
                secondary="Product: Laptop - Quantity: 2"
              />
              <Typography variant="caption" color="text.secondary">
                2 min ago
              </Typography>
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <Inventory2 color="primary" />
              </ListItemIcon>
              <ListItemText
                primary="Stock updated"
                secondary="Product: Mouse - New quantity: 50"
              />
              <Typography variant="caption" color="text.secondary">
                15 min ago
              </Typography>
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <Warning color="warning" />
              </ListItemIcon>
              <ListItemText
                primary="Low stock alert"
                secondary="Product: Keyboard - Quantity: 5"
              />
              <Typography variant="caption" color="text.secondary">
                1 hour ago
              </Typography>
            </ListItem>
          </List>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default Dashboard;


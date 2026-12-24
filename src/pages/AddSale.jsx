import { ArrowBack, Add, Clear, Delete, Inventory2, Save } from '@mui/icons-material';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CircularProgress,
  Grid,
  IconButton,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { nanoid } from '@reduxjs/toolkit';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import DayChoice from '../components/DayChoice';
import ImageModal from '../components/ImageModal';
import apiService from '../services/api';
import { useGetProductsQuery } from '../store/api/productsApi';
import { useCreateCreditMutation } from '../store/api/creditsApi';
import { useCreateSaleMutation } from '../store/api/salesApi';
import { ethiopianBusinessDay } from '../utils/businessDate';
import { ethiopianToGregorianString } from '../utils/ethiopianDate';
import { sortByLabel } from '../utils/sorting';

const AddSale = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isCredit = searchParams.get('credit') === '1';
  const [createSale, { isLoading: isSavingSale }] = useCreateSaleMutation();
  const [createCredit, { isLoading: isSavingCredit }] = useCreateCreditMutation();
  const isLoading = isSavingSale || isSavingCredit;
  const [paidNow, setPaidNow] = useState('');
  // The same credit sent twice (double click, lost connection) is saved once
  const [requestId] = useState(() => nanoid());
  
  // Sale items array - stores all products in the sale
  const [saleItems, setSaleItems] = useState([]);
  
  // Current item being added (product selection form)
  const [currentItem, setCurrentItem] = useState({
    product_id: '',
    quantity: '',
    sale_price: '',
  });
  
  // Customer info (shared across all items)
  const [customerInfo, setCustomerInfo] = useState({
    customer_name: '',
    customer_contact: '',
  });
  
  // Day of the sale in the Ethiopian calendar; '' means today
  const [saleDay, setSaleDay] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageProductName, setSelectedImageProductName] = useState(null);
  
  // Filter states
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]); // Array of category IDs representing hierarchy path
  const [selectedBrandId, setSelectedBrandId] = useState('');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  
  // Derive selectedCategoryId from the deepest category in the path
  const selectedCategoryId = selectedCategoryPath.length > 0 
    ? selectedCategoryPath[selectedCategoryPath.length - 1] 
    : '';
  
  // Helper function to normalize IDs
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
  };

  // Calculate selling price: use selling_price if available, otherwise calculate as base price × 1.35
  // Round to nearest whole number (no decimals)
  const calculateSellingPrice = (product) => {
    if (!product) return 0;
    
    try {
      // Use existing selling_price if available (check both fields for compatibility)
      const existingPrice = product.selling_price || product.sale_price;
      if (existingPrice) {
        const price = parseFloat(existingPrice);
        if (!isNaN(price) && price >= 0) {
          return Math.round(price);
        }
      }
      
      // Otherwise calculate: base price × 1.35, then round to nearest
      const basePrice = product.price ? parseFloat(product.price) : 0;
      if (!isNaN(basePrice) && basePrice >= 0) {
        return Math.round(basePrice * 1.35);
      }
      
      return 0;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error calculating selling price:', error);
      }
      return 0;
    }
  };

  // Load filtered products using RTK Query (backend filtering)
  const { data: products = [], isLoading: productsLoading } = useGetProductsQuery({
    category_id: selectedCategoryId || undefined,
    brand_id: selectedBrandId || undefined,
    include_descendants: true, // default behavior - include nested categories
  });

  // Sort products alphabetically for the autocomplete
  const sortedProducts = sortByLabel(products);

  // Helper functions for cascading category selection
  const getRootCategories = () => {
    const rootCats = categories.filter(cat => !cat.parent_id || cat.parent_id === null);
    return sortByLabel(rootCats);
  };

  const getChildren = (parentId) => {
    const parentIdNum = normalizeId(parentId);
    const children = categories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      return catParentId === parentIdNum;
    });
    return sortByLabel(children);
  };

  const getAllDescendants = (categoryId) => {
    const categoryIdNum = normalizeId(categoryId);
    const descendants = [];
    const directChildren = getChildren(categoryId);
    
    directChildren.forEach(child => {
      descendants.push(child);
      descendants.push(...getAllDescendants(child.id));
    });
    
    return descendants;
  };

  const getCategoryIdsToFilter = () => {
    if (!selectedCategoryId) return null;
    const selectedId = normalizeId(selectedCategoryId);
    const descendants = getAllDescendants(selectedId);
    const allIds = [selectedId, ...descendants.map(d => normalizeId(d.id))];
    return allIds;
  };

  // Load categories and brands
  useEffect(() => {
    const loadData = async () => {
      try {
        const [catsData, brandsData] = await Promise.all([
          apiService.getCategories(null, true), // flat=true for unlimited hierarchy
          apiService.getBrands(),
        ]);
        setCategories(catsData);
        setBrands(brandsData);
        setAvailableBrands(sortByLabel(brandsData));
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('Error loading categories and brands:', err);
        }
      }
    };
    loadData();
  }, []);

  // Handle category selection at a specific level
  const handleCategorySelect = (categoryId, level) => {
    // Truncate path to selected level and add new selection
    const newPath = selectedCategoryPath.slice(0, level);
    if (categoryId) {
      newPath[level] = categoryId;
    }
    setSelectedCategoryPath(newPath);
    setSelectedBrandId(''); // Reset brand when category changes
  };

  // Filter available brands based on deepest selected category
  useEffect(() => {
    if (!selectedCategoryId) {
      // Show all brands when no category is selected, sorted alphabetically
      setAvailableBrands(sortByLabel(brands));
      return;
    }

    // Get brands for the deepest selected category
    const categoryIdsToMatch = getCategoryIdsToFilter();
    if (!categoryIdsToMatch) {
      setAvailableBrands(sortByLabel(brands));
      return;
    }

    // Filter brands that belong to the selected category or any of its descendants
    const filtered = brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return categoryIdsToMatch.includes(brandCategoryId);
    });
    // Sort filtered brands alphabetically
    setAvailableBrands(sortByLabel(filtered));

    // Reset selected brand if it doesn't belong to the new category
    if (selectedBrandId) {
      const selectedBrand = brands.find(b => normalizeId(b.id) === normalizeId(selectedBrandId));
      if (selectedBrand) {
        const brandCategoryId = normalizeId(selectedBrand.category_id);
        if (!categoryIdsToMatch.includes(brandCategoryId)) {
          setSelectedBrandId('');
        }
      } else {
        setSelectedBrandId('');
      }
    }
  }, [selectedCategoryId, brands, categories]);

  // Clear all filters
  const handleClearFilters = () => {
    setSelectedCategoryPath([]);
    setSelectedBrandId('');
  };

  const handleCurrentItemChange = (e) => {
    const { name, value } = e.target;
    setCurrentItem(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleCustomerInfoChange = (e) => {
    const { name, value } = e.target;
    setCustomerInfo(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  // Add item to sale items list
  const handleAddItem = () => {
    setErrorMessage('');

    // Validation
    if (!currentItem.product_id) {
      setErrorMessage('Please select a product');
      return;
    }
    if (!currentItem.quantity || parseFloat(currentItem.quantity) <= 0) {
      setErrorMessage('Quantity must be greater than 0');
      return;
    }
    if (!currentItem.sale_price || parseFloat(currentItem.sale_price) < 0) {
      setErrorMessage('Sale price must be >= 0');
      return;
    }

    // Find the product object
    const product = sortedProducts.find(p => p.id === parseInt(currentItem.product_id));
    if (!product) {
      setErrorMessage('Product not found');
      return;
    }

    // Add to sale items
    const newItem = {
      product_id: parseInt(currentItem.product_id),
      product: product,
      quantity: parseInt(currentItem.quantity),
      sale_price: Math.round(parseFloat(currentItem.sale_price)),
    };

    setSaleItems(prev => [...prev, newItem]);
    
    // Reset current item form
    setCurrentItem({
      product_id: '',
      quantity: '',
      sale_price: '',
    });
    setSelectedProduct(null);
  };

  // Remove item from sale items list
  const handleRemoveItem = (index) => {
    setSaleItems(prev => prev.filter((_, i) => i !== index));
  };

  const submitCredit = async () => {
    const customerName = customerInfo.customer_name.trim();
    if (customerName.length < 2) {
      setErrorMessage('Please write the customer name. It is needed for credit.');
      return;
    }
    if (Number(paidNow || 0) < 0 || Number(paidNow || 0) >= grandTotal) {
      setErrorMessage('If everything is paid now, choose "Paid" instead of "On credit"');
      return;
    }
    try {
      const credit = await createCredit({
        request_id: requestId,
        customer_name: customerName,
        customer_contact: customerInfo.customer_contact.trim(),
        paid_now: Number(paidNow || 0),
        ...(saleDay && { taken_on: ethiopianToGregorianString(saleDay) }),
        items: saleItems.map((item) => ({ product_id: item.product_id, quantity: item.quantity, price: item.sale_price })),
      }).unwrap();
      navigate(`/credits?credit=${credit.id}`);
    } catch (err) {
      setErrorMessage(err?.data?.message || 'The connection was lost. Please try again; it will not be saved twice.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation - must have at least one item
    if (saleItems.length === 0) {
      setErrorMessage('Please add at least one product to the sale');
      return;
    }

    if (saleDay > ethiopianBusinessDay()) {
      setErrorMessage('The date cannot be in the future');
      return;
    }

    if (isCredit) {
      await submitCredit();
      return;
    }

    let saleData;
    try {
      // Determine format: single product (backward compatible) or multiple products
      if (saleItems.length === 1) {
        // Single product format (backward compatible)
        saleData = {
          product_id: saleItems[0].product_id,
          quantity: saleItems[0].quantity,
          sale_price: saleItems[0].sale_price,
        };
      } else {
        // Multiple products format
        saleData = {
          items: saleItems.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity,
            sale_price: item.sale_price,
          })),
        };
      }
      
      // Only include customer fields if they have values
      if (customerInfo.customer_name && customerInfo.customer_name.trim()) {
        saleData.customer_name = customerInfo.customer_name.trim();
      }
      if (customerInfo.customer_contact && customerInfo.customer_contact.trim()) {
        saleData.customer_contact = customerInfo.customer_contact.trim();
      }

      if (saleDay) {
        saleData.sale_date = ethiopianToGregorianString(saleDay);
      }

      await createSale(saleData).unwrap();
      navigate('/sales');
    } catch (err) {
      // Enhanced error message handling
      let errorMsg = err?.data?.message || err?.message || 'Failed to create sale';
      
      // If error contains details about which product failed, include that
      if (err?.data?.errors) {
        const errorDetails = Array.isArray(err.data.errors) 
          ? err.data.errors.map((item) => item?.msg || item).join(', ')
          : typeof err.data.errors === 'object'
          ? JSON.stringify(err.data.errors)
          : err.data.errors;
        errorMsg = `${errorMsg}${errorDetails ? `: ${errorDetails}` : ''}`;
      }
      
      // If error contains product information, include it
      if (err?.data?.product_id || err?.data?.product_name) {
        const productInfo = err.data.product_name || `Product ID: ${err.data.product_id}`;
        errorMsg = `${errorMsg} (${productInfo})`;
      }
      
      setErrorMessage(errorMsg);
      
      // Log full error in development mode for debugging
      if (import.meta.env.DEV) {
        console.error('Sale creation error:', err);
        console.error('Sale data sent:', saleData);
      }
    }
  };

  // Calculate subtotal for current item (rounded to nearest whole number)
  const currentItemSubtotal = currentItem.quantity && currentItem.sale_price
    ? Math.round(parseFloat(currentItem.quantity) * parseFloat(currentItem.sale_price))
    : 0;

  // Calculate grand total (sum of all items)
  const grandTotal = saleItems.reduce((sum, item) => {
    const subtotal = item.quantity * item.sale_price;
    return sum + subtotal;
  }, 0);

  return (
    <DashboardLayout>
      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        imageUrl={selectedImage}
        productName={selectedImageProductName}
      />
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/sales')}
          sx={{ mb: 2 }}
        >
          Back to Sales
        </Button>
        <Typography variant="h4" fontWeight="bold">
          {isCredit ? 'New Credit' : 'Record New Sale'}
        </Typography>
      </Box>

      <Card sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            {/* Category and Brand Filters */}
            <Grid item xs={12}>
              <Box sx={{ mb: 2, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Filter Products
                </Typography>
                <Grid container spacing={2}>
                  {/* Level 1: Root Categories (always visible) */}
                  <Grid item xs={12} md={selectedCategoryId ? 4 : 6}>
                    <TextField
                      fullWidth
                      select
                      label="Category Level 1"
                      value={selectedCategoryPath[0] || ''}
                      onChange={(e) => handleCategorySelect(e.target.value, 0)}
                    >
                      <MenuItem value="">All Categories</MenuItem>
                      {getRootCategories().map((category) => (
                        <MenuItem key={category.id} value={category.id}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  {/* Dynamic Subcategory Filters (Level 2, 3, 4, etc.) */}
                  {selectedCategoryPath.map((parentCategoryId, level) => {
                    const parentCategory = categories.find(c => normalizeId(c.id) === normalizeId(parentCategoryId));
                    if (!parentCategory) return null;

                    const children = getChildren(parentCategoryId);
                    if (children.length === 0) return null;

                    return (
                      <Grid item xs={12} md={4} key={`level-${level + 2}`}>
                        <TextField
                          fullWidth
                          select
                          label={`Category Level ${level + 2}${parentCategory ? ` - ${parentCategory.name}` : ''}`}
                          value={selectedCategoryPath[level + 1] || ''}
                          onChange={(e) => handleCategorySelect(e.target.value, level + 1)}
                        >
                          <MenuItem value="">All Subcategories</MenuItem>
                          {children.map((category) => (
                            <MenuItem key={category.id} value={category.id}>
                              {category.name}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    );
                  })}

                  {/* Brand Filter (shown when any category is selected) */}
                  {selectedCategoryId && (
                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        select
                        label="Brand"
                        value={selectedBrandId}
                        onChange={(e) => setSelectedBrandId(e.target.value)}
                        disabled={availableBrands.length === 0}
                      >
                        <MenuItem value="">All Brands</MenuItem>
                        {availableBrands.map((brand) => (
                          <MenuItem key={brand.id} value={brand.id}>
                            {brand.name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  )}

                  {/* Clear All Filters Button */}
                  {(selectedCategoryPath.length > 0 || selectedBrandId) && (
                    <Grid item xs={12} md={selectedCategoryId ? 12 : 6}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<Clear />}
                        onClick={handleClearFilters}
                        sx={{ height: '56px' }}
                      >
                        Clear All Filters
                      </Button>
                    </Grid>
                  )}
                </Grid>
              </Box>
            </Grid>

            {/* Product Autocomplete */}
            <Grid item xs={12}>
              <Autocomplete
                options={sortedProducts}
                getOptionLabel={(option) => {
                  if (!option) return '';
                  try {
                    const name = option.name || 'Unknown Product';
                    const sellingPrice = calculateSellingPrice(option);
                    const priceDisplay = (sellingPrice || 0).toString();
                    const category = option.category_name ? ` [${option.category_name}]` : '';
                    return `${name}${category} - Br ${priceDisplay}`;
                  } catch (error) {
                    if (import.meta.env.DEV) {
                      console.error('Error in getOptionLabel:', error);
                    }
                    return option.name || 'Unknown Product';
                  }
                }}
                isOptionEqualToValue={(option, value) => option?.id === value?.id}
                value={selectedProduct}
                onChange={(event, newValue) => {
                  setSelectedProduct(newValue);
                  if (newValue) {
                    setCurrentItem(prev => ({
                      ...prev,
                      product_id: newValue.id,
                      sale_price: '', // Don't auto-fill, just show as hint
                    }));
                  } else {
                    setCurrentItem(prev => ({
                      ...prev,
                      product_id: '',
                      sale_price: '',
                    }));
                  }
                }}
                loading={productsLoading}
                disabled={productsLoading}
                renderOption={(props, option) => {
                  const imageUrl = option.image_url || option.imageUrl;
                  return (
                    <Box component="li" {...props} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      {imageUrl ? (
                        <Avatar 
                          src={imageUrl} 
                          sx={{ 
                            width: 40, 
                            height: 40,
                            cursor: 'pointer',
                            '&:hover': {
                              opacity: 0.8,
                              transform: 'scale(1.1)',
                              transition: 'all 0.2s',
                            }
                          }} 
                          variant="rounded"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedImage(imageUrl);
                            setSelectedImageProductName(option.name || 'Unknown Product');
                            setImageModalOpen(true);
                          }}
                        />
                      ) : (
                        <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                          <Inventory2 />
                        </Avatar>
                      )}
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body1" fontWeight="medium">
                          {option.name || 'Unknown Product'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {option.category_name ? `[${option.category_name}]` : ''} Br {option.price ? parseFloat(option.price).toFixed(2) : '0.00'}
                        </Typography>
                      </Box>
                    </Box>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Product *"
                    error={!!errorMessage && !currentItem.product_id}
                    helperText={productsLoading ? 'Loading products...' : sortedProducts.length === 0 ? (selectedCategoryId || selectedBrandId ? 'No products found with selected filters' : 'No products available') : ''}
                  />
                )}
                noOptionsText={productsLoading ? 'Loading...' : (selectedCategoryId || selectedBrandId ? 'No products found with selected filters' : 'No products found')}
              />
              {errorMessage && sortedProducts.length === 0 && !productsLoading && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {errorMessage}
                </Alert>
              )}
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Quantity *"
                name="quantity"
                type="number"
                value={currentItem.quantity}
                onChange={handleCurrentItemChange}
                inputProps={{ min: 1, step: 1 }}
                error={!!errorMessage && (!currentItem.quantity || parseFloat(currentItem.quantity) <= 0)}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Sale Price (per unit) *"
                name="sale_price"
                type="number"
                value={currentItem.sale_price}
                onChange={(e) => {
                  const value = e.target.value;
                  setErrorMessage('');
                  
                  // If empty, allow it (user might be clearing the field)
                  if (value === '' || value === null || value === undefined) {
                    setCurrentItem(prev => ({ ...prev, sale_price: '' }));
                    return;
                  }
                  
                  // Round to nearest whole number if valid number
                  const numValue = parseFloat(value);
                  if (!isNaN(numValue)) {
                    const rounded = Math.round(numValue);
                    setCurrentItem(prev => ({ ...prev, sale_price: rounded }));
                  } else {
                    // Invalid input, keep previous value
                    return;
                  }
                }}
                inputProps={{ min: 0, step: 1 }}
                error={!!errorMessage && (!currentItem.sale_price || parseFloat(currentItem.sale_price) < 0)}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Br</Typography>,
                }}
                placeholder={selectedProduct ? `Suggested: Br ${calculateSellingPrice(selectedProduct)}` : 'Enter sale price'}
                helperText={selectedProduct 
                  ? `Suggested price: Br ${calculateSellingPrice(selectedProduct)} (will be rounded to nearest whole number)`
                  : 'Price will be rounded to nearest whole number'}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={handleAddItem}
                  fullWidth
                  sx={{ height: '56px' }}
                >
                  Add to Sale
                </Button>
              </Box>
            </Grid>

            {/* Current Item Subtotal */}
            {currentItem.product_id && currentItem.quantity && currentItem.sale_price && (
              <Grid item xs={12}>
                <Card sx={{ p: 2, bgcolor: 'info.light', color: 'info.contrastText' }}>
                  <Typography variant="body1" fontWeight="medium">
                    Current Item Subtotal: Br {currentItemSubtotal}
                  </Typography>
                  <Typography variant="body2">
                    {currentItem.quantity || 0} × Br {currentItem.sale_price ? (isNaN(parseFloat(currentItem.sale_price)) ? 0 : Math.round(parseFloat(currentItem.sale_price))) : 0} = Br {currentItemSubtotal}
                  </Typography>
                </Card>
              </Grid>
            )}
            
            {/* Show suggested price hint when product and quantity are selected but price is not entered */}
            {currentItem.product_id && currentItem.quantity && !currentItem.sale_price && selectedProduct && (
              <Grid item xs={12}>
                <Card sx={{ p: 2, bgcolor: 'info.light', color: 'info.contrastText' }}>
                  <Typography variant="body2">
                    Suggested price: Br {calculateSellingPrice(selectedProduct)} per unit
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    Enter the sale price above to see the subtotal
                  </Typography>
                </Card>
              </Grid>
            )}

            {/* Sale Items Table */}
            {saleItems.length > 0 && (
              <Grid item xs={12}>
                <Card sx={{ p: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Sale Items ({saleItems.length})
                  </Typography>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell align="right">Quantity</TableCell>
                          <TableCell align="right">Unit Price</TableCell>
                          <TableCell align="right">Subtotal</TableCell>
                          <TableCell align="center">Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {saleItems.map((item, index) => {
                          const subtotal = item.quantity * item.sale_price;
                          const imageUrl = item.product?.image_url || item.product?.imageUrl;
                          return (
                            <TableRow key={index}>
                              <TableCell>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  {imageUrl ? (
                                    <Avatar
                                      src={imageUrl}
                                      sx={{ width: 40, height: 40, cursor: 'pointer' }}
                                      variant="rounded"
                                      onClick={() => {
                                        setSelectedImage(imageUrl);
                                        setSelectedImageProductName(item.product?.name || 'Unknown Product');
                                        setImageModalOpen(true);
                                      }}
                                    />
                                  ) : (
                                    <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                                      <Inventory2 />
                                    </Avatar>
                                  )}
                                  <Box>
                                    <Typography variant="body1" fontWeight="medium">
                                      {item.product?.name || 'Unknown Product'}
                                    </Typography>
                                    {item.product?.category_name && (
                                      <Typography variant="body2" color="text.secondary">
                                        {item.product.category_name}
                                      </Typography>
                                    )}
                                  </Box>
                                </Box>
                              </TableCell>
                              <TableCell align="right">{item.quantity}</TableCell>
                              <TableCell align="right">Br {item.sale_price}</TableCell>
                              <TableCell align="right">
                                <Typography variant="body1" fontWeight="medium">
                                  Br {subtotal}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">
                                <IconButton
                                  color="error"
                                  size="small"
                                  onClick={() => handleRemoveItem(index)}
                                >
                                  <Delete />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Card>
              </Grid>
            )}

            {/* Grand Total */}
            {saleItems.length > 0 && (
              <Grid item xs={12}>
                <Card sx={{ p: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                  <Typography variant="h6" fontWeight="bold">
                    Grand Total: Br {grandTotal}
                  </Typography>
                  <Typography variant="body2">
                    {saleItems.length} item{saleItems.length !== 1 ? 's' : ''} • Total: Br {grandTotal}
                  </Typography>
                </Card>
              </Grid>
            )}

            {/* Paid or on credit */}
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
                Payment
              </Typography>
              <ToggleButtonGroup
                exclusive
                color="primary"
                value={isCredit ? 'credit' : 'paid'}
                onChange={(event, value) => {
                  if (!value) return;
                  setErrorMessage('');
                  setSearchParams(value === 'credit' ? { credit: '1' } : {}, { replace: true });
                }}
                aria-label="Payment"
              >
                <ToggleButton value="paid">Paid</ToggleButton>
                <ToggleButton value="credit">On credit (ብድር)</ToggleButton>
              </ToggleButtonGroup>
              {isCredit && (
                <>
                  <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                    The goods leave the stock now. It becomes a sale on the day it is fully paid.
                  </Typography>
                  <TextField
                    fullWidth
                    label="Paid now (optional)"
                    type="number"
                    value={paidNow}
                    onChange={(e) => {
                      setPaidNow(e.target.value);
                      setErrorMessage('');
                    }}
                    inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
                    InputProps={{ startAdornment: <Typography sx={{ mr: 1 }}>Br</Typography> }}
                  />
                </>
              )}
            </Grid>

            <Grid item xs={12} md={6}>
              <DayChoice
                title={isCredit ? 'Date the goods were taken' : 'Sale date'}
                sentence={isCredit ? 'This credit will be saved on' : 'This sale will be saved on'}
                value={saleDay}
                onChange={(day) => {
                  setSaleDay(day);
                  setErrorMessage('');
                }}
              />
            </Grid>

            {/* Customer Information */}
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Customer Information{isCredit ? '' : ' (Optional)'}
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={isCredit ? 'Customer Name *' : 'Customer Name (Optional)'}
                name="customer_name"
                value={customerInfo.customer_name}
                onChange={handleCustomerInfoChange}
                helperText={isCredit ? 'Needed for credit' : 'Leave blank if customer information is not available'}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Customer Contact (Optional)"
                name="customer_contact"
                value={customerInfo.customer_contact}
                onChange={handleCustomerInfoChange}
                placeholder="Email or phone number"
                helperText="Leave blank if customer information is not available"
              />
            </Grid>

            {errorMessage && (
              <Grid item xs={12}>
                <Alert severity="error">{errorMessage}</Alert>
              </Grid>
            )}

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/sales')}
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
                  {isLoading ? 'Recording...' : isCredit ? 'Save Credit' : 'Record Sale'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Card>
    </DashboardLayout>
  );
};

export default AddSale;


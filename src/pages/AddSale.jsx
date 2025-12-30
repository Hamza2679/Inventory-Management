import { ArrowBack, Clear, Inventory2, Save } from '@mui/icons-material';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CircularProgress,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import ImageModal from '../components/ImageModal';
import apiService from '../services/api';
import { useGetProductsQuery } from '../store/api/productsApi';
import { useCreateSaleMutation } from '../store/api/salesApi';

const AddSale = () => {
  const navigate = useNavigate();
  const [createSale, { isLoading, error }] = useCreateSaleMutation();
  
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    sale_price: '',
    customer_name: '',
    customer_contact: '',
  });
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
  
  // Load filtered products using RTK Query (backend filtering)
  const { data: products = [], isLoading: productsLoading } = useGetProductsQuery({
    category_id: selectedCategoryId || undefined,
    brand_id: selectedBrandId || undefined,
    include_descendants: true, // default behavior - include nested categories
  });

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

  // Helper functions for cascading category selection
  const getRootCategories = () => {
    return categories.filter(cat => !cat.parent_id || cat.parent_id === null);
  };

  const getChildren = (parentId) => {
    const parentIdNum = normalizeId(parentId);
    return categories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      return catParentId === parentIdNum;
    });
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
        setAvailableBrands(brandsData); // Initially show all brands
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
      // Show all brands when no category is selected
      setAvailableBrands(brands);
      return;
    }

    // Get brands for the deepest selected category
    const categoryIdsToMatch = getCategoryIdsToFilter();
    if (!categoryIdsToMatch) {
      setAvailableBrands(brands);
      return;
    }

    // Filter brands that belong to the selected category or any of its descendants
    const filtered = brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return categoryIdsToMatch.includes(brandCategoryId);
    });
    setAvailableBrands(filtered);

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation
    if (!formData.product_id) {
      setErrorMessage('Please select a product');
      return;
    }
    if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
      setErrorMessage('Quantity must be greater than 0');
      return;
    }
    if (!formData.sale_price || parseFloat(formData.sale_price) < 0) {
      setErrorMessage('Sale price must be >= 0');
      return;
    }

    try {
      const saleData = {
        product_id: parseInt(formData.product_id),
        quantity: parseInt(formData.quantity),
        sale_price: parseFloat(formData.sale_price),
      };
      
      // Only include customer fields if they have values
      if (formData.customer_name && formData.customer_name.trim()) {
        saleData.customer_name = formData.customer_name.trim();
      }
      if (formData.customer_contact && formData.customer_contact.trim()) {
        saleData.customer_contact = formData.customer_contact.trim();
      }

      await createSale(saleData).unwrap();
      navigate('/sales');
    } catch (err) {
      setErrorMessage(err?.data?.message || err?.message || 'Failed to create sale');
    }
  };

  // Calculate total (rounded to nearest whole number)
  const total = formData.quantity && formData.sale_price
    ? Math.round(parseFloat(formData.quantity) * parseFloat(formData.sale_price))
    : 0;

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
          Record New Sale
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
                options={products}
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
                    try {
                      const calculatedPrice = calculateSellingPrice(newValue);
                      setFormData(prev => ({
                        ...prev,
                        product_id: newValue.id,
                        sale_price: calculatedPrice || 0,
                      }));
                    } catch (error) {
                      if (import.meta.env.DEV) {
                        console.error('Error setting product price:', error);
                      }
                      setFormData(prev => ({
                        ...prev,
                        product_id: newValue.id,
                        sale_price: 0,
                      }));
                    }
                  } else {
                    setFormData(prev => ({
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
                    required
                    error={!!errorMessage && !formData.product_id}
                    helperText={productsLoading ? 'Loading products...' : products.length === 0 ? (selectedCategoryId || selectedBrandId ? 'No products found with selected filters' : 'No products available') : ''}
                  />
                )}
                noOptionsText={productsLoading ? 'Loading...' : (selectedCategoryId || selectedBrandId ? 'No products found with selected filters' : 'No products found')}
              />
              {errorMessage && products.length === 0 && !productsLoading && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {errorMessage}
                </Alert>
              )}
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Quantity *"
                name="quantity"
                type="number"
                value={formData.quantity}
                onChange={handleChange}
                required
                inputProps={{ min: 1, step: 1 }}
                error={!!errorMessage && (!formData.quantity || parseFloat(formData.quantity) <= 0)}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Sale Price (per unit) *"
                name="sale_price"
                type="number"
                value={formData.sale_price}
                onChange={(e) => {
                  const value = e.target.value;
                  setErrorMessage('');
                  
                  // If empty, allow it (user might be clearing the field)
                  if (value === '' || value === null || value === undefined) {
                    setFormData(prev => ({ ...prev, sale_price: '' }));
                    return;
                  }
                  
                  // Round to nearest whole number if valid number
                  const numValue = parseFloat(value);
                  if (!isNaN(numValue)) {
                    const rounded = Math.round(numValue);
                    setFormData(prev => ({ ...prev, sale_price: rounded }));
                  } else {
                    // Invalid input, keep previous value
                    return;
                  }
                }}
                required
                inputProps={{ min: 0, step: 1 }}
                error={!!errorMessage && (!formData.sale_price || parseFloat(formData.sale_price) < 0)}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Br</Typography>,
                }}
                helperText="Price will be rounded to nearest whole number"
              />
            </Grid>

            <Grid item xs={12}>
              <Card sx={{ p: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                <Typography variant="h6" fontWeight="bold">
                  Total: Br {total}
                </Typography>
                <Typography variant="body2">
                  {formData.quantity || 0} × Br {formData.sale_price ? (isNaN(parseFloat(formData.sale_price)) ? 0 : Math.round(parseFloat(formData.sale_price))) : 0} = Br {total}
                </Typography>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Customer Name (Optional)"
                name="customer_name"
                value={formData.customer_name}
                onChange={handleChange}
                helperText="Leave blank if customer information is not available"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Customer Contact (Optional)"
                name="customer_contact"
                value={formData.customer_contact}
                onChange={handleChange}
                placeholder="Email or phone number"
                helperText="Leave blank if customer information is not available"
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
                  {error?.data?.message || error?.message || 'Failed to create sale'}
                </Alert>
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
                  {isLoading ? 'Recording...' : 'Record Sale'}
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


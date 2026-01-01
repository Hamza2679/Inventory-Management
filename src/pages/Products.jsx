import React, { useState, useEffect } from 'react';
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
  ListItemSecondaryAction,
  IconButton,
  Menu,
  MenuItem,
  CircularProgress,
  Alert,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputLabel,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  Add,
  Inventory2,
  MoreVert,
  Edit,
  Delete,
  Clear,
} from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import ImageModal from '../components/ImageModal';
import { useGetProductsQuery, useDeleteProductMutation, useUpdateProductMutation } from '../store/api/productsApi';
import { AppConstants } from '../utils/constants';
import apiService from '../services/api';
import { validateImageFile, sanitizeFilename } from '../utils/fileValidation';

const Products = () => {
  const navigate = useNavigate();
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]); // Array of category IDs representing hierarchy path
  const [selectedBrandId, setSelectedBrandId] = useState('');
  
  // Derive selectedCategoryId from the deepest category in the path
  const selectedCategoryId = selectedCategoryPath.length > 0 
    ? selectedCategoryPath[selectedCategoryPath.length - 1] 
    : '';
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [productFormData, setProductFormData] = useState({
    name: '',
    category_id: '',
    brand_id: '',
    description: '',
    sku: '',
    unit: '',
    price: '',
  });
  const [productImageFile, setProductImageFile] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  const [productError, setProductError] = useState('');
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageProductName, setSelectedImageProductName] = useState(null);

  const { data: products = [], isLoading, error } = useGetProductsQuery({
    category_id: selectedCategoryId || undefined,
    brand_id: selectedBrandId || undefined,
    include_descendants: true, // default behavior - include nested categories
  });
  const [deleteProduct] = useDeleteProductMutation();
  const [updateProduct] = useUpdateProductMutation();

  // Helper function to normalize IDs
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
  };

  // Helper function for alphabetical sorting
  const sortByName = (items) => {
    return [...items].sort((a, b) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  };

  // Sort products alphabetically
  const sortedProducts = sortByName(products);

  // Helper functions for brand dropdown UI (not for product filtering - backend handles that)
  const getRootCategories = () => {
    const rootCats = categories.filter(cat => !cat.parent_id || cat.parent_id === null);
    return sortByName(rootCats);
  };

  const getChildren = (parentId) => {
    const parentIdNum = normalizeId(parentId);
    const children = categories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      return catParentId === parentIdNum;
    });
    return sortByName(children);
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

  // Products are already filtered by the backend based on selectedCategoryId and selectedBrandId
  // No client-side product filtering needed

  // Load categories and brands for filter dropdowns and edit form
  useEffect(() => {
    const loadData = async () => {
      try {
        const [catsData, brandsData] = await Promise.all([
          apiService.getCategories(null, true),
          apiService.getBrands(),
        ]);
        setCategories(catsData);
        setBrands(brandsData);
        setAvailableBrands(sortByName(brandsData)); // Initially show all brands, sorted alphabetically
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
      setAvailableBrands(sortByName(brands));
      return;
    }

    // Get brands for the deepest selected category
    const categoryIdsToMatch = getCategoryIdsToFilter();
    if (!categoryIdsToMatch) {
      setAvailableBrands(sortByName(brands));
      return;
    }

    // Filter brands that belong to the selected category or any of its descendants
    const filtered = brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return categoryIdsToMatch.includes(brandCategoryId);
    });
    // Sort filtered brands alphabetically
    setAvailableBrands(sortByName(filtered));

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

  // Load brands when category is selected in edit form
  useEffect(() => {
    const loadBrands = async () => {
      if (productFormData.category_id) {
        try {
          const brandList = await apiService.getBrands(productFormData.category_id);
          setBrands(sortByName(brandList)); // Sort brands alphabetically
        } catch (err) {
          if (import.meta.env.DEV) {
            console.error('Error loading brands:', err);
          }
        }
      } else {
        setBrands([]);
      }
    };
    if (editDialogOpen) {
      loadBrands();
    }
  }, [productFormData.category_id, editDialogOpen]);

  // Build nested category options for dropdown
  const buildCategoryOptions = (parentId = null, level = 0) => {
    const children = categories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      const parentIdNum = normalizeId(parentId);
      return catParentId === parentIdNum;
    });
    
    // Sort children alphabetically
    const sortedChildren = sortByName(children);
    
    const options = [];
    sortedChildren.forEach(category => {
      options.push({
        value: category.id,
        label: '  '.repeat(level) + category.name,
        depth: level,
      });
      options.push(...buildCategoryOptions(category.id, level + 1));
    });
    
    return options;
  };

  const handleMenuOpen = (event, product) => {
    setAnchorEl(event.currentTarget);
    setSelectedProduct(product);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedProduct(null);
  };

  const handleEditClick = () => {
    if (selectedProduct) {
      setProductFormData({
        name: selectedProduct.name || '',
        category_id: selectedProduct.category_id ? selectedProduct.category_id.toString() : '',
        brand_id: selectedProduct.brand_id ? selectedProduct.brand_id.toString() : '',
        description: selectedProduct.description || '',
        sku: selectedProduct.sku || '',
        unit: selectedProduct.unit || '',
        price: selectedProduct.price ? selectedProduct.price.toString() : '',
      });
      setProductImageFile(null);
      setProductImagePreview(selectedProduct.image_url || null);
      setProductError('');
      setEditDialogOpen(true);
      handleMenuClose();
    }
  };

  const handleProductChange = (e) => {
    const { name, value } = e.target;
    setProductFormData(prev => ({ ...prev, [name]: value }));
    setProductError('');
  };

  const handleProductImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Use file validation utility
      const validation = validateImageFile(file);
      
      if (!validation.valid) {
        setProductError(validation.errors[0]);
        return;
      }
      
      // Sanitize filename if needed
      if (file.name !== sanitizeFilename(file.name)) {
        const sanitizedFile = new File([file], sanitizeFilename(file.name), { type: file.type });
        setProductImageFile(sanitizedFile);
      } else {
        setProductImageFile(file);
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setProductImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setProductError('');
    }
  };

  const handleProductSubmit = async () => {
    setProductError('');

    if (!productFormData.name || productFormData.name.trim().length < 2) {
      setProductError('Product name is required (min 2 characters)');
      return;
    }
    if (!productFormData.price || parseFloat(productFormData.price) < 0) {
      setProductError('Valid price is required (must be >= 0)');
      return;
    }

    try {
      const productData = {
        name: productFormData.name.trim(),
        price: parseFloat(productFormData.price),
      };
      
      if (productFormData.category_id) {
        productData.category_id = parseInt(productFormData.category_id);
      }
      if (productFormData.brand_id) {
        productData.brand_id = parseInt(productFormData.brand_id);
      }
      if (productFormData.description) {
        productData.description = productFormData.description.trim() || null;
      }
      if (productFormData.sku) {
        productData.sku = productFormData.sku.trim();
      }
      if (productFormData.unit) {
        productData.unit = productFormData.unit.trim();
      }

      const formData = new FormData();
      Object.keys(productData).forEach((key) => {
        if (productData[key] !== null && productData[key] !== undefined) {
          formData.append(key, productData[key]);
        }
      });
      
      if (productImageFile) {
        formData.append('image', productImageFile);
      }

      await updateProduct({ id: selectedProduct.id, formData }).unwrap();
      setEditDialogOpen(false);
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.data?.message || err?.message || 'Failed to update product';
      const errorDetails = err?.response?.data?.errors ? JSON.stringify(err.response.data.errors) : '';
      setProductError(errorMessage + (errorDetails ? `: ${errorDetails}` : ''));
      if (import.meta.env.DEV) {
        console.error('Product update error:', err);
      }
    }
  };

  const handleDelete = async () => {
    if (selectedProduct) {
      try {
        await deleteProduct(selectedProduct.id).unwrap();
        handleMenuClose();
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('Error deleting product:', err);
        }
      }
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Products
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/products/add')}
        >
          Add Product
        </Button>
      </Box>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" fontWeight="bold">
            Filters
          </Typography>
          {(selectedCategoryPath.length > 0 || selectedBrandId) && (
            <Button
              size="small"
              startIcon={<Clear />}
              onClick={() => {
                setSelectedCategoryPath([]);
                setSelectedBrandId('');
              }}
            >
              Clear All
            </Button>
          )}
        </Box>
        <Grid container spacing={2}>
          {/* Level 1: Root Categories (always visible) */}
          <Grid item xs={12} md={selectedCategoryId ? 6 : 12}>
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

          {/* Brand Filter (shown when any category is selected) */}
          {selectedCategoryId && (
            <Grid item xs={12} md={6}>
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

          {/* Dynamic Subcategory Filters (Level 2, 3, 4, etc.) */}
          {selectedCategoryPath.map((parentCategoryId, level) => {
            const parentCategory = categories.find(c => normalizeId(c.id) === normalizeId(parentCategoryId));
            if (!parentCategory) return null;

            const children = getChildren(parentCategoryId);
            // Only show this filter if the parent category has children
            if (children.length === 0) return null;

            return (
              <Grid item xs={12} md={6} key={`level-${level + 2}`}>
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
        </Grid>
      </Card>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Error loading products. Please try again.
        </Alert>
      )}

      {!isLoading && !error && products.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Inventory2 sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No products found
          </Typography>
        </Card>
      )}

      {!isLoading && !error && sortedProducts.length > 0 && (
        <Card>
          <List>
            {sortedProducts.map((product) => {
              const imageUrl = product.image_url || product.imageUrl;
              return (
              <ListItem key={product.id}>
                <ListItemAvatar>
                  {imageUrl ? (
                    <Avatar 
                      src={imageUrl} 
                      sx={{ 
                        bgcolor: 'primary.main',
                        cursor: 'pointer',
                        '&:hover': {
                          opacity: 0.8,
                          transform: 'scale(1.05)',
                          transition: 'all 0.2s',
                        }
                      }} 
                      variant="rounded"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedImage(imageUrl);
                        setSelectedImageProductName(product.name);
                        setImageModalOpen(true);
                      }}
                    >
                      <Inventory2 />
                    </Avatar>
                  ) : (
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      <Inventory2 />
                    </Avatar>
                  )}
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle1" fontWeight="bold">
                        {product.name}
                      </Typography>
                      {product.category_name && (
                        <Chip label={product.category_name} size="small" />
                      )}
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" color="text.secondary">
                        SKU: {product.sku} • Unit: {product.unit}
                      </Typography>
                      {product.description && (
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {product.description}
                        </Typography>
                      )}
                    </>
                  }
                />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mr: 2 }}>
                  <Typography variant="h6" color="primary" fontWeight="bold">
                    Br {product.price?.toFixed(2) || '0.00'}
                  </Typography>
                  <IconButton
                    onClick={(e) => handleMenuOpen(e, product)}
                    edge="end"
                  >
                    <MoreVert />
                  </IconButton>
                </Box>
              </ListItem>
              );
            })}
          </List>
        </Card>
      )}

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={handleEditClick}>
          <Edit sx={{ mr: 1 }} /> Edit
        </MenuItem>
        <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
          <Delete sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Product</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name *"
                name="name"
                value={productFormData.name}
                onChange={handleProductChange}
                required
                error={!!productError && !productFormData.name}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Category (Optional)"
                name="category_id"
                value={productFormData.category_id}
                onChange={handleProductChange}
              >
                <MenuItem value="">Select Category</MenuItem>
                {buildCategoryOptions().map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Brand (Optional)"
                name="brand_id"
                value={productFormData.brand_id}
                onChange={handleProductChange}
                disabled={!productFormData.category_id || brands.length === 0}
              >
                <MenuItem value="">Select Brand</MenuItem>
                {brands.map((brand) => (
                  <MenuItem key={brand.id} value={brand.id}>
                    {brand.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Price *"
                name="price"
                type="number"
                value={productFormData.price}
                onChange={handleProductChange}
                required
                inputProps={{ min: 0, step: 0.01 }}
                error={!!productError && (!productFormData.price || parseFloat(productFormData.price) < 0)}
                InputProps={{
                  startAdornment: <InputAdornment position="start">Br</InputAdornment>,
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Unit"
                name="unit"
                value={productFormData.unit}
                onChange={handleProductChange}
              >
                <MenuItem value="">Select Unit</MenuItem>
                {AppConstants.PRODUCT_UNITS.map((unit) => (
                  <MenuItem key={unit} value={unit}>
                    {unit}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="SKU"
                name="sku"
                value={productFormData.sku}
                onChange={handleProductChange}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={productFormData.description}
                onChange={handleProductChange}
                multiline
                rows={3}
              />
            </Grid>

            <Grid item xs={12}>
              <InputLabel>Product Image</InputLabel>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleProductImageChange}
                style={{ marginTop: 8, marginBottom: 16 }}
              />
              {productImagePreview && (
                <Box sx={{ mt: 2, mb: 2 }}>
                  <img
                    src={productImagePreview}
                    alt="Preview"
                    style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'contain' }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="text.secondary">
                Supported formats: PNG, JPEG, WebP. Max size: 5MB
              </Typography>
            </Grid>

            {productError && (
              <Grid item xs={12}>
                <Alert severity="error">{productError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleProductSubmit} variant="contained">
            Update
          </Button>
        </DialogActions>
      </Dialog>

      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        imageUrl={selectedImage}
        productName={selectedImageProductName}
      />
    </DashboardLayout>
  );
};

export default Products;


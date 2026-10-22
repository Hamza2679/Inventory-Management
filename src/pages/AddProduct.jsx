import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  TextField,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
  InputLabel,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import DashboardLayout from '../components/DashboardLayout';
import { useCreateProductMutation } from '../store/api/productsApi';
import apiService from '../services/api';
import { validateImageFile, sanitizeFilename } from '../utils/fileValidation';
import { AppConstants } from '../utils/constants';
import { sortByLabel } from '../utils/sorting';

const AddProduct = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [createProduct, { isLoading, error }] = useCreateProductMutation();
  
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    brand_id: '',
    description: '',
    sku: '',
    unit: '',
    price: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]); // Array of category IDs representing hierarchy path

  // Load categories (flat list for unlimited hierarchy)
  useEffect(() => {
    const loadData = async () => {
      try {
        const cats = await apiService.getCategories(null, true);
        setCategories(cats);
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('Error loading categories:', err);
        }
      }
    };
    loadData();
  }, []);

  // Helper function to normalize IDs
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
  };

  // Helper functions for cascading category selection
  const getRootCategories = () => {
    return sortByLabel(categories.filter(cat => !cat.parent_id || cat.parent_id === null));
  };

  const getChildren = (parentId) => {
    const parentIdNum = normalizeId(parentId);
    return sortByLabel(categories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      return catParentId === parentIdNum;
    }));
  };

  // Build category path from a category ID (find path from root to category)
  const buildCategoryPath = (categoryId) => {
    if (!categoryId) return [];
    const path = [];
    let currentId = normalizeId(categoryId);
    
    while (currentId) {
      const category = categories.find(c => normalizeId(c.id) === currentId);
      if (!category) break;
      
      path.unshift(category.id); // Add to beginning
      currentId = normalizeId(category.parent_id);
    }
    
    return path;
  };

  // Pre-fill form from URL params
  useEffect(() => {
    if (categories.length === 0) return;

    const categoryIdParam = searchParams.get('category_id');
    const brandIdParam = searchParams.get('brand_id');

    if (categoryIdParam) {
      const categoryId = parseInt(categoryIdParam);
      const path = buildCategoryPath(categoryId);
      setSelectedCategoryPath(path);
      setFormData(prev => ({ ...prev, category_id: categoryId.toString() }));
    }

    if (brandIdParam) {
      const brandId = parseInt(brandIdParam);
      setFormData(prev => ({ ...prev, brand_id: brandId.toString() }));
    }
  }, [searchParams, categories]);

  // Handle category selection at a specific level
  const handleCategorySelect = (categoryId, level) => {
    // Truncate path to selected level and add new selection
    const newPath = selectedCategoryPath.slice(0, level);
    if (categoryId) {
      newPath[level] = categoryId;
    }
    setSelectedCategoryPath(newPath);
    
    // Update formData with the deepest selected category
    const finalCategoryId = newPath.length > 0 ? newPath[newPath.length - 1] : '';
    setFormData(prev => ({ 
      ...prev, 
      category_id: finalCategoryId ? finalCategoryId.toString() : '',
      brand_id: '' // Reset brand when category changes
    }));
  };


  // Load brands when category is selected
  useEffect(() => {
    const loadBrands = async () => {
      if (formData.category_id) {
        try {
          const brandList = await apiService.getBrands(formData.category_id);
          setBrands(brandList);
        } catch (err) {
          if (import.meta.env.DEV) {
            console.error('Error loading brands:', err);
          }
        }
      } else {
        setBrands([]);
      }
    };
    loadBrands();
  }, [formData.category_id]);


  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Use file validation utility
      const validation = validateImageFile(file);
      
      if (!validation.valid) {
        setErrorMessage(validation.errors[0]);
        return;
      }
      
      // Sanitize filename if needed
      if (file.name !== sanitizeFilename(file.name)) {
        // Create a new File object with sanitized name
        const sanitizedFile = new File([file], sanitizeFilename(file.name), { type: file.type });
        setImageFile(sanitizedFile);
      } else {
        setImageFile(file);
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setErrorMessage('');
    }
  };

  const handleSubmit = async () => {
    setErrorMessage('');

    if (!formData.name || formData.name.trim().length < 2) {
      setErrorMessage('Product name is required (min 2 characters)');
      return;
    }
    if (!formData.price || parseFloat(formData.price) < 0) {
      setErrorMessage('Valid price is required (must be >= 0)');
      return;
    }

    try {
      const productFormData = new FormData();
      productFormData.append('name', formData.name.trim());
      productFormData.append('price', parseFloat(formData.price));
      
      if (formData.category_id) {
        productFormData.append('category_id', parseInt(formData.category_id));
      }
      if (formData.brand_id) {
        productFormData.append('brand_id', parseInt(formData.brand_id));
      }
      if (formData.description) {
        productFormData.append('description', formData.description.trim());
      }
      if (formData.sku) {
        productFormData.append('sku', formData.sku.trim());
      }
      if (formData.unit) {
        productFormData.append('unit', formData.unit.trim());
      }
      if (imageFile) {
        productFormData.append('image', imageFile);
      }

      await createProduct(productFormData).unwrap();
      navigate('/products');
    } catch (err) {
      const errorMessage = err?.data?.message || err?.message || 'Failed to create product';
      const errorDetails = err?.data?.errors ? JSON.stringify(err.data.errors) : '';
      setErrorMessage(errorMessage + (errorDetails ? `: ${errorDetails}` : ''));
      if (import.meta.env.DEV) {
        console.error('Product save error:', err);
      }
    }
  };

  return (
    <DashboardLayout>
      <Dialog open={true} onClose={() => navigate('/products')} maxWidth="sm" fullWidth>
        <DialogTitle>Add Product</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name *"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                error={!!errorMessage && !formData.name}
              />
            </Grid>

            {/* Level 1: Root Categories */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Category Level 1 (Optional)"
                value={selectedCategoryPath[0] || ''}
                onChange={(e) => handleCategorySelect(e.target.value, 0)}
              >
                <MenuItem value="">Select Category</MenuItem>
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
                <Grid item xs={12} key={`level-${level + 2}`}>
                  <TextField
                    fullWidth
                    select
                    label={`Category Level ${level + 2}${parentCategory ? ` - ${parentCategory.name}` : ''} (Optional)`}
                    value={selectedCategoryPath[level + 1] || ''}
                    onChange={(e) => handleCategorySelect(e.target.value, level + 1)}
                  >
                    <MenuItem value="">Select Subcategory</MenuItem>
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
            {formData.category_id && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  label="Brand (Optional)"
                  name="brand_id"
                  value={formData.brand_id}
                  onChange={handleChange}
                  disabled={brands.length === 0}
                >
                  <MenuItem value="">Select Brand</MenuItem>
                  {sortByLabel(brands).map((brand) => (
                    <MenuItem key={brand.id} value={brand.id}>
                      {brand.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Price *"
                name="price"
                type="number"
                value={formData.price}
                onChange={handleChange}
                required
                inputProps={{ min: 0, step: 0.01 }}
                error={!!errorMessage && (!formData.price || parseFloat(formData.price) < 0)}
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
                value={formData.unit}
                onChange={handleChange}
              >
                <MenuItem value="">Select Unit</MenuItem>
                {sortByLabel(AppConstants.PRODUCT_UNITS).map((unit) => (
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
                value={formData.sku}
                onChange={handleChange}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                multiline
                rows={3}
              />
            </Grid>

            <Grid item xs={12}>
              <InputLabel>Product Image</InputLabel>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleImageChange}
                style={{ marginTop: 8, marginBottom: 16 }}
              />
              {imagePreview && (
                <Box sx={{ mt: 2, mb: 2 }}>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'contain' }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="text.secondary">
                Supported formats: PNG, JPEG, WebP. Max size: 5MB
              </Typography>
            </Grid>

            {errorMessage && (
              <Grid item xs={12}>
                <Alert severity="error">{errorMessage}</Alert>
              </Grid>
            )}

            {error && (
              <Grid item xs={12}>
                <Alert severity="error">
                  {error?.data?.message || error?.message || 'Failed to create product'}
                </Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => navigate('/products')}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default AddProduct;

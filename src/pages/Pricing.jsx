import {
  AttachMoney,
  Check,
  Clear,
  Close,
  Edit,
  Inventory2,
  Refresh,
  Save,
  Search,
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import ImageModal from '../components/ImageModal';
import { useRole } from '../hooks/useRole';
import apiService from '../services/api';
import { useGetProductsQuery, useUpdateProductMutation } from '../store/api/productsApi';

const Pricing = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const { isOwnerOrAdmin } = useRole();
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]); // Array of category IDs representing hierarchy path
  
  // Derive selectedCategoryId from the deepest category in the path
  const finalCategoryId = selectedCategoryPath.length > 0 
    ? selectedCategoryPath[selectedCategoryPath.length - 1] 
    : '';

  const [selectedBrandId, setSelectedBrandId] = useState('');

  const { data: products = [], isLoading, error } = useGetProductsQuery({
    category_id: finalCategoryId || undefined,
    brand_id: selectedBrandId || undefined,
    include_descendants: true, // default behavior - include nested categories
  });
  const [updateProduct] = useUpdateProductMutation();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  const [sellingPrices, setSellingPrices] = useState({}); // productId -> sellingPrice
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [modifiedIds, setModifiedIds] = useState(new Set());
  const [success, setSuccess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageProductName, setSelectedImageProductName] = useState(null);

  // Load categories and brands for filtering
  useEffect(() => {
    const loadData = async () => {
      try {
        const [catsData, brandsData] = await Promise.all([
          apiService.getCategories(null, true), // flat=true for easier filtering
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

  // Initialize selling prices from products (use selling_price if exists, otherwise calculate)
  useEffect(() => {
    if (products.length > 0) {
      const initialPrices = {};
      products.forEach(product => {
        const calculatedPrice = product.price ? (parseFloat(product.price) * 1.35).toFixed(2) : '0.00';
        // Use existing selling_price if available, otherwise use calculated
        // Check both selling_price and sale_price fields for compatibility
        const existingPrice = product.selling_price || product.sale_price;
        initialPrices[product.id] = existingPrice 
          ? parseFloat(existingPrice).toFixed(2) 
          : calculatedPrice;
      });
      setSellingPrices(initialPrices);
    }
  }, [products]);

  // Calculate selling price: base price × 1.35
  const calculateSellingPrice = (basePrice) => {
    if (!basePrice || isNaN(basePrice)) return '0.00';
    return (parseFloat(basePrice) * 1.35).toFixed(2);
  };

  // Get calculated price for a product
  const getCalculatedPrice = (product) => {
    return calculateSellingPrice(product.price);
  };

  // Check if price is overridden
  const isOverridden = (productId) => {
    const calculated = getCalculatedPrice(products.find(p => p.id === productId));
    const current = sellingPrices[productId];
    return current && parseFloat(current) !== parseFloat(calculated);
  };

  // Helper function to normalize IDs
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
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

  // Helper functions for brand filtering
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
    if (!finalCategoryId) return null;
    const selectedId = normalizeId(finalCategoryId);
    const descendants = getAllDescendants(selectedId);
    const allIds = [selectedId, ...descendants.map(d => normalizeId(d.id))];
    return allIds;
  };

  // Filter available brands based on deepest selected category
  useEffect(() => {
    if (!finalCategoryId) {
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
  }, [finalCategoryId, brands, categories]);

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

  // Helper function to get category name - use category_name from API response directly
  const getCategoryName = (product) => {
    // Use category_name from API response (joined field)
    return product.category_name || null;
  };

  // Filter products by search term (category filtering is done by backend)
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  // Helper function for alphabetical sorting by name
  const sortByName = (items) => {
    return [...items].sort((a, b) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  };

  // Sort filtered products alphabetically
  const sortedProducts = sortByName(filteredProducts);

  const handleEditStart = (product) => {
    setEditingId(product.id);
    setEditValue(sellingPrices[product.id] || getCalculatedPrice(product));
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleEditSave = (product) => {
    const newPrice = parseFloat(editValue);
    if (isNaN(newPrice) || newPrice < 0) {
      setErrorMessage('Please enter a valid price (>= 0)');
      return;
    }

    const calculated = parseFloat(getCalculatedPrice(product));
    const isOverride = Math.abs(newPrice - calculated) > 0.01; // Allow small floating point differences

    setSellingPrices(prev => ({
      ...prev,
      [product.id]: newPrice.toFixed(2),
    }));

    if (isOverride) {
      setModifiedIds(prev => new Set([...prev, product.id]));
    } else {
      setModifiedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(product.id);
        return newSet;
      });
    }

    setEditingId(null);
    setEditValue('');
    setErrorMessage('');
  };

  const handleResetToCalculated = (product) => {
    const calculated = getCalculatedPrice(product);
    setSellingPrices(prev => ({
      ...prev,
      [product.id]: calculated,
    }));
    setModifiedIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(product.id);
      return newSet;
    });
  };

  const handleSaveAll = async () => {
    if (modifiedIds.size === 0) {
      setSuccess('No changes to save');
      setTimeout(() => setSuccess(''), 3000);
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setSuccess('');

    try {
      const updates = Array.from(modifiedIds).map(async (productId) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        const productData = {
          name: product.name,
          price: parseFloat(product.price),
          selling_price: parseFloat(sellingPrices[productId]),
        };

        if (product.category_id) productData.category_id = product.category_id;
        if (product.brand_id) productData.brand_id = product.brand_id;
        if (product.description) productData.description = product.description;
        if (product.sku) productData.sku = product.sku;
        if (product.unit) productData.unit = product.unit;

        const formData = new FormData();
        Object.keys(productData).forEach((key) => {
          if (productData[key] !== null && productData[key] !== undefined) {
            formData.append(key, productData[key]);
          }
        });

        await updateProduct({ id: productId, formData }).unwrap();
      });

      await Promise.all(updates);
      setSuccess(`Successfully saved ${modifiedIds.size} product price(s)`);
      setModifiedIds(new Set());
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      const errorMsg = err?.data?.message || err?.message || 'Failed to save prices';
      setErrorMessage(errorMsg);
      if (import.meta.env.DEV) {
        console.error('Save error:', err);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = () => {
    const resetPrices = {};
    products.forEach(product => {
      resetPrices[product.id] = getCalculatedPrice(product);
    });
    setSellingPrices(resetPrices);
    setModifiedIds(new Set());
    setSuccess('All prices reset to calculated values');
    setTimeout(() => setSuccess(''), 3000);
  };

  const formatCurrency = (value) => {
    if (!value) return '0.00';
    return parseFloat(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <DashboardLayout>
      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        imageUrl={selectedImage}
        productName={selectedImageProductName}
      />
      <Box sx={{ mb: 3 }}>
        <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold" gutterBottom>
          Product Pricing
        </Typography>
        <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary">
          Manage selling prices for all products. Base price × 1.35 = Calculated selling price
        </Typography>
      </Box>

      {/* Search and Filter */}
      <Card sx={{ p: isMobile ? 1.5 : 2, mb: 3 }}>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 2,
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? 1 : 0,
        }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold">
            Filters
          </Typography>
          {(selectedCategoryPath.length > 0 || selectedBrandId || searchTerm) && (
            <Button
              size="small"
              startIcon={<Clear />}
              onClick={() => {
                setSelectedCategoryPath([]);
                setSelectedBrandId('');
                setSearchTerm('');
              }}
              fullWidth={isMobile}
            >
              Clear All
            </Button>
          )}
        </Box>
        <Grid container spacing={isMobile ? 1.5 : 2}>
          {/* Search Box */}
          <Grid item xs={12} md={selectedCategoryPath.length > 0 ? 6 : 12}>
            <TextField
              fullWidth
              placeholder="Search products by name or SKU..."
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

          {/* Level 1: Root Categories */}
          <Grid item xs={12} md={selectedCategoryPath.length > 0 ? 6 : 12}>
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

          {/* Brand Filter (shown when any category is selected) */}
          {finalCategoryId && (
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
        </Grid>
      </Card>

      {/* Success/Error Messages */}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMessage('')}>
          {errorMessage}
        </Alert>
      )}

      {/* Action Buttons - Owner/Admin only */}
      {isOwnerOrAdmin && (
        <Box sx={{ 
          display: 'flex', 
          gap: isMobile ? 1 : 2, 
          mb: 2, 
          justifyContent: isMobile ? 'stretch' : 'flex-end',
          flexDirection: isMobile ? 'column' : 'row',
        }}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={handleResetAll}
            disabled={saving || modifiedIds.size === 0}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
          >
            {isMobile ? 'Reset All' : 'Reset All to Calculated'}
          </Button>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={20} /> : <Save />}
            onClick={handleSaveAll}
            disabled={saving || modifiedIds.size === 0}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
          >
            {saving ? 'Saving...' : `Save ${modifiedIds.size > 0 ? `(${modifiedIds.size})` : ''}`}
          </Button>
        </Box>
      )}

      {/* Products Table */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Error loading products. Please try again.
        </Alert>
      ) : sortedProducts.length === 0 ? (
        <Card sx={{ p: isMobile ? 3 : 4, textAlign: 'center' }}>
          <AttachMoney sx={{ fontSize: isMobile ? 48 : 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant={isMobile ? "subtitle1" : "h6"} color="text.secondary">
            No products found
          </Typography>
        </Card>
      ) : (
        <Card>
          {isMobile && (
            <Box sx={{ p: 0.75, bgcolor: 'background.default', borderRadius: 1, mb: 1, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                ← Swipe to see all columns →
              </Typography>
            </Box>
          )}
          <TableContainer 
            component={Paper} 
            sx={{ 
              maxHeight: isMobile ? '60vh' : '70vh', 
              overflow: 'auto',
              '& .MuiTable-root': {
                minWidth: isMobile ? 800 : 'auto',
              },
            }}
          >
            <Table stickyHeader size={isMobile ? "small" : "medium"}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: isMobile ? 60 : 80, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Image</strong>
                  </TableCell>
                  <TableCell sx={{ minWidth: isMobile ? 120 : 150, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Product Name</strong>
                  </TableCell>
                  <TableCell sx={{ minWidth: isMobile ? 80 : 100, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>SKU</strong>
                  </TableCell>
                  <TableCell sx={{ minWidth: isMobile ? 100 : 120, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Category</strong>
                  </TableCell>
                  <TableCell align="right" sx={{ minWidth: isMobile ? 90 : 110, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Base Price</strong>
                  </TableCell>
                  <TableCell align="right" sx={{ minWidth: isMobile ? 110 : 130, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Calculated</strong>
                  </TableCell>
                  <TableCell align="right" sx={{ minWidth: isMobile ? 140 : 160, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Selling Price</strong>
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: isMobile ? 100 : 120, px: isMobile ? 1 : 2 }}>
                    <strong style={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}>Actions</strong>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedProducts.map((product) => {
                  const basePrice = product.price || 0;
                  const calculatedPrice = getCalculatedPrice(product);
                  const currentPrice = sellingPrices[product.id] || calculatedPrice;
                  const isOverride = isOverridden(product.id);
                  const isEditing = editingId === product.id;
                  // Breakdown: 35% margin, 15% tax, 20% overhead of selling price
                  const sellingPriceNum = parseFloat(currentPrice);
                  const margin = sellingPriceNum * 0.35;
                  const tax = sellingPriceNum * 0.15;
                  const overhead = sellingPriceNum * 0.20;

                  const imageUrl = product.image_url || product.imageUrl;
                  return (
                    <TableRow
                      key={product.id}
                      sx={{
                        backgroundColor: isOverride ? 'rgba(255, 243, 224, 0.3)' : 'inherit',
                        '&:hover': {
                          backgroundColor: isOverride ? 'rgba(255, 243, 224, 0.5)' : 'rgba(0, 0, 0, 0.04)',
                        },
                      }}
                    >
                      <TableCell sx={{ px: isMobile ? 1 : 2 }}>
                        {imageUrl ? (
                          <Avatar 
                            src={imageUrl} 
                            sx={{ 
                              width: isMobile ? 32 : 40, 
                              height: isMobile ? 32 : 40,
                              cursor: 'pointer',
                              '&:hover': {
                                opacity: 0.8,
                                transform: 'scale(1.1)',
                                transition: 'all 0.2s',
                              }
                            }} 
                            variant="rounded"
                            onClick={() => {
                              setSelectedImage(imageUrl);
                              setSelectedImageProductName(product.name);
                              setImageModalOpen(true);
                            }}
                          />
                        ) : (
                          <Avatar sx={{ bgcolor: 'primary.main', width: isMobile ? 32 : 40, height: isMobile ? 32 : 40 }}>
                            <Inventory2 sx={{ fontSize: isMobile ? 18 : 24 }} />
                          </Avatar>
                        )}
                      </TableCell>
                      <TableCell sx={{ px: isMobile ? 1 : 2 }}>
                        <Typography variant={isMobile ? "body2" : "body1"} fontWeight="medium" noWrap>
                          {product.name}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ px: isMobile ? 1 : 2 }}>
                        <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary" noWrap>
                          {product.sku || 'N/A'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ px: isMobile ? 1 : 2 }}>
                        {getCategoryName(product) && (
                          <Chip 
                            label={getCategoryName(product)} 
                            size="small" 
                            sx={{ fontSize: isMobile ? '0.65rem' : 'inherit' }}
                          />
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ px: isMobile ? 1 : 2 }}>
                        <Typography variant={isMobile ? "body2" : "body1"}>
                          Br {formatCurrency(basePrice)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ px: isMobile ? 1 : 2 }}>
                        <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary">
                          Br {formatCurrency(calculatedPrice)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ px: isMobile ? 1 : 2 }}>
                        {isEditing ? (
                          <TextField
                            size="small"
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            inputProps={{ min: 0, step: 0.01 }}
                            InputProps={{
                              startAdornment: <InputAdornment position="start">Br</InputAdornment>,
                            }}
                            sx={{ width: isMobile ? 100 : 120 }}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleEditSave(product);
                              } else if (e.key === 'Escape') {
                                handleEditCancel();
                              }
                            }}
                          />
                        ) : (
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              <Typography
                                variant={isMobile ? "body2" : "body1"}
                                fontWeight={isOverride ? 'bold' : 'medium'}
                                color={isOverride ? 'primary.main' : 'text.primary'}
                                sx={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}
                              >
                                Br {formatCurrency(currentPrice)}
                              </Typography>
                              {isOverride && (
                                <Chip
                                  label="Override"
                                  size="small"
                                  color="warning"
                                  sx={{ height: isMobile ? 18 : 20, fontSize: isMobile ? '0.6rem' : '0.7rem' }}
                                />
                              )}
                            </Box>
                            {!isMobile && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                Margin: Br {formatCurrency(margin)} | Tax: Br {formatCurrency(tax)} | Overhead: Br {formatCurrency(overhead)}
                              </Typography>
                            )}
                          </Box>
                        )}
                      </TableCell>
                      <TableCell align="center" sx={{ px: isMobile ? 0.5 : 2 }}>
                        {isEditing ? (
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                            <Tooltip title="Save">
                              <IconButton
                                size={isMobile ? "small" : "small"}
                                color="primary"
                                onClick={() => handleEditSave(product)}
                                sx={{ padding: isMobile ? 0.5 : 1 }}
                              >
                                <Check fontSize={isMobile ? "small" : "small"} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Cancel">
                              <IconButton
                                size={isMobile ? "small" : "small"}
                                color="error"
                                onClick={handleEditCancel}
                                sx={{ padding: isMobile ? 0.5 : 1 }}
                              >
                                <Close fontSize={isMobile ? "small" : "small"} />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                            <Tooltip title="Edit Price">
                              <IconButton
                                size={isMobile ? "small" : "small"}
                                color="primary"
                                onClick={() => handleEditStart(product)}
                                sx={{ padding: isMobile ? 0.5 : 1 }}
                              >
                                <Edit fontSize={isMobile ? "small" : "small"} />
                              </IconButton>
                            </Tooltip>
                            {isOverride && (
                              <Tooltip title="Reset to Calculated">
                                <IconButton
                                  size={isMobile ? "small" : "small"}
                                  color="default"
                                  onClick={() => handleResetToCalculated(product)}
                                  sx={{ padding: isMobile ? 0.5 : 1 }}
                                >
                                  <Refresh fontSize={isMobile ? "small" : "small"} />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Summary Info */}
      {sortedProducts.length > 0 && (
        <Card sx={{ mt: 3, p: isMobile ? 1.5 : 2 }}>
          <Grid container spacing={isMobile ? 1.5 : 2}>
            <Grid item xs={12} sm={4}>
              <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary">
                Total Products
              </Typography>
              <Typography variant={isMobile ? "h6" : "h6"} fontWeight="bold">
                {sortedProducts.length}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary">
                Modified Prices
              </Typography>
              <Typography variant={isMobile ? "h6" : "h6"} fontWeight="bold" color="warning.main">
                {modifiedIds.size}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant={isMobile ? "caption" : "body2"} color="text.secondary">
                Calculation Formula
              </Typography>
              <Typography variant={isMobile ? "body2" : "body2"} fontWeight="medium">
                Base Price × 1.35
              </Typography>
            </Grid>
          </Grid>
        </Card>
      )}
    </DashboardLayout>
  );
};

export default Pricing;


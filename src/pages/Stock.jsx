import React, { useState, useEffect, useMemo } from 'react';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Alert,
  CircularProgress,
  Autocomplete,
} from '@mui/material';
import {
  Add,
  Remove,
  Search,
  Inventory2,
  AddCircle,
  RemoveCircle,
  Clear,
} from '@mui/icons-material';
import DashboardLayout from '../components/DashboardLayout';
import ImageModal from '../components/ImageModal';
import apiService from '../services/api';
import { useGetProductsQuery } from '../store/api/productsApi';
import { sortByLabel } from '../utils/sorting';

const Stock = () => {
  // Filter states for main view
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]); // Array of category IDs representing hierarchy path
  const [selectedBrandId, setSelectedBrandId] = useState('');
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  
  // Derive selectedCategoryId from the deepest category in the path
  const finalCategoryId = selectedCategoryPath.length > 0 
    ? selectedCategoryPath[selectedCategoryPath.length - 1] 
    : '';

  // Load filtered products using RTK Query
  // When no filters are selected, load all products to match stock items
  // When filters are selected, load only filtered products
  const { data: products = [], isLoading: productsLoading, error: productsError } = useGetProductsQuery({
    category_id: finalCategoryId || undefined,
    brand_id: selectedBrandId || undefined,
    include_descendants: finalCategoryId ? true : undefined, // Only include descendants when category is selected
  });

  const [stock, setStock] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Image modal states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageProductName, setSelectedImageProductName] = useState(null);
  
  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [reduceDialogOpen, setReduceDialogOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [useProductPrice, setUseProductPrice] = useState(true);
  const [supplierId, setSupplierId] = useState('');
  const [suppliers, setSuppliers] = useState([]);
  const [dialogError, setDialogError] = useState('');
  const [isAddingStock, setIsAddingStock] = useState(false);
  const [priceConfirmation, setPriceConfirmation] = useState(null);
  
  // Dialog filter states
  const [dialogCategoryPath, setDialogCategoryPath] = useState([]);
  const [dialogBrandId, setDialogBrandId] = useState('');
  const [dialogAvailableBrands, setDialogAvailableBrands] = useState([]);
  
  // Derive dialog category ID from the deepest category in the path
  const dialogFinalCategoryId = dialogCategoryPath.length > 0 
    ? dialogCategoryPath[dialogCategoryPath.length - 1] 
    : '';

  // Load filtered products for dialog using backend filtering (like Products.jsx)
  const { data: dialogProducts = [], isLoading: dialogProductsLoading } = useGetProductsQuery({
    category_id: dialogFinalCategoryId || undefined,
    brand_id: dialogBrandId || undefined,
    include_descendants: dialogFinalCategoryId ? true : undefined, // Include descendants when category is selected
  });

  // Load stock, categories, and brands
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [stockData, catsData, brandsData, suppliersData] = await Promise.all([
        apiService.getStock(),
        apiService.getCategories(null, true), // flat=true
        apiService.getBrands(),
        apiService.getSuppliers(),
      ]);
      setStock(stockData);
      setCategories(catsData);
      setBrands(brandsData);
      setAvailableBrands(brandsData); // Initially show all brands
      setSuppliers(suppliersData);
      setError('');
    } catch (err) {
      setError('Failed to load stock data');
      if (import.meta.env.DEV) {
        console.error('Error loading stock:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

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

  // Helper function for alphabetical sorting by product name
  const sortStockByProductName = (items) => {
    return sortByLabel(items, (item) => {
      const product = products.find(p => normalizeId(p.id) === normalizeId(item.product_id));
      return product?.name;
    });
  };

  // Filter stock items by search term and by products that match category/brand filters
  // Use useMemo to recalculate when dependencies change
  const filteredStock = useMemo(() => {
    // Don't filter if products are still loading
    if (productsLoading) return stock;

    const filtered = stock.filter((item) => {
      const stockProductId = normalizeId(item.product_id);
      
      // If category or brand filters are selected, check if product exists in filtered products
      if (finalCategoryId || selectedBrandId) {
        const productExists = products.some(p => {
          const productId = normalizeId(p.id);
          return productId === stockProductId;
        });
        if (!productExists) return false;
      }

      // Filter by search term (product name or location)
      // Find product in the products array
      const product = products.find(p => {
        const productId = normalizeId(p.id);
        return productId === stockProductId;
      });
      
      const productName = product?.name || '';
      
      // If no search term, show all (that match category/brand filters if any)
      if (!searchTerm) return true;
      
      // Filter by search term
      return (
        productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.location?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });

    // Sort alphabetically by product name
    return sortStockByProductName(filtered);
  }, [stock, products, finalCategoryId, selectedBrandId, searchTerm, productsLoading]);

  // Dialog helper functions
  const getDialogCategoryIdsToFilter = () => {
    const dialogFinalCategoryId = dialogCategoryPath.length > 0 
      ? dialogCategoryPath[dialogCategoryPath.length - 1] 
      : '';
    if (!dialogFinalCategoryId) return null;
    const selectedId = normalizeId(dialogFinalCategoryId);
    const descendants = getAllDescendants(selectedId);
    const allIds = [selectedId, ...descendants.map(d => normalizeId(d.id))];
    return allIds;
  };

  // Filter available brands for dialog
  useEffect(() => {
    if (!addDialogOpen) return;

    const dialogFinalCategoryId = dialogCategoryPath.length > 0 
      ? dialogCategoryPath[dialogCategoryPath.length - 1] 
      : '';

    if (!dialogFinalCategoryId) {
      setDialogAvailableBrands(brands);
      return;
    }

    const categoryIdsToMatch = getDialogCategoryIdsToFilter();
    if (!categoryIdsToMatch) {
      setDialogAvailableBrands(brands);
      return;
    }

    const filtered = brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return categoryIdsToMatch.includes(brandCategoryId);
    });
    setDialogAvailableBrands(filtered);

    // Reset selected brand if it doesn't belong to the new category
    if (dialogBrandId) {
      const selectedBrand = brands.find(b => normalizeId(b.id) === normalizeId(dialogBrandId));
      if (selectedBrand) {
        const brandCategoryId = normalizeId(selectedBrand.category_id);
        if (!categoryIdsToMatch.includes(brandCategoryId)) {
          setDialogBrandId('');
        }
      } else {
        setDialogBrandId('');
      }
    }
  }, [dialogCategoryPath, brands, categories, addDialogOpen]);

  // Handle dialog category selection
  const handleDialogCategorySelect = (categoryId, level) => {
    const newPath = dialogCategoryPath.slice(0, level);
    if (categoryId) {
      newPath[level] = categoryId;
    }
    setDialogCategoryPath(newPath);
    setDialogBrandId(''); // Reset brand when category changes
  };

  // Products for dialog are already filtered by backend based on dialogFinalCategoryId and dialogBrandId
  // No client-side filtering needed - use dialogProducts directly

  const handleOpenAddDialog = (stockItem = null) => {
    if (stockItem) {
      setSelectedStock(stockItem);
      const product = products.find(p => normalizeId(p.id) === normalizeId(stockItem.product_id));
      setSelectedProduct(product);
      setLocation(stockItem.location || '');
      // Pre-fill dialog filters if product has category/brand
      if (product?.category_id) {
        // Build category path from product's category
        const buildPath = (categoryId) => {
          if (!categoryId) return [];
          const path = [];
          let currentId = normalizeId(categoryId);
          while (currentId) {
            const category = categories.find(c => normalizeId(c.id) === currentId);
            if (!category) break;
            path.unshift(category.id);
            currentId = normalizeId(category.parent_id);
          }
          return path;
        };
        setDialogCategoryPath(buildPath(product.category_id));
      } else {
        setDialogCategoryPath([]);
      }
      setDialogBrandId(product?.brand_id ? product.brand_id.toString() : '');
    } else {
      setSelectedStock(null);
      setSelectedProduct(null);
      setLocation('');
      setDialogCategoryPath([]);
      setDialogBrandId('');
    }
    setQuantity('');
    setPurchasePrice('');
    setUseProductPrice(true);
    setSupplierId('');
    setDialogError('');
    setAddDialogOpen(true);
  };

  const handleOpenReduceDialog = (stockItem) => {
    setSelectedStock(stockItem);
    const product = products.find(p => p.id === stockItem.product_id);
    setSelectedProduct(product);
    setQuantity('');
    setDialogError('');
    setReduceDialogOpen(true);
  };

  const submitStock = async (stockData) => {
    if (isAddingStock) return;

    setIsAddingStock(true);
    try {
      await apiService.addStock(stockData);

      setSuccess('Stock added successfully');
      setPriceConfirmation(null);
      setAddDialogOpen(false);
      // Reset dialog filters and form
      setDialogCategoryPath([]);
      setDialogBrandId('');
      setQuantity('');
      setLocation('');
      setPurchasePrice('');
      setUseProductPrice(true);
      setSupplierId('');
      await loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setPriceConfirmation(null);
      setDialogError(err?.message || 'Failed to add stock');
    } finally {
      setIsAddingStock(false);
    }
  };

  const handleAddStock = async () => {
    setDialogError('');
    
    if (!selectedProduct && !selectedStock) {
      setDialogError('Please select a product');
      return;
    }
    
    if (!quantity || parseFloat(quantity) <= 0) {
      setDialogError('Quantity must be greater than 0');
      return;
    }

    if (!useProductPrice && (!purchasePrice || parseFloat(purchasePrice) < 0)) {
      setDialogError('Purchase price must be greater than or equal to 0');
      return;
    }

    const product = selectedProduct || products.find(item => item.id === selectedStock?.product_id);
    const stockData = {
      product_id: selectedStock?.product_id || selectedProduct?.id,
      quantity: parseInt(quantity),
      update_product_price: false,
    };

    if (location && location.trim()) {
      stockData.location = location.trim();
    }

    if (!useProductPrice && purchasePrice) {
      stockData.purchase_price = parseFloat(purchasePrice);
    }

    if (supplierId) {
      stockData.supplier_id = parseInt(supplierId);
    }

    const newPrice = stockData.purchase_price;
    const currentPrice = Number(product?.price);
    if (
      Number.isFinite(newPrice) &&
      Number.isFinite(currentPrice) &&
      newPrice !== currentPrice
    ) {
      setPriceConfirmation({
        productName: product?.name || 'this product',
        currentPrice,
        newPrice,
        stockData,
      });
      return;
    }

    await submitStock(stockData);
  };

  const handlePriceConfirmation = async (updateProductPrice) => {
    if (!priceConfirmation || isAddingStock) return;

    const stockData = {
      ...priceConfirmation.stockData,
      update_product_price: updateProductPrice,
    };
    await submitStock(stockData);
  };

  const handleReduceStock = async () => {
    setDialogError('');
    
    if (!quantity || parseFloat(quantity) <= 0) {
      setDialogError('Quantity must be greater than 0');
      return;
    }

    if (parseInt(quantity) > selectedStock.quantity) {
      setDialogError(`Cannot reduce more than available stock (${selectedStock.quantity})`);
      return;
    }

    try {
      await apiService.reduceStock({
        product_id: selectedStock.product_id,
        quantity: parseInt(quantity),
        location: selectedStock.location || null,
      });
      
      setSuccess('Stock reduced successfully');
      setReduceDialogOpen(false);
      await loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setDialogError(err?.message || 'Failed to reduce stock');
    }
  };

  const getProductName = (productId) => {
    const product = products.find(p => p.id === productId);
    return product?.name || `Product #${productId}`;
  };

  return (
    <DashboardLayout>
      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        imageUrl={selectedImage}
        productName={selectedImageProductName}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Stock Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenAddDialog()}
        >
          Add Stock
        </Button>
      </Box>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {(error || productsError) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || productsError?.message || 'Failed to load data'}
        </Alert>
      )}

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" fontWeight="bold">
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
            >
              Clear All
            </Button>
          )}
        </Box>
        <Grid container spacing={2}>
          {/* Search Box */}
          <Grid item xs={12} md={selectedCategoryPath.length > 0 || finalCategoryId ? 6 : 12}>
            <TextField
              fullWidth
              placeholder="Search by product name or location..."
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
          <Grid item xs={12} md={selectedCategoryPath.length > 0 || finalCategoryId ? 6 : 12}>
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
        </Grid>
      </Card>

      {(isLoading || productsLoading) && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && !productsLoading && filteredStock.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Inventory2 sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {searchTerm ? 'No stock found matching your search' : 'No stock records found'}
          </Typography>
        </Card>
      )}

      {!isLoading && !productsLoading && filteredStock.length > 0 && (
        <Card>
          <List>
            {filteredStock.map((item) => {
              const product = products.find(p => p.id === item.product_id);
              const isLowStock = item.quantity < 10;
              const imageUrl = product?.image_url || product?.imageUrl;
              
              return (
                <ListItem key={item.id} sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
                  <ListItemAvatar>
                    {imageUrl ? (
                      <Avatar 
                        src={imageUrl} 
                        sx={{ 
                          bgcolor: isLowStock ? 'warning.main' : 'primary.main',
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
                          setSelectedImageProductName(getProductName(item.product_id));
                          setImageModalOpen(true);
                        }}
                      >
                        <Inventory2 />
                      </Avatar>
                    ) : (
                      <Avatar sx={{ bgcolor: isLowStock ? 'warning.main' : 'primary.main' }}>
                        <Inventory2 />
                      </Avatar>
                    )}
                  </ListItemAvatar>
                  <ListItemText
                    sx={{ flex: '1 1 0', minWidth: 0, overflowWrap: 'anywhere' }}
                    primary={
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1 }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {getProductName(item.product_id)}
                        </Typography>
                        {isLowStock && (
                          <Chip label="Low Stock" color="warning" size="small" />
                        )}
                      </Box>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary">
                          Quantity: <strong>{item.quantity}</strong> units
                        </Typography>
                        {item.location && (
                          <Typography variant="body2" color="text.secondary">
                            Location: {item.location}
                          </Typography>
                        )}
                      </>
                    }
                  />
                  <Box sx={{ display: 'flex', flexShrink: 0, gap: 1, pl: { xs: 7, sm: 2 }, pr: { xs: 0, sm: 2 }, width: { xs: '100%', sm: 'auto' } }}>
                    <Button
                      size="small"
                      sx={{ px: { xs: 1.5, sm: 2.5 }, flex: { xs: 1, sm: 'none' } }}
                      variant="outlined"
                      color="success"
                      startIcon={<AddCircle />}
                      onClick={() => handleOpenAddDialog(item)}
                    >
                      Add
                    </Button>
                    <Button
                      size="small"
                      sx={{ px: { xs: 1.5, sm: 2.5 }, flex: { xs: 1, sm: 'none' } }}
                      variant="outlined"
                      color="error"
                      startIcon={<RemoveCircle />}
                      onClick={() => handleOpenReduceDialog(item)}
                      disabled={item.quantity === 0}
                    >
                      Reduce
                    </Button>
                  </Box>
                </ListItem>
              );
            })}
          </List>
        </Card>
      )}

      {/* Add Stock Dialog */}
      <Dialog 
        open={addDialogOpen} 
        onClose={() => {
          setAddDialogOpen(false);
          setPriceConfirmation(null);
          // Reset dialog filters when closing
          setDialogCategoryPath([]);
          setDialogBrandId('');
        }} 
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle>Add Stock</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {!selectedStock && (
              <>
                {/* Category Level 1 */}
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    select
                    label="Category Level 1 (Optional)"
                    value={dialogCategoryPath[0] || ''}
                    onChange={(e) => handleDialogCategorySelect(e.target.value, 0)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {getRootCategories().map((category) => (
                      <MenuItem key={category.id} value={category.id}>
                        {category.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                {/* Dynamic Subcategory Filters */}
                {dialogCategoryPath.map((parentCategoryId, level) => {
                  const parentCategory = categories.find(c => normalizeId(c.id) === normalizeId(parentCategoryId));
                  if (!parentCategory) return null;

                  const children = getChildren(parentCategoryId);
                  if (children.length === 0) return null;

                  return (
                    <Grid item xs={12} key={`dialog-level-${level + 2}`}>
                      <TextField
                        fullWidth
                        select
                        label={`Category Level ${level + 2}${parentCategory ? ` - ${parentCategory.name}` : ''} (Optional)`}
                        value={dialogCategoryPath[level + 1] || ''}
                        onChange={(e) => handleDialogCategorySelect(e.target.value, level + 1)}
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

                {/* Brand Filter */}
                {dialogCategoryPath.length > 0 && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      select
                      label="Brand (Optional)"
                      value={dialogBrandId}
                      onChange={(e) => setDialogBrandId(e.target.value)}
                      disabled={dialogAvailableBrands.length === 0}
                    >
                      <MenuItem value="">All Brands</MenuItem>
                      {dialogAvailableBrands.map((brand) => (
                        <MenuItem key={brand.id} value={brand.id}>
                          {brand.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                )}

                {/* Product Autocomplete (filtered by category/brand via backend) */}
                <Grid item xs={12}>
                  <Autocomplete
                    options={sortByLabel(dialogProducts)}
                    loading={dialogProductsLoading}
                    getOptionLabel={(option) => option.name || ''}
                    value={selectedProduct}
                    onChange={(event, newValue) => {
                      setSelectedProduct(newValue);
                    }}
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
                            {option.category_name && (
                              <Typography variant="body2" color="text.secondary">
                                {option.category_name}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      );
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Select Product *"
                        required
                        error={!!dialogError && !selectedProduct}
                      />
                    )}
                    noOptionsText={dialogProductsLoading ? 'Loading products...' : (dialogProducts.length === 0 ? 'No products found. Try adjusting filters.' : 'No products')}
                  />
                </Grid>
              </>
            )}
            {selectedStock && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Product"
                  value={getProductName(selectedStock.product_id)}
                  disabled
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Quantity *"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                inputProps={{ min: 1, step: 1 }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Location (Optional)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Warehouse A, Shelf B3"
              />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="checkbox"
                  checked={useProductPrice}
                  onChange={(e) => {
                    setUseProductPrice(e.target.checked);
                    if (e.target.checked) {
                      setPurchasePrice('');
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                />
                <Typography variant="body2">
                  Use product price ({selectedProduct?.price || selectedStock?.price || 'N/A'} birr)
                </Typography>
              </Box>
            </Grid>
            {!useProductPrice && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Purchase Price (birr) *"
                  type="number"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  required={!useProductPrice}
                  inputProps={{ min: 0, step: 0.01 }}
                  placeholder="Enter actual purchase price"
                  helperText="Enter the actual price you paid for this stock"
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Supplier (Optional)"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <MenuItem value="">Select Supplier</MenuItem>
                {sortByLabel(suppliers).map((supplier) => (
                  <MenuItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            {dialogError && (
              <Grid item xs={12}>
                <Alert severity="error">{dialogError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setAddDialogOpen(false);
              setPriceConfirmation(null);
              // Reset dialog filters and form when canceling
              setDialogCategoryPath([]);
              setDialogBrandId('');
              setQuantity('');
              setLocation('');
              setPurchasePrice('');
              setUseProductPrice(true);
              setSupplierId('');
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleAddStock} 
            variant="contained" 
            color="success"
            disabled={isAddingStock}
            startIcon={isAddingStock ? <CircularProgress size={20} /> : <AddCircle />}
          >
            {isAddingStock ? 'Adding...' : 'Add Stock'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!priceConfirmation}
        onClose={() => setPriceConfirmation(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Update Product Price?</DialogTitle>
        <DialogContent>
          <Typography>
            {priceConfirmation?.productName} currently costs {priceConfirmation?.currentPrice} birr.
            The new purchase price is {priceConfirmation?.newPrice} birr.
          </Typography>
          <Typography sx={{ mt: 2 }}>
            Would you like to update the product price to the new purchase price?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPriceConfirmation(null)} disabled={isAddingStock}>
            Cancel
          </Button>
          <Button
            onClick={() => handlePriceConfirmation(false)}
            disabled={isAddingStock}
          >
            Keep Current Price
          </Button>
          <Button
            onClick={() => handlePriceConfirmation(true)}
            variant="contained"
            color="primary"
            disabled={isAddingStock}
            startIcon={isAddingStock ? <CircularProgress size={20} /> : <AddCircle />}
          >
            {isAddingStock ? 'Adding...' : 'Update Price'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reduce Stock Dialog */}
      <Dialog open={reduceDialogOpen} onClose={() => setReduceDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reduce Stock</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product"
                value={getProductName(selectedStock?.product_id)}
                disabled
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Current Stock"
                value={selectedStock?.quantity || 0}
                disabled
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Quantity to Reduce *"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                inputProps={{ min: 1, max: selectedStock?.quantity || 0, step: 1 }}
                helperText={`Available: ${selectedStock?.quantity || 0} units`}
              />
            </Grid>
            {dialogError && (
              <Grid item xs={12}>
                <Alert severity="error">{dialogError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReduceDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleReduceStock} variant="contained" color="error">
            Reduce Stock
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Stock;


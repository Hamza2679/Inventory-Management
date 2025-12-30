import {
    Add,
    ArrowBack,
    Category,
    Delete,
    Edit,
    Inventory2,
    Label,
    NavigateNext,
    Search
} from '@mui/icons-material';
import {
    Alert,
    Avatar,
    Box,
    Breadcrumbs,
    Button,
    Card,
    CardActionArea,
    CardContent,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    IconButton,
    InputAdornment,
    InputLabel,
    Link,
    MenuItem,
    TextField,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import ImageModal from '../components/ImageModal';
import apiService from '../services/api';
import { AppConstants } from '../utils/constants';
import { sanitizeFilename, validateImageFile } from '../utils/fileValidation';

const Categories = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [flatCategories, setFlatCategories] = useState([]); // Flat list for easier manipulation
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Navigation state - supports unlimited depth
  const [navigationState, setNavigationState] = useState({
    view: 'categories', // 'categories' | 'category'
    selectedCategory: null,
    selectedBrand: null,
    breadcrumbs: [],
  });

  // Dialog states for Categories
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [categoryDialogMode, setCategoryDialogMode] = useState('add');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    description: '',
    parent_id: null,
  });
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  const [categoryImagePreview, setCategoryImagePreview] = useState(null);
  const [categoryError, setCategoryError] = useState('');

  // Dialog states for Brands
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [brandDialogMode, setBrandDialogMode] = useState('add');
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [brandFormData, setBrandFormData] = useState({
    name: '',
    description: '',
    category_id: '',
  });
  const [brandImageFile, setBrandImageFile] = useState(null);
  const [brandImagePreview, setBrandImagePreview] = useState(null);
  const [brandError, setBrandError] = useState('');

  // Dialog states for Products
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [productDialogMode, setProductDialogMode] = useState('add');
  const [selectedProduct, setSelectedProduct] = useState(null);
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
  const [productError, setProductError] = useState('');
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageProductName, setSelectedImageProductName] = useState(null);
  const [categoryImageModalOpen, setCategoryImageModalOpen] = useState(false);
  const [selectedCategoryImage, setSelectedCategoryImage] = useState(null);
  const [selectedCategoryImageName, setSelectedCategoryImageName] = useState(null);
  const [brandImageModalOpen, setBrandImageModalOpen] = useState(false);
  const [selectedBrandImage, setSelectedBrandImage] = useState(null);
  const [selectedBrandImageName, setSelectedBrandImageName] = useState(null);

  // Loading states for async operations
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [brandSubmitting, setBrandSubmitting] = useState(false);
  const [productSubmitting, setProductSubmitting] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [deletingBrandId, setDeletingBrandId] = useState(null);
  const [deletingProductId, setDeletingProductId] = useState(null);

  // Load data
  useEffect(() => {
    loadData();
  }, []);

  // Load products when navigating to category/brand views
  useEffect(() => {
    if (navigationState.view === 'category' && navigationState.selectedCategory) {
      loadProductsForCategory(navigationState.selectedCategory.id);
    } else if (navigationState.view === 'brand' && navigationState.selectedBrand) {
      loadProductsForBrand(navigationState.selectedBrand.id);
    } else {
      setProducts([]);
    }
  }, [navigationState.view, navigationState.selectedCategory, navigationState.selectedBrand]);

  // Load brands when category is selected in product form
  useEffect(() => {
    const loadBrandsForProduct = async () => {
      if (productFormData.category_id && productDialogOpen) {
        try {
          const brandList = await apiService.getBrands(productFormData.category_id);
          setBrands(brandList);
        } catch (err) {
          if (import.meta.env.DEV) {
            console.error('Error loading brands:', err);
          }
        }
      } else if (productDialogOpen) {
        setBrands([]);
      }
    };
    loadBrandsForProduct();
  }, [productFormData.category_id, productDialogOpen]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      // Load flat categories for easier manipulation
      const [catsData, brandsData] = await Promise.all([
        apiService.getCategories(null, true), // flat=true
        apiService.getBrands(),
      ]);
      setFlatCategories(catsData);
      setCategories(catsData); // Keep for compatibility
      setBrands(brandsData);
      setError('');
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to load categories and brands';
      setError(errorMessage);
      if (import.meta.env.DEV) {
        console.error('Error loading data:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadProductsForCategory = async (categoryId) => {
    setLoadingProducts(true);
    try {
      const productsData = await apiService.getProducts(categoryId, null);
      setProducts(productsData);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading products:', err);
      }
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadProductsForBrand = async (brandId) => {
    setLoadingProducts(true);
    try {
      const brand = brands.find(b => b.id === brandId);
      if (brand) {
        const productsData = await apiService.getProducts({ category_id: brand.category_id, brand_id: brandId });
        setProducts(productsData);
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading products:', err);
      }
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Helper functions
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
  };

  const getChildren = (parentId) => {
    const parentIdNum = normalizeId(parentId);
    return flatCategories.filter(cat => {
      const catParentId = normalizeId(cat.parent_id);
      return catParentId === parentIdNum;
    });
  };

  const getBrandsForCategory = (categoryId) => {
    const categoryIdNum = normalizeId(categoryId);
    return brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return brandCategoryId === categoryIdNum;
    });
  };

  const getRootCategories = () => {
    return flatCategories.filter(cat => !cat.parent_id || cat.parent_id === null);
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

  const getCategoryPath = (category) => {
    if (!category || !category.path) return [category?.name || 'Unknown'];
    
    // Parse path like "/1/5/12" to get category names
    const pathIds = category.path.split('/').filter(id => id).map(id => parseInt(id));
    const pathNames = [];
    
    pathIds.forEach(id => {
      const cat = flatCategories.find(c => normalizeId(c.id) === id);
      if (cat) pathNames.push(cat.name);
    });
    
    return pathNames.length > 0 ? pathNames : [category.name];
  };

  const getCategoryPathWithIds = (category) => {
    if (!category) return [{ name: 'Unknown', id: null }];
    
    // If category has a path, parse it to get all parent categories
    if (category.path) {
      const pathIds = category.path.split('/').filter(id => id).map(id => parseInt(id));
      const pathCategories = [];
      const currentCategoryId = normalizeId(category.id);
      
      pathIds.forEach(id => {
        const cat = flatCategories.find(c => normalizeId(c.id) === id);
        if (cat) {
          pathCategories.push({ name: cat.name, id: cat.id });
        }
      });
      
      // Only include the current category if it's not already in the path
      const isCurrentCategoryInPath = pathIds.some(id => normalizeId(id) === currentCategoryId);
      if (!isCurrentCategoryInPath) {
        pathCategories.push({ name: category.name, id: category.id });
      }
      
      return pathCategories.length > 0 ? pathCategories : [{ name: category.name, id: category.id }];
    }
    
    // If no path, just return the category itself
    return [{ name: category.name, id: category.id }];
  };

  // Navigation handlers
  const handleCategoryClick = (category) => {
    const children = getChildren(category.id);
    const categoryBrands = getBrandsForCategory(category.id);
    
    // Build breadcrumbs from path with IDs for all categories
    const pathCategories = getCategoryPathWithIds(category);
    const breadcrumbs = [
      { type: 'categories', label: 'Categories' },
      ...pathCategories.map((pathCat) => ({
        type: 'category',
        label: pathCat.name,
        id: pathCat.id, // All categories now have IDs
      })),
    ];
    
    setNavigationState({
      view: 'category',
      selectedCategory: category,
      selectedBrand: null,
      breadcrumbs,
    });
  };

  const handleBrandClick = (brand) => {
    const brandCategory = flatCategories.find(c => normalizeId(c.id) === normalizeId(brand.category_id));
    
    if (!brandCategory) {
      setError('Category not found for this brand');
      return;
    }
    
    // Build breadcrumbs from path with IDs for all categories
    const pathCategories = getCategoryPathWithIds(brandCategory);
    const breadcrumbs = [
      { type: 'categories', label: 'Categories' },
      ...pathCategories.map((pathCat) => ({
        type: 'category',
        label: pathCat.name,
        id: pathCat.id, // All categories now have IDs
      })),
      { type: 'brand', label: brand.name, id: brand.id },
    ];
    
    setNavigationState({
      view: 'brand',
      selectedCategory: brandCategory,
      selectedBrand: brand,
      breadcrumbs,
    });
  };

  const handleBack = () => {
    const { breadcrumbs } = navigationState;
    if (breadcrumbs.length <= 1) {
      handleNavigateToCategories();
      return;
    }

    const newBreadcrumbs = breadcrumbs.slice(0, -1);
    const targetBreadcrumb = newBreadcrumbs[newBreadcrumbs.length - 1];

    if (targetBreadcrumb.type === 'categories') {
      handleNavigateToCategories();
    } else if (targetBreadcrumb.type === 'category') {
      // Handle category breadcrumb - try to find by ID first, fallback to finding by name if ID is missing
      if (targetBreadcrumb.id) {
        const category = flatCategories.find(c => normalizeId(c.id) === normalizeId(targetBreadcrumb.id));
        if (category) {
          handleCategoryClick(category);
        } else {
          // Category not found by ID, try to navigate to categories view as fallback
          handleNavigateToCategories();
        }
      } else {
        // No ID available, try to find category by name (fallback for edge cases)
        const category = flatCategories.find(c => c.name === targetBreadcrumb.label);
        if (category) {
          handleCategoryClick(category);
        } else {
          // Can't find category, navigate to categories view
          handleNavigateToCategories();
        }
      }
    } else if (targetBreadcrumb.type === 'brand' && targetBreadcrumb.id) {
      // Handle brand breadcrumb - navigate directly to brand view
      const brand = brands.find(b => normalizeId(b.id) === normalizeId(targetBreadcrumb.id));
      if (brand) {
        handleBrandClick(brand);
      } else {
        // Brand not found, navigate to categories view
        handleNavigateToCategories();
      }
    } else {
      // Unknown breadcrumb type or missing data, navigate to categories view
      handleNavigateToCategories();
    }
  };

  const handleBreadcrumbClick = (index) => {
    const targetBreadcrumb = navigationState.breadcrumbs[index];
    
    if (targetBreadcrumb.type === 'categories') {
      handleNavigateToCategories();
    } else if (targetBreadcrumb.type === 'category' && targetBreadcrumb.id) {
      const category = flatCategories.find(c => normalizeId(c.id) === normalizeId(targetBreadcrumb.id));
      if (category) handleCategoryClick(category);
    } else if (targetBreadcrumb.type === 'brand' && targetBreadcrumb.id) {
      // Handle brand breadcrumb - navigate to the brand's parent category
      const brand = brands.find(b => normalizeId(b.id) === normalizeId(targetBreadcrumb.id));
      if (brand) {
        const brandCategory = flatCategories.find(c => normalizeId(c.id) === normalizeId(brand.category_id));
        if (brandCategory) {
          handleCategoryClick(brandCategory);
        } else {
          // Category not found, navigate to categories view
          handleNavigateToCategories();
        }
      } else {
        // Brand not found, navigate to categories view
        handleNavigateToCategories();
      }
    }
  };

  const handleNavigateToCategories = () => {
    setNavigationState({
      view: 'categories',
      selectedCategory: null,
      selectedBrand: null,
      breadcrumbs: [{ type: 'categories', label: 'Categories' }],
    });
    setProducts([]);
  };

  // Category Dialog Handlers
  const handleOpenAddCategory = (parentId = null) => {
    setCategoryDialogMode('add');
    setSelectedCategory(null);
    setCategoryFormData({
      name: '',
      description: '',
      parent_id: parentId || (navigationState.selectedCategory?.id || null),
    });
    setCategoryImageFile(null);
    setCategoryImagePreview(null);
    setCategoryError('');
    setCategoryDialogOpen(true);
  };

  const handleOpenEditCategory = (category) => {
    setCategoryDialogMode('edit');
    setSelectedCategory(category);
    setCategoryFormData({
      name: category.name || '',
      description: category.description || '',
      parent_id: category.parent_id || null,
    });
    setCategoryImageFile(null);
    setCategoryImagePreview(category.image_url || null);
    setCategoryError('');
    setCategoryDialogOpen(true);
  };

  const handleCategoryChange = (e) => {
    const { name, value } = e.target;
    setCategoryFormData(prev => ({
      ...prev,
      [name]: name === 'parent_id' ? (value === '' ? null : parseInt(value)) : value,
    }));
    setCategoryError('');
  };

  const handleCategoryImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Use file validation utility
      const validation = validateImageFile(file);
      
      if (!validation.valid) {
        setCategoryError(validation.errors[0]);
        return;
      }
      
      // Sanitize filename if needed
      if (file.name !== sanitizeFilename(file.name)) {
        const sanitizedFile = new File([file], sanitizeFilename(file.name), { type: file.type });
        setCategoryImageFile(sanitizedFile);
      } else {
        setCategoryImageFile(file);
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setCategoryImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setCategoryError('');
    }
  };

  const handleCategorySubmit = async () => {
    setCategoryError('');

    if (!categoryFormData.name || categoryFormData.name.trim().length < 2) {
      setCategoryError('Category name is required (min 2 characters)');
      return;
    }

    setCategorySubmitting(true);
    try {
      const categoryData = {
        name: categoryFormData.name.trim(),
        description: categoryFormData.description.trim() || null,
        parent_id: categoryFormData.parent_id || null,
      };

      if (categoryDialogMode === 'add') {
        await apiService.createCategory(categoryData, categoryImageFile);
        setSuccess('Category created successfully');
      } else {
        await apiService.updateCategory(selectedCategory.id, categoryData, categoryImageFile);
        setSuccess('Category updated successfully');
      }

      setCategoryDialogOpen(false);
      await loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to save category';
      const errorDetails = err?.response?.data?.errors ? JSON.stringify(err.response.data.errors) : '';
      setCategoryError(errorMessage + (errorDetails ? `: ${errorDetails}` : ''));
      if (import.meta.env.DEV) {
        console.error('Category save error:', err);
      }
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    const hasChildren = getChildren(category.id).length > 0;
    const hasBrands = getBrandsForCategory(category.id).length > 0;
    
    if (hasChildren || hasBrands) {
      const message = hasChildren && hasBrands
        ? `"${category.name}" has sub-categories and brands. Delete with cascade?`
        : hasChildren
        ? `"${category.name}" has sub-categories. Delete with cascade?`
        : `"${category.name}" has brands. Cannot delete.`;
      
      if (hasBrands && !hasChildren) {
        alert(message);
        return;
      }
      
      if (!window.confirm(message)) {
        return;
      }
    }

    setDeletingCategoryId(category.id);
    try {
      const cascade = hasChildren;
      await apiService.deleteCategory(category.id, cascade);
      setSuccess('Category deleted successfully');
      await loadData();
      if (navigationState.selectedCategory?.id === category.id) {
        handleNavigateToCategories();
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to delete category');
    } finally {
      setDeletingCategoryId(null);
    }
  };

  // Brand Dialog Handlers
  const handleOpenAddBrand = (categoryId = null) => {
    setBrandDialogMode('add');
    setSelectedBrand(null);
    setBrandFormData({
      name: '',
      description: '',
      category_id: categoryId || navigationState.selectedCategory?.id || '',
    });
    setBrandImageFile(null);
    setBrandImagePreview(null);
    setBrandError('');
    setBrandDialogOpen(true);
  };

  const handleOpenEditBrand = (brand) => {
    setBrandDialogMode('edit');
    setSelectedBrand(brand);
    setBrandFormData({
      name: brand.name || '',
      description: brand.description || '',
      category_id: brand.category_id,
    });
    setBrandImageFile(null);
    setBrandImagePreview(brand.image_url || null);
    setBrandError('');
    setBrandDialogOpen(true);
  };

  const handleBrandChange = (e) => {
    const { name, value } = e.target;
    setBrandFormData(prev => ({
      ...prev,
      [name]: name === 'category_id' ? parseInt(value) : value,
    }));
    setBrandError('');
  };

  const handleBrandImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Use file validation utility
      const validation = validateImageFile(file);
      
      if (!validation.valid) {
        setBrandError(validation.errors[0]);
        return;
      }
      
      // Sanitize filename if needed
      if (file.name !== sanitizeFilename(file.name)) {
        const sanitizedFile = new File([file], sanitizeFilename(file.name), { type: file.type });
        setBrandImageFile(sanitizedFile);
      } else {
        setBrandImageFile(file);
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setBrandImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setBrandError('');
    }
  };

  const handleBrandSubmit = async () => {
    setBrandError('');

    if (!brandFormData.name || brandFormData.name.length < 2) {
      setBrandError('Brand name is required (min 2 characters)');
      return;
    }
    if (!brandFormData.category_id) {
      setBrandError('Please select a category');
      return;
    }

    setBrandSubmitting(true);
    try {
      const brandData = {
        name: brandFormData.name.trim(),
        description: brandFormData.description.trim() || null,
        category_id: brandFormData.category_id,
      };

      if (brandDialogMode === 'add') {
        await apiService.createBrand(brandData, brandImageFile);
        setSuccess('Brand created successfully');
      } else {
        await apiService.updateBrand(selectedBrand.id, brandData, brandImageFile);
        setSuccess('Brand updated successfully');
      }

      setBrandDialogOpen(false);
      await loadData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to save brand';
      const errorDetails = err?.response?.data?.errors ? JSON.stringify(err.response.data.errors) : '';
      setBrandError(errorMessage + (errorDetails ? `: ${errorDetails}` : ''));
      if (import.meta.env.DEV) {
        console.error('Brand save error:', err);
      }
    } finally {
      setBrandSubmitting(false);
    }
  };

  const handleDeleteBrand = async (brand) => {
    if (!window.confirm(`Are you sure you want to delete brand "${brand.name}"?`)) {
      return;
    }

    setDeletingBrandId(brand.id);
    try {
      await apiService.deleteBrand(brand.id);
      setSuccess('Brand deleted successfully');
      await loadData();
      if (navigationState.selectedBrand?.id === brand.id) {
        handleBack();
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to delete brand');
    } finally {
      setDeletingBrandId(null);
    }
  };

  const handleAddProduct = (categoryId = null, brandId = null) => {
    setProductDialogMode('add');
    setSelectedProduct(null);
    setProductFormData({
      name: '',
      category_id: categoryId ? categoryId.toString() : '',
      brand_id: brandId ? brandId.toString() : '',
      description: '',
      sku: '',
      unit: '',
      price: '',
    });
    setProductImageFile(null);
    setProductImagePreview(null);
    setProductError('');
    setProductDialogOpen(true);
  };

  const handleOpenEditProduct = (product) => {
    setProductDialogMode('edit');
    setSelectedProduct(product);
    setProductFormData({
      name: product.name || '',
      category_id: product.category_id ? product.category_id.toString() : '',
      brand_id: product.brand_id ? product.brand_id.toString() : '',
      description: product.description || '',
      sku: product.sku || '',
      unit: product.unit || '',
      price: product.price ? product.price.toString() : '',
    });
    setProductImageFile(null);
    setProductImagePreview(product.image_url || null);
    setProductError('');
    setProductDialogOpen(true);
  };

  const handleProductChange = (e) => {
    const { name, value } = e.target;
    setProductFormData(prev => ({
      ...prev,
      [name]: name === 'category_id' || name === 'brand_id' ? (value === '' ? '' : value) : value,
    }));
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

    setProductSubmitting(true);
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

      if (productDialogMode === 'add') {
        await apiService.createProduct(productData, productImageFile);
        setSuccess('Product created successfully');
      } else {
        await apiService.updateProduct(selectedProduct.id, productData, productImageFile);
        setSuccess('Product updated successfully');
      }

      setProductDialogOpen(false);
      if (navigationState.view === 'category' && navigationState.selectedCategory) {
        await loadProductsForCategory(navigationState.selectedCategory.id);
      } else if (navigationState.view === 'brand' && navigationState.selectedBrand) {
        await loadProductsForBrand(navigationState.selectedBrand.id);
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to save product';
      const errorDetails = err?.response?.data?.errors ? JSON.stringify(err.response.data.errors) : '';
      setProductError(errorMessage + (errorDetails ? `: ${errorDetails}` : ''));
      if (import.meta.env.DEV) {
        console.error('Product save error:', err);
      }
    } finally {
      setProductSubmitting(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Are you sure you want to delete product "${product.name}"?`)) {
      return;
    }

    setDeletingProductId(product.id);
    try {
      await apiService.deleteProduct(product.id);
      setSuccess('Product deleted successfully');
      if (navigationState.view === 'category' && navigationState.selectedCategory) {
        await loadProductsForCategory(navigationState.selectedCategory.id);
      } else if (navigationState.view === 'brand' && navigationState.selectedBrand) {
        await loadProductsForBrand(navigationState.selectedBrand.id);
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err?.message || 'Failed to delete product');
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleViewAllProducts = (categoryId = null, brandId = null) => {
    const params = new URLSearchParams();
    if (categoryId) params.append('category_id', categoryId);
    if (brandId) params.append('brand_id', brandId);
    navigate(`/products?${params.toString()}`);
  };

  // Build nested category options for dropdown
  const buildCategoryOptions = (parentId = null, level = 0, excludeId = null) => {
    const children = getChildren(parentId);
    const options = [];
    
    children.forEach(category => {
      if (normalizeId(category.id) !== normalizeId(excludeId)) {
        options.push({
          value: category.id,
          label: '  '.repeat(level) + category.name,
          depth: level,
        });
        // Recursively add children
        options.push(...buildCategoryOptions(category.id, level + 1, excludeId));
      }
    });
    
    return options;
  };

  // Render functions
  const renderBreadcrumbs = () => {
    return (
      <Box sx={{ mb: 2, overflow: 'hidden' }}>
        <Breadcrumbs
          separator={<NavigateNext fontSize="small" />}
          aria-label="breadcrumb"
          sx={{
            '& .MuiBreadcrumbs-ol': {
              flexWrap: isMobile ? 'wrap' : 'nowrap',
            },
          }}
        >
          {navigationState.breadcrumbs.map((crumb, index) => (
            <Link
              key={index}
              color={index === navigationState.breadcrumbs.length - 1 ? 'text.primary' : 'inherit'}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (index < navigationState.breadcrumbs.length - 1) {
                  handleBreadcrumbClick(index);
                }
              }}
              sx={{
                textDecoration: 'none',
                cursor: index < navigationState.breadcrumbs.length - 1 ? 'pointer' : 'default',
                fontSize: isMobile ? '0.75rem' : 'inherit',
                '&:hover': {
                  textDecoration: index < navigationState.breadcrumbs.length - 1 ? 'underline' : 'none',
                },
              }}
            >
              {crumb.label}
            </Link>
          ))}
        </Breadcrumbs>
      </Box>
    );
  };

  const renderCategoriesView = () => {
    const rootCategories = getRootCategories();
    const filteredRootCategories = rootCategories.filter(cat =>
      cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cat.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
      <Box>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 2,
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? 2 : 0,
        }}>
          <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold">
            All Categories
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenAddCategory()}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "large"}
          >
            Add Category
          </Button>
        </Box>

        {filteredRootCategories.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Category sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              {searchTerm ? 'No categories found matching your search' : 'No categories found. Create your first category!'}
            </Typography>
          </Card>
        ) : (
          <Grid container spacing={isMobile ? 1.5 : 2}>
            {filteredRootCategories.map((category) => {
              const children = getChildren(category.id);
              const categoryBrands = getBrandsForCategory(category.id);
              const catIdNum = normalizeId(category.id);
              const categoryProducts = products.filter(p => {
                const pCategoryId = normalizeId(p.category_id);
                return pCategoryId === catIdNum;
              });
              
              return (
                <Grid item xs={12} sm={6} md={4} lg={3} key={category.id}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      '&:hover': {
                        boxShadow: 4,
                        cursor: 'pointer',
                      },
                    }}
                  >
                    <CardActionArea onClick={() => handleCategoryClick(category)}>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1.5 : 2, mb: 2 }}>
                          {category.image_url ? (
                            <Avatar
                              src={category.image_url}
                              sx={{ 
                                width: isMobile ? 48 : 56, 
                                height: isMobile ? 48 : 56,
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
                                setSelectedCategoryImage(category.image_url);
                                setSelectedCategoryImageName(category.name);
                                setCategoryImageModalOpen(true);
                              }}
                            />
                          ) : (
                            <Avatar sx={{ bgcolor: 'primary.main', width: isMobile ? 48 : 56, height: isMobile ? 48 : 56 }}>
                              <Category />
                            </Avatar>
                          )}
                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold" noWrap={isMobile}>
                              {category.name}
                            </Typography>
                            {category.description && (
                              <Typography 
                                variant="body2" 
                                color="text.secondary" 
                                noWrap={!isMobile}
                                sx={{ 
                                  fontSize: isMobile ? '0.75rem' : 'inherit',
                                  overflow: isMobile ? 'hidden' : 'visible',
                                  textOverflow: isMobile ? 'ellipsis' : 'clip',
                                }}
                              >
                                {category.description}
                              </Typography>
                            )}
                            {category.depth !== undefined && !isMobile && (
                              <Typography variant="caption" color="text.secondary">
                                Depth: {category.depth}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                          <Chip 
                            label={`${children.length} Children`} 
                            size="small" 
                            sx={{ fontSize: isMobile ? '0.7rem' : 'inherit' }}
                          />
                          <Chip 
                            label={`${categoryBrands.length} Brands`} 
                            size="small" 
                            sx={{ fontSize: isMobile ? '0.7rem' : 'inherit' }}
                          />
                          <Chip 
                            label={`${categoryProducts.length} Products`} 
                            size="small" 
                            sx={{ fontSize: isMobile ? '0.7rem' : 'inherit' }}
                          />
                        </Box>
                      </CardContent>
                    </CardActionArea>
                    <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditCategory(category);
                        }}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCategory(category);
                        }}
                        disabled={deletingCategoryId === category.id}
                      >
                        {deletingCategoryId === category.id ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                      </IconButton>
                    </Box>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Box>
    );
  };

  const renderCategoryView = () => {
    if (!navigationState.selectedCategory) return null;

    const category = navigationState.selectedCategory;
    const children = getChildren(category.id);
    const categoryBrands = getBrandsForCategory(category.id);
    const categoryIdNum = normalizeId(category.id);
    const categoryProducts = products.filter(p => {
      const pCategoryId = normalizeId(p.category_id);
      return pCategoryId === categoryIdNum && !p.brand_id;
    });

    return (
      <Box>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 3,
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? 2 : 0,
        }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold" gutterBottom>
              {category.name}
            </Typography>
            {category.description && (
              <Typography variant={isMobile ? "body2" : "body1"} color="text.secondary">
                {category.description}
              </Typography>
            )}
            {category.path && !isMobile && (
              <Typography variant="caption" color="text.secondary">
                Path: {category.path} | Depth: {category.depth || 0}
              </Typography>
            )}
          </Box>
          <Box sx={{ 
            display: 'flex', 
            gap: 1, 
            flexWrap: 'wrap',
            width: isMobile ? '100%' : 'auto',
            '& > button': {
              flex: isMobile ? '1 1 auto' : 'none',
              minWidth: isMobile ? '120px' : 'auto',
            },
          }}>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => handleOpenAddCategory(category.id)}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? 'Child' : 'Add Child Category'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => handleOpenAddBrand(category.id)}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? 'Brand' : 'Add Brand'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => handleAddProduct(category.id)}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? 'Product' : 'Add Product'}
            </Button>
            <IconButton
              color="primary"
              onClick={() => handleOpenEditCategory(category)}
              size={isMobile ? "medium" : "large"}
            >
              <Edit />
            </IconButton>
            <IconButton
              color="error"
              onClick={() => handleDeleteCategory(category)}
              size={isMobile ? "medium" : "large"}
              disabled={deletingCategoryId === category.id}
            >
              {deletingCategoryId === category.id ? <CircularProgress size={20} /> : <Delete />}
            </IconButton>
          </Box>
        </Box>

        {/* Child Categories Section */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            mb: 2,
            flexDirection: isMobile ? 'column' : 'row',
            gap: isMobile ? 1 : 0,
            alignItems: isMobile ? 'flex-start' : 'center',
          }}>
            <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold">
              Child Categories ({children.length})
            </Typography>
            {children.length === 0 && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<Add />}
                onClick={() => handleOpenAddCategory(category.id)}
              >
                Add Child Category
              </Button>
            )}
          </Box>
          {children.length > 0 ? (
            <Grid container spacing={isMobile ? 1.5 : 2}>
              {children.map((child) => {
                const childChildren = getChildren(child.id);
                const childBrands = getBrandsForCategory(child.id);
                const childIdNum = normalizeId(child.id);
                const childProducts = products.filter(p => {
                  const pCategoryId = normalizeId(p.category_id);
                  return pCategoryId === childIdNum;
                });
                
                return (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={child.id}>
                    <Card
                      sx={{
                        height: '100%',
                        '&:hover': {
                          boxShadow: 4,
                          cursor: 'pointer',
                        },
                      }}
                    >
                      <CardActionArea onClick={() => handleCategoryClick(child)}>
                        <CardContent>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1.5 : 2, mb: 1 }}>
                            {child.image_url ? (
                              <Avatar
                                src={child.image_url}
                                sx={{ 
                                  width: isMobile ? 36 : 40, 
                                  height: isMobile ? 36 : 40,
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
                                  setSelectedCategoryImage(child.image_url);
                                  setSelectedCategoryImageName(child.name);
                                  setCategoryImageModalOpen(true);
                                }}
                              />
                            ) : (
                              <Avatar sx={{ bgcolor: 'secondary.main', width: isMobile ? 36 : 40, height: isMobile ? 36 : 40 }}>
                                <Category sx={{ fontSize: isMobile ? 18 : 20 }} />
                              </Avatar>
                            )}
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold" noWrap={isMobile}>
                                {child.name}
                              </Typography>
                              {child.depth !== undefined && (
                                <Typography variant="caption" color="text.secondary">
                                  Depth: {child.depth}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                          {child.description && (
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {child.description}
                            </Typography>
                          )}
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            <Chip label={`${childChildren.length} Children`} size="small" />
                            <Chip label={`${childBrands.length} Brands`} size="small" />
                            <Chip label={`${childProducts.length} Products`} size="small" />
                          </Box>
                        </CardContent>
                      </CardActionArea>
                      <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditCategory(child);
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCategory(child);
                          }}
                          disabled={deletingCategoryId === child.id}
                        >
                          {deletingCategoryId === child.id ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                        </IconButton>
                      </Box>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          ) : (
            <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'background.default' }}>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                No child categories yet
              </Typography>
              <Button
                variant="outlined"
                startIcon={<Add />}
                onClick={() => handleOpenAddCategory(category.id)}
                sx={{ mt: 1 }}
              >
                Add Child Category
              </Button>
            </Card>
          )}
        </Box>

        {/* Brands Section */}
        <Box sx={{ mb: 3 }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold" gutterBottom>
            Brands ({categoryBrands.length})
          </Typography>
          {categoryBrands.length > 0 ? (
            <Grid container spacing={isMobile ? 1.5 : 2}>
              {categoryBrands.map((brand) => {
                const brandIdNum = normalizeId(brand.id);
                const brandProducts = products.filter(p => {
                  const pBrandId = normalizeId(p.brand_id);
                  return pBrandId === brandIdNum;
                });
                
                return (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={brand.id}>
                    <Card
                      sx={{
                        height: '100%',
                        '&:hover': {
                          boxShadow: 4,
                          cursor: 'pointer',
                        },
                      }}
                    >
                      <CardActionArea onClick={() => handleBrandClick(brand)}>
                        <CardContent>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1.5 : 2, mb: 1 }}>
                            {brand.image_url ? (
                              <Avatar
                                src={brand.image_url}
                                sx={{ 
                                  bgcolor: 'secondary.main', 
                                  width: isMobile ? 36 : 40, 
                                  height: isMobile ? 36 : 40,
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
                                  setSelectedBrandImage(brand.image_url);
                                  setSelectedBrandImageName(brand.name);
                                  setBrandImageModalOpen(true);
                                }}
                              />
                            ) : (
                              <Avatar sx={{ bgcolor: 'secondary.main', width: isMobile ? 36 : 40, height: isMobile ? 36 : 40 }}>
                                <Label sx={{ fontSize: isMobile ? 18 : 20 }} />
                              </Avatar>
                            )}
                            <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold" noWrap={isMobile} sx={{ flex: 1, minWidth: 0 }}>
                              {brand.name}
                            </Typography>
                          </Box>
                          {brand.description && (
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {brand.description}
                            </Typography>
                          )}
                          <Chip label={`${brandProducts.length} Products`} size="small" />
                        </CardContent>
                      </CardActionArea>
                      <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditBrand(brand);
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteBrand(brand);
                          }}
                          disabled={deletingBrandId === brand.id}
                        >
                          {deletingBrandId === brand.id ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                        </IconButton>
                      </Box>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          ) : (
            <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'background.default' }}>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                No brands yet
              </Typography>
              <Button
                variant="outlined"
                startIcon={<Add />}
                onClick={() => handleOpenAddBrand(category.id)}
                sx={{ mt: 1 }}
              >
                Add Brand
              </Button>
            </Card>
          )}
        </Box>

        {/* Products Section */}
        {loadingProducts ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : categoryProducts.length > 0 ? (
          <Box>
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              mb: 2,
              flexDirection: isMobile ? 'column' : 'row',
              gap: isMobile ? 1 : 0,
              alignItems: isMobile ? 'flex-start' : 'center',
            }}>
              <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold">
                Products ({categoryProducts.length})
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleViewAllProducts(category.id)}
                fullWidth={isMobile}
              >
                View All Products
              </Button>
            </Box>
            <Grid container spacing={isMobile ? 1.5 : 2}>
              {categoryProducts.slice(0, 6).map((product) => {
                const imageUrl = product.image_url || product.imageUrl;
                return (
                <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                        {imageUrl ? (
                          <Avatar 
                            src={imageUrl} 
                            sx={{ 
                              bgcolor: 'primary.main', 
                              width: isMobile ? 40 : 48, 
                              height: isMobile ? 40 : 48,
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
                              setSelectedImageProductName(product.name);
                              setImageModalOpen(true);
                            }}
                          >
                            <Inventory2 />
                          </Avatar>
                        ) : (
                          <Avatar sx={{ bgcolor: 'primary.main', width: isMobile ? 40 : 48, height: isMobile ? 40 : 48 }}>
                            <Inventory2 />
                          </Avatar>
                        )}
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                          <Typography variant={isMobile ? "body2" : "subtitle1"} fontWeight="bold" noWrap={isMobile}>
                            {product.name}
                          </Typography>
                          <Typography 
                            variant="body2" 
                            color="text.secondary"
                            sx={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}
                          >
                            SKU: {product.sku || 'N/A'} • Br {product.price || '0.00'}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                    <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenEditProduct(product)}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteProduct(product)}
                        disabled={deletingProductId === product.id}
                      >
                        {deletingProductId === product.id ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                      </IconButton>
                    </Box>
                  </Card>
                </Grid>
                );
              })}
            </Grid>
            {categoryProducts.length > 6 && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Button variant="outlined" onClick={() => handleViewAllProducts(category.id)}>
                  View All {categoryProducts.length} Products
                </Button>
              </Box>
            )}
          </Box>
        ) : null}
      </Box>
    );
  };

  const renderBrandView = () => {
    if (!navigationState.selectedBrand) return null;

    const brand = navigationState.selectedBrand;
    const brandIdNum = normalizeId(brand.id);
    const brandProducts = products.filter(p => {
      const pBrandId = normalizeId(p.brand_id);
      return pBrandId === brandIdNum;
    });

    return (
      <Box>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 3,
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? 2 : 0,
        }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold" gutterBottom>
              {brand.name}
            </Typography>
            {brand.description && (
              <Typography variant={isMobile ? "body2" : "body1"} color="text.secondary">
                {brand.description}
              </Typography>
            )}
          </Box>
          <Box sx={{ 
            display: 'flex', 
            gap: 1,
            width: isMobile ? '100%' : 'auto',
          }}>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => handleAddProduct(brand.category_id, brand.id)}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              Add Product
            </Button>
            <IconButton
              color="primary"
              onClick={() => handleOpenEditBrand(brand)}
              size={isMobile ? "medium" : "large"}
            >
              <Edit />
            </IconButton>
            <IconButton
              color="error"
              onClick={() => handleDeleteBrand(brand)}
              size={isMobile ? "medium" : "large"}
              disabled={deletingBrandId === brand.id}
            >
              {deletingBrandId === brand.id ? <CircularProgress size={20} /> : <Delete />}
            </IconButton>
          </Box>
        </Box>

        {/* Products Section */}
        {loadingProducts ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : brandProducts.length > 0 ? (
          <Box>
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              mb: 2,
              flexDirection: isMobile ? 'column' : 'row',
              gap: isMobile ? 1 : 0,
              alignItems: isMobile ? 'flex-start' : 'center',
            }}>
              <Typography variant={isMobile ? "subtitle1" : "h6"} fontWeight="bold">
                Products ({brandProducts.length})
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={() => handleViewAllProducts(brand.category_id, brand.id)}
                fullWidth={isMobile}
              >
                View All Products
              </Button>
            </Box>
            <Grid container spacing={isMobile ? 1.5 : 2}>
              {brandProducts.slice(0, 12).map((product) => {
                const imageUrl = product.image_url || product.imageUrl;
                return (
                <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                        {imageUrl ? (
                          <Avatar 
                            src={imageUrl} 
                            sx={{ 
                              bgcolor: 'primary.main', 
                              width: isMobile ? 40 : 48, 
                              height: isMobile ? 40 : 48,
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
                              setSelectedImageProductName(product.name);
                              setImageModalOpen(true);
                            }}
                          >
                            <Inventory2 />
                          </Avatar>
                        ) : (
                          <Avatar sx={{ bgcolor: 'primary.main', width: isMobile ? 40 : 48, height: isMobile ? 40 : 48 }}>
                            <Inventory2 />
                          </Avatar>
                        )}
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                          <Typography variant={isMobile ? "body2" : "subtitle1"} fontWeight="bold" noWrap={isMobile}>
                            {product.name}
                          </Typography>
                          <Typography 
                            variant="body2" 
                            color="text.secondary"
                            sx={{ fontSize: isMobile ? '0.75rem' : 'inherit' }}
                          >
                            SKU: {product.sku || 'N/A'} • Br {product.price || '0.00'}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                    <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenEditProduct(product)}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteProduct(product)}
                        disabled={deletingProductId === product.id}
                      >
                        {deletingProductId === product.id ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                      </IconButton>
                    </Box>
                  </Card>
                </Grid>
                );
              })}
            </Grid>
            {brandProducts.length > 12 && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Button variant="outlined" onClick={() => handleViewAllProducts(brand.category_id, brand.id)}>
                  View All {brandProducts.length} Products
                </Button>
              </Box>
            )}
          </Box>
        ) : (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Inventory2 sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No products yet
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleAddProduct(brand.category_id, brand.id)}
              sx={{ mt: 2 }}
            >
              Add Product
            </Button>
          </Card>
        )}
      </Box>
    );
  };

  const renderCurrentView = () => {
    switch (navigationState.view) {
      case 'categories':
        return renderCategoriesView();
      case 'category':
        return renderCategoryView();
      case 'brand':
        return renderBrandView();
      default:
        return renderCategoriesView();
    }
  };

  return (
    <DashboardLayout>
      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        imageUrl={selectedImage}
        productName={selectedImageProductName}
      />
      <ImageModal
        open={categoryImageModalOpen}
        onClose={() => setCategoryImageModalOpen(false)}
        imageUrl={selectedCategoryImage}
        productName={selectedCategoryImageName}
      />
      <ImageModal
        open={brandImageModalOpen}
        onClose={() => setBrandImageModalOpen(false)}
        imageUrl={selectedBrandImage}
        productName={selectedBrandImageName}
      />
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: isMobile ? 'flex-start' : 'center', 
        mb: 3,
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? 2 : 0,
      }}>
        <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
          Categories & Brands
        </Typography>
        {navigationState.view !== 'categories' && (
          <Button
            variant="outlined"
            startIcon={<ArrowBack />}
            onClick={handleBack}
            size={isMobile ? "small" : "medium"}
            fullWidth={isMobile}
          >
            Back
          </Button>
        )}
      </Box>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {navigationState.view === 'categories' && (
        <Card sx={{ p: 2, mb: 2 }}>
          <TextField
            fullWidth
            placeholder="Search categories..."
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
        </Card>
      )}

      {renderBreadcrumbs()}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        renderCurrentView()
      )}

      {/* Add/Edit Category Dialog */}
      <Dialog 
        open={categoryDialogOpen} 
        onClose={() => setCategoryDialogOpen(false)} 
        maxWidth="sm" 
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          {categoryDialogMode === 'add' ? 'Add Category' : 'Edit Category'}
        </DialogTitle>
        <DialogContent sx={{ px: isMobile ? 2 : 3 }}>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {categoryFormData.parent_id === null && categoryDialogMode === 'add' && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  label="Parent Category (Optional)"
                  name="parent_id"
                  value={categoryFormData.parent_id || ''}
                  onChange={handleCategoryChange}
                >
                  <MenuItem value="">None (Create Root Category)</MenuItem>
                  {buildCategoryOptions().map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}
            {categoryFormData.parent_id && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Parent Category"
                  value={flatCategories.find(c => normalizeId(c.id) === normalizeId(categoryFormData.parent_id))?.name || ''}
                  disabled
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Category Name *"
                name="name"
                value={categoryFormData.name}
                onChange={handleCategoryChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={categoryFormData.description}
                onChange={handleCategoryChange}
                multiline
                rows={3}
              />
            </Grid>
            <Grid item xs={12}>
              <InputLabel>Category Image</InputLabel>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleCategoryImageChange}
                style={{ marginTop: 8, marginBottom: 16 }}
              />
              {categoryImagePreview && (
                <Box sx={{ mt: 2, mb: 2 }}>
                  <img
                    src={categoryImagePreview}
                    alt="Preview"
                    style={{ 
                      maxWidth: isMobile ? '100%' : '200px', 
                      maxHeight: isMobile ? '200px' : '200px', 
                      objectFit: 'contain',
                      width: '100%',
                      height: 'auto',
                    }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="text.secondary">
                Supported formats: PNG, JPEG, WebP. Max size: 5MB
              </Typography>
            </Grid>
            {categoryError && (
              <Grid item xs={12}>
                <Alert severity="error">{categoryError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: isMobile ? 2 : 3, pb: isMobile ? 2 : 1, flexDirection: isMobile ? 'column-reverse' : 'row', gap: isMobile ? 1 : 0 }}>
          <Button 
            onClick={() => setCategoryDialogOpen(false)}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleCategorySubmit} 
            variant="contained"
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
            disabled={categorySubmitting}
            startIcon={categorySubmitting ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {categorySubmitting ? (categoryDialogMode === 'add' ? 'Creating...' : 'Updating...') : (categoryDialogMode === 'add' ? 'Create' : 'Update')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Brand Dialog */}
      <Dialog 
        open={brandDialogOpen} 
        onClose={() => setBrandDialogOpen(false)} 
        maxWidth="sm" 
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          {brandDialogMode === 'add' ? 'Add Brand' : 'Edit Brand'}
        </DialogTitle>
        <DialogContent sx={{ px: isMobile ? 2 : 3 }}>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Category *"
                name="category_id"
                value={brandFormData.category_id}
                onChange={handleBrandChange}
                required
                disabled={brandDialogMode === 'edit'}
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
                label="Brand Name *"
                name="name"
                value={brandFormData.name}
                onChange={handleBrandChange}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={brandFormData.description}
                onChange={handleBrandChange}
                multiline
                rows={3}
              />
            </Grid>
            <Grid item xs={12}>
              <InputLabel>Brand Image</InputLabel>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleBrandImageChange}
                style={{ marginTop: 8, marginBottom: 16 }}
              />
              {brandImagePreview && (
                <Box sx={{ mt: 2, mb: 2 }}>
                  <img
                    src={brandImagePreview}
                    alt="Preview"
                    style={{ 
                      maxWidth: isMobile ? '100%' : '200px', 
                      maxHeight: isMobile ? '200px' : '200px', 
                      objectFit: 'contain',
                      width: '100%',
                      height: 'auto',
                    }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="text.secondary">
                Supported formats: PNG, JPEG, WebP. Max size: 5MB
              </Typography>
            </Grid>
            {brandError && (
              <Grid item xs={12}>
                <Alert severity="error">{brandError}</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: isMobile ? 2 : 3, pb: isMobile ? 2 : 1, flexDirection: isMobile ? 'column-reverse' : 'row', gap: isMobile ? 1 : 0 }}>
          <Button 
            onClick={() => setBrandDialogOpen(false)}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleBrandSubmit} 
            variant="contained"
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
            disabled={brandSubmitting}
            startIcon={brandSubmitting ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {brandSubmitting ? (brandDialogMode === 'add' ? 'Creating...' : 'Updating...') : (brandDialogMode === 'add' ? 'Create' : 'Update')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Product Dialog */}
      <Dialog 
        open={productDialogOpen} 
        onClose={() => setProductDialogOpen(false)} 
        maxWidth="sm" 
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          {productDialogMode === 'add' ? 'Add Product' : 'Edit Product'}
        </DialogTitle>
        <DialogContent sx={{ px: isMobile ? 2 : 3 }}>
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
                disabled={productDialogMode === 'edit'}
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
                {brands
                  .filter(b => {
                    const brandCatId = normalizeId(b.category_id);
                    const productCatId = normalizeId(productFormData.category_id ? parseInt(productFormData.category_id) : null);
                    return brandCatId === productCatId;
                  })
                  .map((brand) => (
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
                    style={{ 
                      maxWidth: isMobile ? '100%' : '200px', 
                      maxHeight: isMobile ? '200px' : '200px', 
                      objectFit: 'contain',
                      width: '100%',
                      height: 'auto',
                    }}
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
        <DialogActions sx={{ px: isMobile ? 2 : 3, pb: isMobile ? 2 : 1, flexDirection: isMobile ? 'column-reverse' : 'row', gap: isMobile ? 1 : 0 }}>
          <Button 
            onClick={() => setProductDialogOpen(false)}
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleProductSubmit} 
            variant="contained"
            fullWidth={isMobile}
            size={isMobile ? "medium" : "medium"}
            disabled={productSubmitting}
            startIcon={productSubmitting ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {productSubmitting ? (productDialogMode === 'add' ? 'Creating...' : 'Updating...') : (productDialogMode === 'add' ? 'Create' : 'Update')}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default Categories;

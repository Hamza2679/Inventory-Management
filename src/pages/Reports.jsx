import {
  AddCircle,
  Clear,
  FileDownload,
  FilterList,
  Warning
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import RoleGuard from '../components/RoleGuard';
import EthiopianDatePicker from '../components/EthiopianDatePicker';
import { UserRole } from '../models/User';
import apiService from '../services/api';
import { useGetLowStockReportQuery, useGetProfitLossReportQuery, useGetStockReportQuery } from '../store/api/reportsApi';
import { useGetUsersQuery } from '../store/api/usersApi';
import { ethiopianToGregorianString, formatEthiopianDateDisplay, parseEthiopianDateISO } from '../utils/ethiopianDate';
import { businessDay } from '../utils/businessDate';
import { sortByLabel } from '../utils/sorting';

const PERIOD_REPORTS = ['sales', 'expenses', 'profit'];
const formatBirr = (value) => `Br ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Reports = () => {
  const { data: lowStockProducts = [] } = useGetLowStockReportQuery({ threshold: 5 });
  const [stockThreshold, setStockThreshold] = useState(10);
  const { data: stockReportData, isLoading: stockReportLoading, error: stockReportError } = useGetStockReportQuery({ 
    low_stock_threshold: stockThreshold 
  });
  const { data: users = [] } = useGetUsersQuery();
  const [exportPeriod, setExportPeriod] = useState('monthly');
  const {
    data: profitSummary,
    isFetching: profitLoading,
    error: profitError,
    refetch: refetchProfit,
  } = useGetProfitLossReportQuery({ period: exportPeriod }, { refetchOnMountOrArgChange: true });
  const [exporting, setExporting] = useState(null);
  const [exportError, setExportError] = useState('');

  // Restock dialog state
  const [restockDialogOpen, setRestockDialogOpen] = useState(false);
  const [selectedProductForRestock, setSelectedProductForRestock] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [restockLocation, setRestockLocation] = useState('');
  const [restockPurchasePrice, setRestockPurchasePrice] = useState('');
  const [restockUseProductPrice, setRestockUseProductPrice] = useState(true);
  const [restockSupplierId, setRestockSupplierId] = useState('');
  const [restockSuppliers, setRestockSuppliers] = useState([]);
  const [restockError, setRestockError] = useState('');
  const [restockSuccess, setRestockSuccess] = useState('');
  const [restocking, setRestocking] = useState(false);

  // Filter state management
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState(null);
  
  // Common filter states
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]);
  const [selectedBrandId, setSelectedBrandId] = useState('');
  const [selectedBrandIds, setSelectedBrandIds] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [period, setPeriod] = useState('');
  const [date, setDate] = useState('');
  const [includeDescendants, setIncludeDescendants] = useState(true);
  const [allowEmpty, setAllowEmpty] = useState(false);
  
  // Report-specific filter states
  const [employeeId, setEmployeeId] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [sku, setSku] = useState('');
  const [location, setLocation] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [threshold, setThreshold] = useState(10);
  const [productIds, setProductIds] = useState('');

  // Store filters for each report type
  const [reportFilters, setReportFilters] = useState({
    sales: {},
    expenses: {},
    profit: {},
    products: {},
    stock: {},
  });

  // Restock handler
  const handleOpenRestockDialog = (product) => {
    setSelectedProductForRestock(product);
    setRestockQuantity('');
    setRestockLocation('');
    setRestockPurchasePrice('');
    setRestockUseProductPrice(true);
    setRestockSupplierId('');
    setRestockError('');
    setRestockSuccess('');
    setRestockDialogOpen(true);
  };

  const handleCloseRestockDialog = () => {
    setRestockDialogOpen(false);
    setSelectedProductForRestock(null);
    setRestockQuantity('');
    setRestockLocation('');
    setRestockPurchasePrice('');
    setRestockUseProductPrice(true);
    setRestockSupplierId('');
    setRestockError('');
    setRestockSuccess('');
  };

  const handleRestock = async () => {
    setRestockError('');
    setRestocking(true);

    if (!selectedProductForRestock) {
      setRestockError('No product selected');
      setRestocking(false);
      return;
    }

    if (!restockQuantity || parseFloat(restockQuantity) <= 0) {
      setRestockError('Quantity must be greater than 0');
      setRestocking(false);
      return;
    }

    if (!restockUseProductPrice && (!restockPurchasePrice || parseFloat(restockPurchasePrice) < 0)) {
      setRestockError('Purchase price must be greater than or equal to 0');
      setRestocking(false);
      return;
    }

    try {
      const productId = selectedProductForRestock.id || selectedProductForRestock.product_id;
      const stockData = {
        product_id: productId,
        quantity: parseInt(restockQuantity),
      };
      
      // Only include location if it's not empty
      if (restockLocation && restockLocation.trim()) {
        stockData.location = restockLocation.trim();
      }

      // Add purchase_price if user specified it (not using product price)
      if (!restockUseProductPrice && restockPurchasePrice) {
        stockData.purchase_price = parseFloat(restockPurchasePrice);
      }

      // Add supplier_id if selected
      if (restockSupplierId) {
        stockData.supplier_id = parseInt(restockSupplierId);
      }
      
      await apiService.addStock(stockData);

      setRestockSuccess('Stock added successfully');
      handleCloseRestockDialog();
      // Refresh low stock products list by refetching the query
      window.location.reload(); // Simple refresh, or you could use query invalidation
      setTimeout(() => setRestockSuccess(''), 3000);
    } catch (err) {
      setRestockError(err?.message || 'Failed to add stock');
      if (import.meta.env.DEV) {
        console.error('Restock error:', err);
      }
    } finally {
      setRestocking(false);
    }
  };

  // Load categories and brands for filters
  useEffect(() => {
    const loadData = async () => {
      try {
        const [catsData, brandsData] = await Promise.all([
          apiService.getCategories(null, true),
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

  // Helper functions for category hierarchy
  const normalizeId = (id) => {
    if (!id) return null;
    return typeof id === 'string' ? parseInt(id) : id;
  };

  // Helper function for sorting users (by name, then email)
  const sortUsers = (users) => {
    return sortByLabel(users, (user) => user.name || user.email);
  };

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

  const selectedCategoryId = selectedCategoryPath.length > 0 
    ? selectedCategoryPath[selectedCategoryPath.length - 1] 
    : '';

  // Filter available brands based on selected category
  useEffect(() => {
    if (!selectedCategoryId) {
      setAvailableBrands(sortByLabel(brands));
      return;
    }

    const categoryIdNum = normalizeId(selectedCategoryId);
    const filtered = brands.filter(brand => {
      const brandCategoryId = normalizeId(brand.category_id);
      return brandCategoryId === categoryIdNum;
    });
    setAvailableBrands(sortByLabel(filtered));

    // Reset brand selection if it doesn't belong to the new category
    if (selectedBrandId) {
      const selectedBrand = brands.find(b => normalizeId(b.id) === normalizeId(selectedBrandId));
      if (selectedBrand) {
        const brandCategoryId = normalizeId(selectedBrand.category_id);
        if (brandCategoryId !== categoryIdNum) {
          setSelectedBrandId('');
        }
      } else {
        setSelectedBrandId('');
      }
    }
  }, [selectedCategoryId, brands]);

  const handleCategorySelect = (categoryId, level) => {
    const newPath = selectedCategoryPath.slice(0, level);
    if (categoryId) {
      newPath[level] = categoryId;
    }
    setSelectedCategoryPath(newPath);
    setSelectedBrandId('');
    setSelectedBrandIds([]);
  };

  // Expense types (sorted alphabetically)
  const expenseTypes = [
    'HR',
    'Insurance',
    'Maintenance',
    'Marketing',
    'Office Supplies',
    'Other',
    'Rental',
    'Taxes',
    'Transportation',
    'Utilities',
  ];

  const handleOpenFilterDialog = (reportType) => {
    setSelectedReportType(reportType);
    // Load saved filters for this report type
    const savedFilters = reportFilters[reportType] || {};
    setSelectedCategoryPath(savedFilters.categoryPath || []);
    setSelectedBrandId(savedFilters.brandId || '');
    setSelectedBrandIds(savedFilters.brandIds || []);
    setFromDate(savedFilters.fromDate || '');
    setToDate(savedFilters.toDate || '');
    setPeriod(savedFilters.period || '');
    setDate(savedFilters.date || '');
    setIncludeDescendants(savedFilters.includeDescendants !== false);
    setAllowEmpty(savedFilters.allowEmpty || false);
    setEmployeeId(savedFilters.employeeId || '');
    setExpenseType(savedFilters.expenseType || '');
    setCreatedBy(savedFilters.createdBy || '');
    setSku(savedFilters.sku || '');
    setLocation(savedFilters.location || '');
    setLowStockOnly(savedFilters.lowStockOnly || false);
    setThreshold(savedFilters.threshold || 10);
    setProductIds(savedFilters.productIds || '');
    setFilterDialogOpen(true);
  };

  const handleCloseFilterDialog = () => {
    setFilterDialogOpen(false);
    setSelectedReportType(null);
  };

  const handleClearFilters = () => {
    setSelectedCategoryPath([]);
    setSelectedBrandId('');
    setSelectedBrandIds([]);
    setFromDate('');
    setToDate('');
    setPeriod('');
    setDate('');
    setIncludeDescendants(true);
    setAllowEmpty(false);
    setEmployeeId('');
    setExpenseType('');
    setCreatedBy('');
    setSku('');
    setLocation('');
    setLowStockOnly(false);
    setThreshold(10);
    setProductIds('');
  };

  const handleApplyFilters = () => {
    if (!selectedReportType) return;

    const filters = {
      categoryPath: selectedCategoryPath,
      brandId: selectedBrandId,
      brandIds: selectedBrandIds,
      fromDate,
      toDate,
      period,
      date,
      includeDescendants,
      allowEmpty,
      employeeId,
      expenseType,
      createdBy,
      sku,
      location,
      lowStockOnly,
      threshold,
      productIds,
    };

    setReportFilters(prev => ({
      ...prev,
      [selectedReportType]: filters,
    }));

    handleCloseFilterDialog();
  };

  const buildFilterObject = (reportType) => {
    const savedFilters = reportFilters[reportType] || {};
    const filters = {};

    // Category filter
    if (savedFilters.categoryPath && savedFilters.categoryPath.length > 0) {
      const categoryId = savedFilters.categoryPath[savedFilters.categoryPath.length - 1];
      filters.category_id = categoryId;
      // Only send include_descendants when explicitly set to false
      // When true or default, don't send it (backend defaults to including descendants)
      if (savedFilters.includeDescendants === false) {
        filters.include_descendants = false;
      }
      // Don't send include_descendants when it's true or default - let backend use default behavior
    }

    // Brand filters - only add if they have values
    if (savedFilters.brandIds && Array.isArray(savedFilters.brandIds) && savedFilters.brandIds.length > 0) {
      filters.brand_ids = savedFilters.brandIds.join(',');
    } else if (savedFilters.brandId && savedFilters.brandId !== '') {
      filters.brand_id = savedFilters.brandId;
    }

    // Product IDs - only add if not empty
    if (savedFilters.productIds && savedFilters.productIds.trim() !== '') {
      filters.product_ids = savedFilters.productIds.trim();
    }

    // Date range - convert Ethiopian dates to Gregorian before sending to API
    if (savedFilters.fromDate && savedFilters.fromDate !== '') {
      const gregDate = ethiopianToGregorianString(savedFilters.fromDate);
      if (gregDate) {
        // Validate the converted date is reasonable (between 1900 and 2100)
        const year = parseInt(gregDate.split('-')[0], 10);
        if (year >= 1900 && year <= 2100) {
          filters.from = gregDate;
        } else if (import.meta.env.DEV) {
          console.warn('Invalid converted date for fromDate:', gregDate, 'from Ethiopian:', savedFilters.fromDate);
        }
      } else if (import.meta.env.DEV) {
        console.warn('Failed to convert fromDate:', savedFilters.fromDate);
      }
    }
    if (savedFilters.toDate && savedFilters.toDate !== '') {
      const gregDate = ethiopianToGregorianString(savedFilters.toDate);
      if (gregDate) {
        const year = parseInt(gregDate.split('-')[0], 10);
        if (year >= 1900 && year <= 2100) {
          filters.to = gregDate;
        } else if (import.meta.env.DEV) {
          console.warn('Invalid converted date for toDate:', gregDate, 'from Ethiopian:', savedFilters.toDate);
        }
      } else if (import.meta.env.DEV) {
        console.warn('Failed to convert toDate:', savedFilters.toDate);
      }
    }
    // Chosen dates win, then the period in the filters, then the period of the page
    if (PERIOD_REPORTS.includes(reportType) && !filters.from && !filters.to) {
      const reportPeriod = savedFilters.period || exportPeriod;
      if (reportPeriod !== 'all') filters.period = reportPeriod;
    }
    if (filters.period && savedFilters.period && savedFilters.date) {
      const gregDate = ethiopianToGregorianString(savedFilters.date);
      if (gregDate) {
        const year = parseInt(gregDate.split('-')[0], 10);
        if (year >= 1900 && year <= 2100) {
          filters.date = gregDate;
        } else if (import.meta.env.DEV) {
          console.warn('Invalid converted date for date:', gregDate, 'from Ethiopian:', savedFilters.date);
        }
      } else if (import.meta.env.DEV) {
        console.warn('Failed to convert date:', savedFilters.date);
      }
    }

    // Report-specific filters
    if (reportType === 'sales' || reportType === 'profit') {
      if (savedFilters.employeeId && savedFilters.employeeId !== '') {
        filters.employee_id = savedFilters.employeeId;
      }
    }
    if (reportType === 'expenses') {
      if (savedFilters.expenseType && savedFilters.expenseType !== '') {
        filters.expense_type = savedFilters.expenseType;
      }
      if (savedFilters.createdBy && savedFilters.createdBy !== '') {
        filters.created_by = savedFilters.createdBy;
      }
    }
    if (reportType === 'products') {
      if (savedFilters.sku && savedFilters.sku.trim() !== '') {
        filters.sku = savedFilters.sku.trim();
      }
    }
    if (reportType === 'stock') {
      if (savedFilters.location && savedFilters.location.trim() !== '') {
        filters.location = savedFilters.location.trim();
      }
      if (savedFilters.lowStockOnly === true) {
        filters.low_stock_only = true;
        if (savedFilters.threshold && savedFilters.threshold > 0) {
          filters.threshold = savedFilters.threshold;
        }
      }
    }

    // Allow empty - only send when explicitly true
    if (savedFilters.allowEmpty === true) {
      filters.allow_empty = true;
    }

    return filters;
  };

  const getActiveFiltersCount = (reportType) => {
    const filters = reportFilters[reportType] || {};
    let count = 0;
    if (filters.categoryPath && filters.categoryPath.length > 0) count++;
    if (filters.brandId || (filters.brandIds && filters.brandIds.length > 0)) count++;
    if (filters.productIds) count++;
    if (filters.fromDate || filters.toDate) count++;
    if (filters.period) count++;
    if (filters.employeeId) count++;
    if (filters.expenseType) count++;
    if (filters.createdBy) count++;
    if (filters.sku) count++;
    if (filters.location) count++;
    if (filters.lowStockOnly) count++;
    return count;
  };

  const handleRemoveFilter = (reportType, filterKey) => {
    setReportFilters(prev => {
      const updated = { ...prev[reportType] };
      delete updated[filterKey];
      return { ...prev, [reportType]: updated };
    });
  };

  const handleExport = async (reportType) => {
    setExporting(reportType);
    setExportError('');

    try {
      let blob;
      let filename;
      const day = businessDay();
      const filters = buildFilterObject(reportType);

      // Debug logging (development only)
      if (import.meta.env.DEV) {
        console.log(`[${reportType}] Export filters:`, filters);
        console.log(`[${reportType}] Saved filters:`, reportFilters[reportType]);
      }

      switch (reportType) {
        case 'sales':
          blob = await apiService.exportSalesReportExcel(filters);
          filename = `sales_report_${day}.xlsx`;
          break;
        case 'expenses':
          blob = await apiService.exportExpensesReportExcel(filters);
          filename = `expenses_report_${day}.xlsx`;
          break;
        case 'profit':
          blob = await apiService.exportProfitReportExcel(filters);
          filename = `profit_report_${day}.xlsx`;
          break;
        case 'products':
          blob = await apiService.exportProductsReportExcel(filters);
          filename = `products_report_${day}.xlsx`;
          break;
        case 'stock':
          blob = await apiService.exportStockReportExcel(filters);
          filename = `stock_report_${day}.xlsx`;
          break;
        default:
          throw new Error('Invalid report type');
      }

      apiService.downloadBlob(blob, filename);
    } catch (err) {
      let responseMessage = err?.response?.data?.message;
      const responseData = err?.response?.data;

      if (!responseMessage && responseData instanceof Blob) {
        try {
          const parsedResponse = JSON.parse(await responseData.text());
          responseMessage = parsedResponse?.message || parsedResponse?.error;
        } catch {
          responseMessage = '';
        }
      }

      // Handle 404 for empty reports
      if (err?.response?.status === 404) {
        setExportError(responseMessage || `No data available for ${reportType} report with selected filters. Try adjusting your filters or enable "Allow Empty Reports" in filter options.`);
      } else {
        setExportError(responseMessage || err?.message || `Failed to export ${reportType} report`);
      }
      if (import.meta.env.DEV) {
        console.error('Export error:', err);
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <DashboardLayout>
      <RoleGuard requiredRoles={[UserRole.OWNER, UserRole.ADMIN]}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Reports & Analytics
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={exportPeriod}
              label="Period"
              onChange={(e) => setExportPeriod(e.target.value)}
            >
              <MenuItem value="daily">Daily</MenuItem>
              <MenuItem value="weekly">Weekly</MenuItem>
              <MenuItem value="monthly">Monthly</MenuItem>
              <MenuItem value="quarterly">Quarterly</MenuItem>
              <MenuItem value="yearly">Yearly</MenuItem>
              <MenuItem value="all">All time</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>

      {exportError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setExportError('')}>
          {exportError}
        </Alert>
      )}

      {/* Profit summary for the chosen period */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold">
            Profit Summary
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {exportPeriod === 'all' ? 'All time' : profitSummary?.date_range?.label || ''}
          </Typography>
          {profitError ? (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={refetchProfit}>Try again</Button>}>
              The profit summary could not be loaded.
            </Alert>
          ) : (
            <Grid container spacing={2} sx={{ opacity: profitLoading ? 0.5 : 1 }}>
              {[
                ['Revenue', profitSummary?.revenue],
                ['Cost of goods', profitSummary?.cost],
                ['Gross profit', profitSummary?.gross_profit],
                ['Expenses', profitSummary?.expenses],
                ['Net profit', profitSummary?.net_profit],
              ].map(([label, value]) => (
                <Grid item xs={6} sm={4} md key={label}>
                  <Typography variant="body2" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    fontWeight="bold"
                    color={label === 'Net profit' ? (value < 0 ? 'error.main' : 'success.main') : 'text.primary'}
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {profitSummary ? formatBirr(value) : '...'}
                  </Typography>
                </Grid>
              ))}
            </Grid>
          )}
        </CardContent>
      </Card>

      {/* Excel Export Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <FileDownload color="primary" />
            <Typography variant="h6" fontWeight="bold">
              Export Reports to Excel
            </Typography>
          </Box>
          {/* Active Filters Display */}
          {Object.keys(reportFilters).some(type => getActiveFiltersCount(type) > 0) && (
            <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {['sales', 'expenses', 'profit', 'products', 'stock'].map((type) => {
                const count = getActiveFiltersCount(type);
                if (count === 0) return null;
                const filters = reportFilters[type] || {};
                return (
                  <Box key={type} sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                    <Typography variant="caption" fontWeight="bold" sx={{ mr: 0.5 }}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}:
                    </Typography>
                    {filters.categoryPath && filters.categoryPath.length > 0 && (
                      <Chip
                        label={`Category (${filters.categoryPath.length} levels)`}
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'categoryPath')}
                      />
                    )}
                    {(filters.brandId || (filters.brandIds && filters.brandIds.length > 0)) && (
                      <Chip
                        label={filters.brandIds?.length > 0 ? `${filters.brandIds.length} Brands` : 'Brand'}
                        size="small"
                        onDelete={() => {
                          handleRemoveFilter(type, 'brandId');
                          handleRemoveFilter(type, 'brandIds');
                        }}
                      />
                    )}
                    {filters.fromDate && (() => {
                      const parsed = parseEthiopianDateISO(filters.fromDate);
                      const displayText = parsed ? formatEthiopianDateDisplay(parsed.year, parsed.month, parsed.day) : filters.fromDate;
                      return (
                        <Chip
                          label={`From: ${displayText}`}
                          size="small"
                          onDelete={() => handleRemoveFilter(type, 'fromDate')}
                        />
                      );
                    })()}
                    {filters.toDate && (() => {
                      const parsed = parseEthiopianDateISO(filters.toDate);
                      const displayText = parsed ? formatEthiopianDateDisplay(parsed.year, parsed.month, parsed.day) : filters.toDate;
                      return (
                        <Chip
                          label={`To: ${displayText}`}
                          size="small"
                          onDelete={() => handleRemoveFilter(type, 'toDate')}
                        />
                      );
                    })()}
                    {filters.period && (
                      <Chip
                        label={`Period: ${filters.period}`}
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'period')}
                      />
                    )}
                    {filters.employeeId && (
                      <Chip
                        label="Employee"
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'employeeId')}
                      />
                    )}
                    {filters.expenseType && (
                      <Chip
                        label={`Type: ${filters.expenseType}`}
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'expenseType')}
                      />
                    )}
                    {filters.sku && (
                      <Chip
                        label={`SKU: ${filters.sku}`}
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'sku')}
                      />
                    )}
                    {filters.location && (
                      <Chip
                        label={`Location: ${filters.location}`}
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'location')}
                      />
                    )}
                    {filters.lowStockOnly && (
                      <Chip
                        label="Low Stock Only"
                        size="small"
                        onDelete={() => handleRemoveFilter(type, 'lowStockOnly')}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={exporting === 'sales' ? <CircularProgress size={16} /> : <FileDownload />}
                  onClick={() => handleExport('sales')}
                  disabled={exporting !== null}
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                >
                  Export Sales Report
                </Button>
                <Badge badgeContent={getActiveFiltersCount('sales')} color="primary">
                  <IconButton
                    onClick={() => handleOpenFilterDialog('sales')}
                    color="primary"
                    size="small"
                  >
                    <FilterList />
                  </IconButton>
                </Badge>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={exporting === 'expenses' ? <CircularProgress size={16} /> : <FileDownload />}
                  onClick={() => handleExport('expenses')}
                  disabled={exporting !== null}
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                >
                  Export Expenses Report
                </Button>
                <Badge badgeContent={getActiveFiltersCount('expenses')} color="primary">
                  <IconButton
                    onClick={() => handleOpenFilterDialog('expenses')}
                    color="primary"
                    size="small"
                  >
                    <FilterList />
                  </IconButton>
                </Badge>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={exporting === 'profit' ? <CircularProgress size={16} /> : <FileDownload />}
                  onClick={() => handleExport('profit')}
                  disabled={exporting !== null}
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                >
                  Export Profit Report
                </Button>
                <Badge badgeContent={getActiveFiltersCount('profit')} color="primary">
                  <IconButton
                    onClick={() => handleOpenFilterDialog('profit')}
                    color="primary"
                    size="small"
                  >
                    <FilterList />
                  </IconButton>
                </Badge>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={exporting === 'products' ? <CircularProgress size={16} /> : <FileDownload />}
                  onClick={() => handleExport('products')}
                  disabled={exporting !== null}
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                >
                  Export Products Report
                </Button>
                <Badge badgeContent={getActiveFiltersCount('products')} color="primary">
                  <IconButton
                    onClick={() => handleOpenFilterDialog('products')}
                    color="primary"
                    size="small"
                  >
                    <FilterList />
                  </IconButton>
                </Badge>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={exporting === 'stock' ? <CircularProgress size={16} /> : <FileDownload />}
                  onClick={() => handleExport('stock')}
                  disabled={exporting !== null}
                  sx={{ justifyContent: 'flex-start', flex: 1 }}
                >
                  Export Stock Report
                </Button>
                <Badge badgeContent={getActiveFiltersCount('stock')} color="primary">
                  <IconButton
                    onClick={() => handleOpenFilterDialog('stock')}
                    color="primary"
                    size="small"
                  >
                    <FilterList />
                  </IconButton>
                </Badge>
              </Box>
            </Grid>
          </Grid>
          <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Note: Sales, Expenses and Profit reports use the Period at the top of this page. Click the filter icon next to a report to choose other dates, a category, a brand and more.
            <Box sx={{ mt: 2, p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
              <Typography variant="body2" color="info.dark">
                <strong>FIFO Inventory Costing:</strong> All reports use FIFO (First In First Out) costing method. 
                Sales reports show actual cost prices and profit calculations based on purchase prices. 
                Stock reports include FIFO inventory values alongside regular values.
              </Typography>
            </Box>
          </Typography>
        </CardContent>
      </Card>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Low Stock Report
              </Typography>
              {lowStockProducts.length === 0 ? (
                <Box sx={{ textAlign: 'center', p: 4 }}>
                  <Typography color="text.secondary">No low stock items</Typography>
                </Box>
              ) : (
                <List>
                  {lowStockProducts.slice(0, 5).map((product) => (
                    <ListItem key={product.id || product._id}>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'error.main' }}>
                          <Warning />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={product.name || 'Unknown Product'}
                        secondary={`Current stock: ${product.quantity || 0} units`}
                      />
                      <Button 
                        variant="outlined" 
                        size="small"
                        color="success"
                        startIcon={<AddCircle />}
                        onClick={() => handleOpenRestockDialog(product)}
                      >
                        Restock
                      </Button>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Stock Report Section */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" fontWeight="bold">
                  Stock Report
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <TextField
                    size="small"
                    type="number"
                    label="Low Stock Threshold"
                    value={stockThreshold}
                    onChange={(e) => setStockThreshold(parseInt(e.target.value) || 10)}
                    inputProps={{ min: 1 }}
                    sx={{ width: 150 }}
                  />
                </Box>
              </Box>

              {stockReportLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : stockReportError ? (
                <Alert severity="error">
                  Failed to load stock report: {stockReportError?.message || 'Unknown error'}
                </Alert>
              ) : !stockReportData ? (
                <Box sx={{ textAlign: 'center', p: 4 }}>
                  <Typography color="text.secondary">No stock data available</Typography>
                </Box>
              ) : (
                <>
                  {/* Summary Cards */}
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ bgcolor: 'background.paper', boxShadow: 2 }}>
                        <CardContent>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Total Products
                          </Typography>
                          <Typography variant="h5" fontWeight="bold">
                            {stockReportData.summary?.total_products || 0}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ bgcolor: 'background.paper', boxShadow: 2 }}>
                        <CardContent>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Total Quantity
                          </Typography>
                          <Typography variant="h5" fontWeight="bold">
                            {stockReportData.summary?.total_quantity || 0}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ bgcolor: 'background.paper', boxShadow: 2 }}>
                        <CardContent>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Total FIFO Value
                          </Typography>
                          <Typography variant="h5" fontWeight="bold">
                            {stockReportData.summary?.total_fifo_value?.toLocaleString() || 0} birr
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Card sx={{ bgcolor: 'background.paper', boxShadow: 2, borderLeft: '4px solid', borderColor: 'error.main' }}>
                        <CardContent>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Low Stock Items
                          </Typography>
                          <Typography variant="h5" fontWeight="bold" color="error.main">
                            {stockReportData.summary?.low_stock_count || 0}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>

                  {/* Categories */}
                  {stockReportData.categories && stockReportData.categories.length > 0 ? (
                    <Box>
                      {stockReportData.categories.map((category) => (
                        <Card key={category.name || category.path} sx={{ mb: 3 }}>
                          <Box
                            sx={{
                              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                              color: 'white',
                              p: 2,
                              borderRadius: '4px 4px 0 0',
                            }}
                          >
                            <Typography variant="h6" fontWeight="bold" gutterBottom>
                              {category.path || category.name}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1 }}>
                              <Typography variant="body2">
                                <strong>Total:</strong> {category.totals?.quantity || 0} items
                              </Typography>
                              <Typography variant="body2">
                                <strong>Value:</strong> {category.totals?.fifo_value?.toLocaleString() || 0} birr
                              </Typography>
                              {category.totals?.low_stock_count > 0 && (
                                <Typography variant="body2" sx={{ color: '#fee2e2' }}>
                                  <strong>Low Stock:</strong> {category.totals.low_stock_count} items
                                </Typography>
                              )}
                            </Box>
                          </Box>
                          <TableContainer component={Paper} variant="outlined">
                            <Table>
                              <TableHead>
                                <TableRow>
                                  <TableCell><strong>Product</strong></TableCell>
                                  <TableCell><strong>Brand</strong></TableCell>
                                  <TableCell align="right"><strong>Quantity</strong></TableCell>
                                  <TableCell align="right"><strong>FIFO Value</strong></TableCell>
                                  <TableCell align="center"><strong>Status</strong></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {category.products && category.products.length > 0 ? (
                                  category.products.map((product, index) => {
                                    const isOutOfStock = product.quantity === 0;
                                    const isLowStock = product.is_low_stock === true;
                                    const uniqueKey = `${category.name || category.path || 'category'}-${product.id || index}-${product.sku || ''}`;
                                    
                                    return (
                                      <TableRow
                                        key={uniqueKey}
                                        sx={{
                                          ...(isOutOfStock && {
                                            bgcolor: '#f3f4f6',
                                            color: '#9ca3af',
                                            '& td': {
                                              textDecoration: 'line-through',
                                            },
                                          }),
                                          ...(isLowStock && !isOutOfStock && {
                                            bgcolor: '#fee2e2',
                                            color: '#dc2626',
                                            fontWeight: 'bold',
                                          }),
                                          ...(!isLowStock && !isOutOfStock && {
                                            bgcolor: 'white',
                                          }),
                                        }}
                                      >
                                        <TableCell>{product.name}</TableCell>
                                        <TableCell>
                                          {product.brand_name ? (
                                            <Chip label={product.brand_name} size="small" variant="outlined" />
                                          ) : (
                                            '-'
                                          )}
                                        </TableCell>
                                        <TableCell align="right">{product.quantity}</TableCell>
                                        <TableCell align="right">
                                          {product.fifo_value?.toLocaleString() || 0} birr
                                        </TableCell>
                                        <TableCell align="center">
                                          {isOutOfStock ? (
                                            <Chip label="Out" size="small" color="default" />
                                          ) : isLowStock ? (
                                            <Chip label="Low" size="small" color="error" />
                                          ) : (
                                            <Chip label="OK" size="small" color="success" />
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })
                                ) : (
                                  <TableRow>
                                    <TableCell colSpan={5} align="center">
                                      <Typography color="text.secondary">No products in this category</Typography>
                                    </TableCell>
                                  </TableRow>
                                )}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Card>
                      ))}
                    </Box>
                  ) : (
                    <Box sx={{ textAlign: 'center', p: 4 }}>
                      <Typography color="text.secondary">No categories found</Typography>
                    </Box>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Dialog */}
      <Dialog open={filterDialogOpen} onClose={handleCloseFilterDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight="bold">
              Filter {selectedReportType ? selectedReportType.charAt(0).toUpperCase() + selectedReportType.slice(1) : ''} Report
            </Typography>
            <IconButton onClick={handleCloseFilterDialog} size="small">
              <Clear />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {/* Category Filters - for Sales, Profit, Products, Stock */}
            {(selectedReportType === 'sales' || selectedReportType === 'profit' || selectedReportType === 'products' || selectedReportType === 'stock') && (
              <>
                {/* Level 1: Root Categories */}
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

                {/* Dynamic Subcategory Filters */}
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
                        label={`Category Level ${level + 2}`}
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

                {/* Brand Filter */}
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

                {/* Include Descendants Toggle */}
                {selectedCategoryId && (
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={includeDescendants}
                          onChange={(e) => setIncludeDescendants(e.target.checked)}
                        />
                      }
                      label="Include subcategories (descendants)"
                    />
                  </Grid>
                )}

                {/* Product IDs */}
                {(selectedReportType === 'sales' || selectedReportType === 'profit' || selectedReportType === 'products' || selectedReportType === 'stock') && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Product IDs (comma-separated)"
                      value={productIds}
                      onChange={(e) => setProductIds(e.target.value)}
                      placeholder="e.g., 1,2,3"
                      helperText="Enter product IDs separated by commas"
                    />
                  </Grid>
                )}
              </>
            )}

            {/* Date Range Filters */}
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

            {/* Period Filter */}
            {(selectedReportType === 'sales' || selectedReportType === 'expenses' || selectedReportType === 'profit') && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Period"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                  >
                    <MenuItem value="">No Period</MenuItem>
                    <MenuItem value="daily">Daily</MenuItem>
                    <MenuItem value="weekly">Weekly</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="quarterly">Quarterly</MenuItem>
                    <MenuItem value="yearly">Yearly</MenuItem>
                  </TextField>
                </Grid>
                {period && (
                  <Grid item xs={12} md={6}>
                    <EthiopianDatePicker
                      label="Reference Date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                    <Box sx={{ mt: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>
                      Date to calculate period from
                    </Box>
                  </Grid>
                )}
              </>
            )}

            {/* Sales/Profit Specific Filters */}
            {(selectedReportType === 'sales' || selectedReportType === 'profit') && (
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Employee"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                >
                  <MenuItem value="">All Employees</MenuItem>
                  {sortUsers(users.filter(u => u.role === 'employee' || u.role === 'EMPLOYEE')).map((user) => (
                    <MenuItem key={user.id} value={user.id}>
                      {user.name || user.email}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            {/* Expenses Specific Filters */}
            {selectedReportType === 'expenses' && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Expense Type"
                    value={expenseType}
                    onChange={(e) => setExpenseType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    {expenseTypes.map((type) => (
                      <MenuItem key={type} value={type}>
                        {type}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    select
                    label="Created By"
                    value={createdBy}
                    onChange={(e) => setCreatedBy(e.target.value)}
                  >
                    <MenuItem value="">All Users</MenuItem>
                    {sortUsers(users).map((user) => (
                      <MenuItem key={user.id} value={user.id}>
                        {user.name || user.email}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </>
            )}

            {/* Products Specific Filters */}
            {selectedReportType === 'products' && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="SKU Search"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Enter SKU to search"
                />
              </Grid>
            )}

            {/* Stock Specific Filters */}
            {selectedReportType === 'stock' && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Warehouse, Store, etc."
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={lowStockOnly}
                        onChange={(e) => setLowStockOnly(e.target.checked)}
                      />
                    }
                    label="Low Stock Only"
                  />
                </Grid>
                {lowStockOnly && (
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Threshold"
                      value={threshold}
                      onChange={(e) => setThreshold(parseInt(e.target.value) || 10)}
                      inputProps={{ min: 1 }}
                    />
                  </Grid>
                )}
              </>
            )}

            {/* Allow Empty Reports */}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={allowEmpty}
                    onChange={(e) => setAllowEmpty(e.target.checked)}
                  />
                }
                label="Allow empty reports (export even if no data matches filters)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClearFilters} color="secondary">
            Clear All
          </Button>
          <Button onClick={handleCloseFilterDialog}>
            Cancel
          </Button>
          <Button onClick={handleApplyFilters} variant="contained">
            Apply Filters
          </Button>
        </DialogActions>
      </Dialog>

      {/* Restock Dialog */}
      <Dialog open={restockDialogOpen} onClose={handleCloseRestockDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight="bold">
              Restock Product
            </Typography>
            <IconButton onClick={handleCloseRestockDialog} size="small">
              <Clear />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedProductForRestock && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                {selectedProductForRestock.name || 'Unknown Product'}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Current stock: {selectedProductForRestock.quantity || 0} units
              </Typography>
              
              {restockError && (
                <Alert severity="error" sx={{ mt: 2, mb: 2 }} onClose={() => setRestockError('')}>
                  {restockError}
                </Alert>
              )}
              
              {restockSuccess && (
                <Alert severity="success" sx={{ mt: 2, mb: 2 }}>
                  {restockSuccess}
                </Alert>
              )}

              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Quantity to Add"
                    value={restockQuantity}
                    onChange={(e) => setRestockQuantity(e.target.value)}
                    inputProps={{ min: 1 }}
                    required
                    helperText="Enter the quantity to add to stock"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Location (Optional)"
                    value={restockLocation}
                    onChange={(e) => setRestockLocation(e.target.value)}
                    placeholder="Warehouse, Store, etc."
                    helperText="Optional: Specify the location for this stock"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <input
                      type="checkbox"
                      checked={restockUseProductPrice}
                      onChange={(e) => {
                        setRestockUseProductPrice(e.target.checked);
                        if (e.target.checked) {
                          setRestockPurchasePrice('');
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                    <Typography variant="body2">
                      Use product price ({selectedProductForRestock?.price || 'N/A'} birr)
                    </Typography>
                  </Box>
                </Grid>
                {!restockUseProductPrice && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Purchase Price (birr) *"
                      type="number"
                      value={restockPurchasePrice}
                      onChange={(e) => setRestockPurchasePrice(e.target.value)}
                      required={!restockUseProductPrice}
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
                    value={restockSupplierId}
                    onChange={(e) => setRestockSupplierId(e.target.value)}
                  >
                    <MenuItem value="">Select Supplier</MenuItem>
                    {restockSuppliers.map((supplier) => (
                      <MenuItem key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseRestockDialog} disabled={restocking}>
            Cancel
          </Button>
          <Button 
            onClick={handleRestock} 
            variant="contained" 
            color="success"
            disabled={restocking || !restockQuantity || parseFloat(restockQuantity) <= 0 || (!restockUseProductPrice && (!restockPurchasePrice || parseFloat(restockPurchasePrice) < 0))}
            startIcon={restocking ? <CircularProgress size={16} /> : <AddCircle />}
          >
            {restocking ? 'Adding...' : 'Add Stock'}
          </Button>
        </DialogActions>
      </Dialog>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default Reports;

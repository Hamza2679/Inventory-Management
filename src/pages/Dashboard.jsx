import {
  Analytics,
  AttachMoney,
  Category,
  Inventory2,
  Label,
  MenuBook,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Warehouse,
  Warning
} from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import DashboardCard from '../components/DashboardCard';
import DashboardLayout from '../components/DashboardLayout';
import DateDisplay from '../components/DateDisplay';
import { useRole } from '../hooks/useRole';
import apiService from '../services/api';

// Request deduplication cache for dashboard API calls
const dashboardRequestCache = {
  summary: { promise: null, timestamp: 0 },
  stockGraph: { promise: null, timestamp: 0 },
  salesGraph: { promise: null, timestamp: 0 },
  activities: { promise: null, timestamp: 0 },
};

const CACHE_DURATION = 5000; // 5 seconds cache to prevent duplicate requests

const getCachedRequest = (key, requestFn) => {
  const now = Date.now();

  // Initialize cache entry if it doesn't exist (for dynamic keys)
  if (!dashboardRequestCache[key]) {
    dashboardRequestCache[key] = { promise: null, timestamp: 0 };
  }

  const cached = dashboardRequestCache[key];

  // If there's a pending request, return it
  if (cached && cached.promise && (now - cached.timestamp) < CACHE_DURATION) {
    return cached.promise;
  }

  // Create new request and cache it
  const promise = requestFn().finally(() => {
    // Clear cache after request completes
    setTimeout(() => {
      if (dashboardRequestCache[key]) {
        dashboardRequestCache[key].promise = null;
      }
    }, CACHE_DURATION);
  });

  dashboardRequestCache[key] = { promise, timestamp: now };
  return promise;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { isOwnerOrAdmin } = useRole();
  const [dashboardData, setDashboardData] = useState(null);
  const [salesGraphData, setSalesGraphData] = useState(null);
  const [stockGraphData, setStockGraphData] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [graphPeriod, setGraphPeriod] = useState('daily');
  const [errorMessage, setErrorMessage] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const hasLoadedRef = React.useRef(false); // Prevent StrictMode double-mounting
  const activitiesLoadingRef = React.useRef(false); // Prevent concurrent activity requests
  const dashboardLoadingRef = React.useRef(false); // Prevent concurrent dashboard data requests
  const stockGraphLoadingRef = React.useRef(false); // Prevent concurrent stock graph requests
  const salesGraphLoadingRef = React.useRef(false); // Prevent concurrent sales graph requests

  // Define helper functions before useEffect
  const loadStockGraph = useCallback(async () => {
    // Prevent concurrent requests
    if (stockGraphLoadingRef.current) {
      return;
    }

    try {
      stockGraphLoadingRef.current = true;
      const data = await getCachedRequest('stockGraph', () =>
        apiService.getStockValueGraphData(12)
      );
      setStockGraphData(data);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading stock graph:', err);
      }
      setStockGraphData(null);
    } finally {
      stockGraphLoadingRef.current = false;
    }
  }, []);

  const loadActivities = useCallback(async () => {
    // Prevent concurrent requests
    if (activitiesLoadingRef.current) {
      return;
    }

    try {
      activitiesLoadingRef.current = true;
      setLoadingActivities(true);
      // Get recent activity logs (last 10, sorted by most recent)
      // API returns { data: [...], pagination: {...} }, getActivityLogs extracts the data array
      // Use cached request to prevent duplicates
      const data = await getCachedRequest('activities', () =>
        apiService.getActivityLogs({ limit: 10, offset: 0 })
      );

      // Log for debugging
      if (data && data.length > 0) {
        if (import.meta.env.DEV) {
          console.log('Sample activity log:', data[0]);
        }
      }

      // Backend uses 'timestamp' field, sort by it descending (most recent first)
      const sorted = (Array.isArray(data) ? data : [])
        .map(activity => {
          // Ensure we have a timestamp field
          if (!activity.timestamp && activity.created_at) {
            activity.timestamp = activity.created_at;
          }
          if (!activity.timestamp && activity.createdAt) {
            activity.timestamp = activity.createdAt;
          }
          return activity;
        })
        .sort((a, b) => {
          const dateA = new Date(a.timestamp || a.created_at || a.createdAt || 0);
          const dateB = new Date(b.timestamp || b.created_at || b.createdAt || 0);
          return dateB - dateA;
        })
        .slice(0, 10);
      setActivities(sorted);
      return sorted;
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading activity logs:', err);
      }
      setActivities([]);
      return [];
    } finally {
      setLoadingActivities(false);
      activitiesLoadingRef.current = false;
    }
  }, []);

  const loadSalesGraph = useCallback(async () => {
    // Prevent concurrent requests
    if (salesGraphLoadingRef.current) {
      return;
    }

    try {
      salesGraphLoadingRef.current = true;
      const months = graphPeriod === 'daily' ? 1 : 12;
      // Create cache key that includes period to cache different periods separately
      const cacheKey = `salesGraph_${graphPeriod}_${months}`;
      const data = await getCachedRequest(cacheKey, () =>
        apiService.getSalesGraphData(graphPeriod, months)
      );
      setSalesGraphData(data);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Error loading sales graph:', err);
      }
      setSalesGraphData(null);
    } finally {
      salesGraphLoadingRef.current = false;
    }
  }, [graphPeriod]);

  // Normalize dashboard data structure to handle API response variations
  const normalizeDashboardData = useCallback((data) => {
    if (!data) return null;

    // If data already has overview structure, return as is
    if (data.overview) {
      return data;
    }

    // If data is flat structure, wrap it in overview
    // Check if it looks like a flat structure (has top-level properties that should be in overview)
    if (data.total_products !== undefined || data.total_stock_value !== undefined) {
      return {
        overview: {
          total_products: data.total_products || 0,
          total_stock_value: data.total_stock_value || 0,
          low_stock_count: data.low_stock_count || 0,
          today_sales: data.today_sales || { revenue: 0, transactions: 0, quantity_sold: 0 },
          this_month: data.this_month || null,
          growth: data.growth || null,
        },
        recent_sales: data.recent_sales || data.recentSales || [],
        top_products: data.top_products || data.topProducts || [],
      };
    }

    // If data structure is unexpected, try to create minimal valid structure
    return {
      overview: {
        total_products: data.totalProducts || 0,
        total_stock_value: data.totalStockValue || 0,
        low_stock_count: data.lowStockCount || 0,
        today_sales: data.todaySales || { revenue: 0, transactions: 0, quantity_sold: 0 },
        this_month: data.thisMonth || null,
        growth: data.growth || null,
      },
      recent_sales: data.recent_sales || data.recentSales || [],
      top_products: data.top_products || data.topProducts || [],
    };
  }, []);

  // Load dashboard data on mount
  useEffect(() => {
    // Prevent duplicate calls from React StrictMode
    if (hasLoadedRef.current) {
      return;
    }
    hasLoadedRef.current = true;

    let isMounted = true;
    let errorDetails = null;
    let loadingTimeout = null;

    const loadDashboardData = async () => {
      // Prevent concurrent requests
      if (dashboardLoadingRef.current) {
        return;
      }

      try {
        dashboardLoadingRef.current = true;
        setIsLoading(true);
        errorDetails = null;

        // Set a maximum loading timeout (30 seconds) to prevent infinite loading
        loadingTimeout = setTimeout(() => {
          if (isMounted) {
            setIsLoading(false);
            setErrorMessage('Request timeout: Dashboard data is taking too long to load. Please try again.');
            dashboardLoadingRef.current = false;
          }
        }, 30000);

        // Load dashboard summary and stock graph in parallel (sales graph loaded separately)
        // Use cached requests to prevent duplicates
        const [summary, stockGraph] = await Promise.allSettled([
          getCachedRequest('summary', () => apiService.getDashboardSummary()),
          getCachedRequest('stockGraph', () => apiService.getStockValueGraphData(12)),
        ]);

        // Clear timeout if requests complete
        if (loadingTimeout) {
          clearTimeout(loadingTimeout);
          loadingTimeout = null;
        }

        if (!isMounted) return;

        // Handle dashboard summary
        if (summary.status === 'fulfilled' && summary.value) {
          // Normalize the data structure
          const normalizedData = normalizeDashboardData(summary.value);
          if (normalizedData && normalizedData.overview) {
            setDashboardData(normalizedData);
            setErrorMessage(null); // Clear any previous errors
          } else {
            errorDetails = 'Invalid data structure: missing overview';
            if (import.meta.env.DEV) {
              console.error('Dashboard data missing overview:', summary.value);
            }
            setDashboardData(null);
            setErrorMessage(errorDetails);
          }
        } else {
          const reason = summary.reason || summary.status;
          const errorMsg = reason?.message || reason?.toString() || 'Unknown error';
          errorDetails = `Failed to load dashboard summary: ${errorMsg}`;
          if (import.meta.env.DEV) {
            console.error('Failed to load dashboard summary:', summary.reason);
          }
          setDashboardData(null);
          setErrorMessage(errorDetails);
        }

        // Handle stock graph
        if (stockGraph.status === 'fulfilled' && stockGraph.value) {
          setStockGraphData(stockGraph.value);
        } else {
          if (import.meta.env.DEV) {
            console.error('Failed to load stock graph:', stockGraph.reason);
          }
          setStockGraphData(null);
        }
      } catch (err) {
        errorDetails = `Error loading dashboard data: ${err?.message || 'Unknown error'}`;
        if (import.meta.env.DEV) {
          console.error('Error loading dashboard data:', err);
        }
        if (isMounted) {
          setDashboardData(null);
          setErrorMessage(errorDetails);
        }
      } finally {
        // Always clear timeout and loading state
        if (loadingTimeout) {
          clearTimeout(loadingTimeout);
        }
        if (isMounted) {
          setIsLoading(false);
        }
        dashboardLoadingRef.current = false;
        // Reset hasLoadedRef on error to allow retry
        if (errorDetails && isMounted) {
          // Allow retry after a delay
          setTimeout(() => {
            hasLoadedRef.current = false;
          }, 2000);
        }
      }
    };

    const loadActivitiesSafely = async () => {
      try {
        // Add small delay to avoid simultaneous calls with DashboardLayout's activity loading
        // This prevents rate limiting from multiple activity API calls
        await new Promise(resolve => setTimeout(resolve, 500));
        await loadActivities();
      } catch (err) {
        // loadActivities already has error handling, but catch any unexpected errors
        if (import.meta.env.DEV) {
          console.error('Unexpected error in loadActivities:', err);
        }
      }
    };

    loadDashboardData();
    // Delay activity loading slightly to avoid simultaneous calls with DashboardLayout
    loadActivitiesSafely();

    return () => {
      isMounted = false;
      // Clear any pending timeouts
      if (loadingTimeout) {
        clearTimeout(loadingTimeout);
      }
      // Reset ref on unmount to allow remounting if needed
      hasLoadedRef.current = false;
      // Reset loading refs
      dashboardLoadingRef.current = false;
    };
  }, [normalizeDashboardData, loadActivities]); // Include dependencies

  // Reload sales graph when period changes
  useEffect(() => {
    loadSalesGraph();
  }, [graphPeriod, loadSalesGraph]);

  // Get activity icon based on type
  const getActivityIcon = (activity) => {
    const action = (activity.action || activity.type || '').toUpperCase();
    const tableName = (activity.table_name || activity.entity_type || '').toLowerCase();

    // Check custom stock actions first
    if (action === 'STOCK_ADD') return <Warehouse color="success" />;
    if (action === 'STOCK_REDUCE') return <Warehouse color="error" />;

    // Check standard actions
    if (action === 'CREATE' || action === 'INSERT') return <Inventory2 color="success" />;
    if (action === 'UPDATE' || action === 'EDIT') return <Analytics color="warning" />;
    if (action === 'DELETE' || action === 'REMOVE') return <Warning color="error" />;

    // Check table name for fallback icons
    if (tableName.includes('sale') || tableName.includes('transaction')) return <ShoppingCart color="success" />;
    if (tableName.includes('product')) return <Inventory2 color="primary" />;
    if (tableName.includes('stock')) return <Warehouse color="info" />;
    if (tableName.includes('category')) return <Category color="secondary" />;
    if (tableName.includes('expense')) return <AttachMoney color="error" />;
    if (tableName.includes('brand')) return <Label color="secondary" />;
    if (tableName.includes('user')) return <Analytics color="primary" />;

    return <Analytics color="action" />;
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Unknown time';

    // Try to parse the date
    const date = new Date(dateString);

    // Check if date is valid
    if (isNaN(date.getTime())) {
      if (import.meta.env.DEV) {
        console.warn('Invalid date string:', dateString);
      }
      return 'Unknown time';
    }

    const now = new Date();
    const diffMs = now - date;

    // Check if date is in the future (shouldn't happen, but handle it)
    if (diffMs < 0) {
      return 'Just now';
    }

    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  // Get activity description
  const getActivityDescription = (activity) => {
    const action = (activity.action || activity.type || '').toUpperCase();
    const tableName = (activity.table_name || activity.entity_type || activity.entityType || '').toLowerCase();

    // Map actions to user-friendly text
    const actionMap = {
      'CREATE': 'Created',
      'UPDATE': 'Updated',
      'DELETE': 'Deleted',
      'STOCK_ADD': 'Added stock to',
      'STOCK_REDUCE': 'Reduced stock from',
      'INSERT': 'Created',
      'EDIT': 'Updated',
      'REMOVE': 'Deleted',
    };

    // Map table names to user-friendly text
    const tableNameMap = {
      'products': 'product',
      'categories': 'category',
      'brands': 'brand',
      'sales': 'sale',
      'stock': 'stock',
      'suppliers': 'supplier',
      'users': 'user',
      'expenses': 'expense',
    };

    // Get user-friendly action text
    const actionText = actionMap[action] || action.charAt(0) + action.slice(1).toLowerCase();

    // Get user-friendly table name
    const friendlyTableName = tableNameMap[tableName] || tableName;

    // Build description
    if (action && tableName) {
      return `${actionText} ${friendlyTableName}`;
    }

    if (action) {
      return actionText;
    }

    if (tableName) {
      return `Activity on ${friendlyTableName}`;
    }

    return 'Activity';
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Format number with commas
  const formatNumber = (num) => {
    if (num === null || num === undefined) return '0';
    return Number(num).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  };

  // Format currency with commas
  const formatCurrency = (num) => {
    if (num === null || num === undefined) return '0.00';
    return Number(num).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Retry function that doesn't require full page reload
  const handleRetry = useCallback(async () => {
    setRetryCount(prev => prev + 1);
    setErrorMessage(null);
    setIsLoading(true);
    setDashboardData(null);

    // Prevent concurrent retry requests
    if (dashboardLoadingRef.current) {
      return;
    }

    try {
      dashboardLoadingRef.current = true;
      // Reload dashboard data (clear cache first to force fresh data)
      dashboardRequestCache.summary.promise = null;
      dashboardRequestCache.stockGraph.promise = null;

      const [summary, stockGraph] = await Promise.allSettled([
        getCachedRequest('summary', () => apiService.getDashboardSummary()),
        getCachedRequest('stockGraph', () => apiService.getStockValueGraphData(12)),
      ]);

      // Handle dashboard summary
      if (summary.status === 'fulfilled' && summary.value) {
        const normalizedData = normalizeDashboardData(summary.value);
        if (normalizedData && normalizedData.overview) {
          setDashboardData(normalizedData);
          setErrorMessage(null);
        } else {
          setErrorMessage('Invalid data structure: missing overview');
          setDashboardData(null);
        }
      } else {
        const reason = summary.reason || summary.status;
        setErrorMessage(`Failed to load dashboard summary: ${reason?.message || reason || 'Unknown error'}`);
        setDashboardData(null);
      }

      // Handle stock graph
      if (stockGraph.status === 'fulfilled' && stockGraph.value) {
        setStockGraphData(stockGraph.value);
      }

      // Reload activities
      await loadActivities();
    } catch (err) {
      setErrorMessage(`Error loading dashboard data: ${err?.message || 'Unknown error'}`);
      setDashboardData(null);
    } finally {
      setIsLoading(false);
      dashboardLoadingRef.current = false;
    }
  }, [normalizeDashboardData, loadActivities]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  // Validate dashboard data before rendering
  const isValidDashboardData = dashboardData &&
    dashboardData.overview &&
    typeof dashboardData.overview === 'object' &&
    !dashboardData._error;

  if (!isValidDashboardData) {
    return (
      <DashboardLayout>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Dashboard
        </Typography>
        <Card sx={{ p: 4, textAlign: 'center', mt: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Unable to load dashboard data
          </Typography>
          {errorMessage && (
            <Typography variant="body2" color="error" sx={{ mb: 2, mt: 1 }}>
              {errorMessage}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {errorMessage
              ? 'Please check your connection and try again.'
              : 'Please check your connection and try again.'}
          </Typography>
          {import.meta.env.DEV && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Check browser console for error details
            </Typography>
          )}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
            <Button
              variant="contained"
              onClick={handleRetry}
              disabled={isLoading}
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
            {retryCount > 0 && (
              <Button
                variant="outlined"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </Button>
            )}
          </Box>
        </Card>
      </DashboardLayout>
    );
  }

  // Additional validation - ensure overview has required structure
  if (dashboardData && dashboardData.overview && typeof dashboardData.overview !== 'object') {
    return (
      <DashboardLayout>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Dashboard
        </Typography>
        <Card sx={{ p: 4, textAlign: 'center', mt: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Invalid dashboard data format
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            The server returned data in an unexpected format. Expected 'overview' to be an object.
          </Typography>
          {errorMessage && (
            <Typography variant="body2" color="error" sx={{ mb: 2 }}>
              {errorMessage}
            </Typography>
          )}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
            <Button variant="contained" onClick={handleRetry} disabled={isLoading}>
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
            <Button variant="outlined" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </Box>
        </Card>
      </DashboardLayout>
    );
  }

  // Safely extract data with validation
  const overview = dashboardData?.overview || {};
  const recent_sales = Array.isArray(dashboardData?.recent_sales)
    ? dashboardData.recent_sales
    : Array.isArray(dashboardData?.recentSales)
      ? dashboardData.recentSales
      : [];
  const top_products = Array.isArray(dashboardData?.top_products)
    ? dashboardData.top_products
    : Array.isArray(dashboardData?.topProducts)
      ? dashboardData.topProducts
      : [];

  // Use new explicit fields with backward compatibility fallback
  const thisMonth = overview?.this_month || {};
  const cost = thisMonth.cost_fifo || thisMonth.cost || 0;
  const grossProfit = thisMonth.gross_profit || thisMonth.profit || 0;
  const expenses = thisMonth.expenses || 0;
  // Calculate net_profit if not provided by backend (fallback calculation)
  const netProfit = thisMonth.net_profit ?? (grossProfit - expenses);

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Dashboard
      </Typography>

      {/* Overview Cards */}
      <Grid container spacing={3} sx={{ mt: 2, mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Total Products"
            value={formatNumber(overview?.total_products || 0)}
            icon={Inventory2}
            color="#0CC7E8"
          />
        </Grid>
        {isOwnerOrAdmin && (
          <Grid item xs={12} sm={6} md={3}>
            <DashboardCard
              title="Total Stock Value"
              value={`Br ${formatCurrency(overview?.total_stock_value || 0)}`}
              icon={AttachMoney}
              color="#4caf50"
            />
          </Grid>
        )}
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Low Stock Items"
            value={formatNumber(overview?.low_stock_count || 0)}
            icon={Warning}
            color={(overview?.low_stock_count || 0) > 0 ? "#f44336" : "#4caf50"}
          />
        </Grid>
        {isOwnerOrAdmin && (
          <Grid item xs={12} sm={6} md={3}>
            <DashboardCard
              title="Today's Revenue"
              value={`Br ${formatCurrency(overview?.today_sales?.revenue || 0)}`}
              icon={ShoppingCart}
              color="#2196f3"
            />
          </Grid>
        )}
      </Grid>

      {/* Goods customers still have to pay for */}
      {isOwnerOrAdmin && overview?.outstanding_credit?.open_count > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
            <MenuBook sx={{ color: 'warning.main', fontSize: 32 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h6" fontWeight="bold">
                Credit not paid yet: Br {formatCurrency(overview.outstanding_credit.balance)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {overview.outstanding_credit.customer_count} customer(s). Not part of sales or profit until fully paid.
              </Typography>
            </Box>
            <Button onClick={() => navigate('/credits')}>Open</Button>
          </CardContent>
        </Card>
      )}

      {/* This Month Summary - Owner/Admin only */}
      {isOwnerOrAdmin && overview?.this_month && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  This Month Summary
                </Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Revenue
                    </Typography>
                    <Typography variant="h6" fontWeight="bold" color="success.main">
                      Br {formatCurrency(thisMonth.revenue || 0)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Cost (FIFO)
                    </Typography>
                    <Typography variant="h6" fontWeight="bold" color="error.main">
                      Br {formatCurrency(cost)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Based on actual purchase prices
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Gross Profit
                    </Typography>
                    <Typography
                      variant="h6"
                      fontWeight="bold"
                      color={grossProfit >= 0 ? 'success.main' : 'error.main'}
                    >
                      Br {formatCurrency(grossProfit)}
                    </Typography>
                    {thisMonth.revenue > 0 && (
                      <Typography variant="caption" color="text.secondary">
                        Margin: {((grossProfit / thisMonth.revenue) * 100).toFixed(2)}%
                      </Typography>
                    )}
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Expenses
                    </Typography>
                    <Typography variant="h6" fontWeight="bold" color="warning.main">
                      Br {formatCurrency(expenses)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Net Profit
                    </Typography>
                    <Typography
                      variant="h6"
                      fontWeight="bold"
                      color={netProfit >= 0 ? 'success.main' : 'error.main'}
                    >
                      Br {formatCurrency(netProfit)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">
                      Transactions
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {formatNumber(thisMonth.transactions || 0)}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  Growth Metrics
                </Typography>
                {overview?.growth && (
                  <Box sx={{ mt: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        Revenue Growth
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {overview.growth.revenue_growth >= 0 ? (
                          <TrendingUp color="success" />
                        ) : (
                          <TrendingDown color="error" />
                        )}
                        <Typography
                          variant="h6"
                          fontWeight="bold"
                          color={overview.growth.revenue_growth >= 0 ? 'success.main' : 'error.main'}
                        >
                          {Math.abs(overview.growth.revenue_growth || 0).toFixed(2)}%
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Profit Growth
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {overview.growth.profit_growth >= 0 ? (
                          <TrendingUp color="success" />
                        ) : (
                          <TrendingDown color="error" />
                        )}
                        <Typography
                          variant="h6"
                          fontWeight="bold"
                          color={overview.growth.profit_growth >= 0 ? 'success.main' : 'error.main'}
                        >
                          {Math.abs(overview.growth.profit_growth || 0).toFixed(2)}%
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}
                {overview?.today_sales && (
                  <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Today's Sales
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {formatNumber(overview.today_sales.transactions || 0)} transactions
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatNumber(overview.today_sales.quantity_sold || 0)} units sold
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Sales Graph - Owner/Admin only */}
      {isOwnerOrAdmin && salesGraphData && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight="bold">
                Sales Trend
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Chip
                  label="Daily"
                  onClick={() => setGraphPeriod('daily')}
                  color={graphPeriod === 'daily' ? 'primary' : 'default'}
                  sx={{ cursor: 'pointer' }}
                />
                <Chip
                  label="Monthly"
                  onClick={() => setGraphPeriod('monthly')}
                  color={graphPeriod === 'monthly' ? 'primary' : 'default'}
                  sx={{ cursor: 'pointer' }}
                />
              </Box>
            </Box>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesGraphData.data || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date_ethiopian_formatted"
                  tickFormatter={(value) => {
                    // If Ethiopian formatted date is available, use it
                    if (value) {
                      return value.includes('EC') ? value : `${value} EC`;
                    }
                    return value || '';
                  }}
                />
                <YAxis />
                <Tooltip
                  formatter={(value, name) => [value, name]}
                  labelFormatter={(label, payload) => {
                    if (!payload || !payload[0]) return label;
                    const data = payload[0].payload;
                    // Show Ethiopian date only
                    if (data.date_ethiopian_formatted) {
                      return data.date_ethiopian_formatted.includes('EC')
                        ? data.date_ethiopian_formatted
                        : `${data.date_ethiopian_formatted} EC`;
                    }
                    if (data.date_ethiopian) {
                      return `${data.date_ethiopian} EC`;
                    }
                    // Fallback to Gregorian if Ethiopian not available
                    return label;
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="total_sales" stroke="#0CC7E8" strokeWidth={2} name="Total Sales (Br)" />
                <Line type="monotone" dataKey="total_quantity" stroke="#4caf50" strokeWidth={2} name="Quantity Sold" />
              </LineChart>
            </ResponsiveContainer>
            {salesGraphData.summary && (
              <Box sx={{ mt: 2, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Typography variant="body2">
                  <strong>Total Sales:</strong> Br {formatCurrency(salesGraphData.summary.total_sales || 0)}
                </Typography>
                <Typography variant="body2">
                  <strong>Total Quantity:</strong> {formatNumber(salesGraphData.summary.total_quantity || 0)}
                </Typography>
                <Typography variant="body2">
                  <strong>Transactions:</strong> {formatNumber(salesGraphData.summary.total_transactions || 0)}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stock Value Graph - Owner/Admin only */}
      {isOwnerOrAdmin && stockGraphData && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Stock Value Trend
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockGraphData.data || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date_ethiopian_formatted"
                  tickFormatter={(value) => {
                    // If Ethiopian formatted date is available, use it
                    if (value) {
                      return value.includes('EC') ? value : `${value} EC`;
                    }
                    return value || '';
                  }}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={(label, payload) => {
                    if (!payload || !payload[0]) return label;
                    const data = payload[0].payload;
                    // Show Ethiopian date only
                    if (data.date_ethiopian_formatted) {
                      return data.date_ethiopian_formatted.includes('EC')
                        ? data.date_ethiopian_formatted
                        : `${data.date_ethiopian_formatted} EC`;
                    }
                    if (data.date_ethiopian) {
                      return `${data.date_ethiopian} EC`;
                    }
                    return label;
                  }}
                />
                <Legend />
                <Bar dataKey="total_value" fill="#4caf50" name="Stock Value (Br)" />
                <Bar dataKey="value_sold" fill="#ff9800" name="Value Sold (Br)" />
              </BarChart>
            </ResponsiveContainer>
            {stockGraphData.current && (
              <Box sx={{ mt: 2, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Typography variant="body2">
                  <strong>Current Stock Value:</strong> Br {formatCurrency(stockGraphData.current.total_value || 0)}
                </Typography>
                <Typography variant="body2">
                  <strong>Current Quantity:</strong> {formatNumber(stockGraphData.current.total_quantity || 0)}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent Sales and Top Products */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Recent Sales
              </Typography>
              {recent_sales.length === 0 ? (
                <Box sx={{ textAlign: 'center', p: 3 }}>
                  <Typography variant="body2" color="text.secondary">
                    No recent sales
                  </Typography>
                </Box>
              ) : (
                <List>
                  {recent_sales.map((sale, index) => (
                    <React.Fragment key={sale.id || index}>
                      <ListItem>
                        <ListItemIcon>
                          <ShoppingCart color="success" />
                        </ListItemIcon>
                        <ListItemText
                          primary={sale.product_name || 'Unknown Product'}
                          secondary={
                            <>
                              <Typography variant="body2" component="span">
                                Qty: {sale.quantity} •{' '}
                                <DateDisplay
                                  gregorianDate={sale.date}
                                  ethiopianDate={sale.date_ethiopian}
                                  ethiopianFormatted={sale.date_ethiopian_formatted}
                                  format="ethiopian-only"
                                  variant="body2"
                                  component="span"
                                />
                              </Typography>
                              <br />
                              <Typography variant="caption" color="text.secondary">
                                Sold by: {sale.employee_name || 'N/A'}
                              </Typography>
                            </>
                          }
                        />
                        <Typography variant="h6" color="success.main" fontWeight="bold">
                          Br {formatCurrency(sale.amount || 0)}
                        </Typography>
                      </ListItem>
                      {index < recent_sales.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Top Products
              </Typography>
              {top_products.length === 0 ? (
                <Box sx={{ textAlign: 'center', p: 3 }}>
                  <Typography variant="body2" color="text.secondary">
                    No product data available
                  </Typography>
                </Box>
              ) : (
                <List>
                  {top_products.map((product, index) => (
                    <React.Fragment key={product.id || index}>
                      <ListItem>
                        <ListItemIcon>
                          <Inventory2 color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary={product.name || 'Unknown Product'}
                          secondary={`${product.quantity_sold || 0} units sold`}
                        />
                        <Typography variant="h6" color="primary" fontWeight="bold">
                          Br {formatCurrency(product.revenue || 0)}
                        </Typography>
                      </ListItem>
                      {index < top_products.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Activity */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">
              Recent Activity
            </Typography>
            {loadingActivities && <CircularProgress size={20} />}
          </Box>
          {loadingActivities ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : activities.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No recent activity
              </Typography>
            </Box>
          ) : (
            <List>
              {activities.map((activity, index) => {
                const action = (activity.action || '').toUpperCase();
                const getActionColor = (action) => {
                  if (action === 'CREATE' || action === 'STOCK_ADD') return 'success';
                  if (action === 'STOCK_REDUCE') return 'error';
                  if (action === 'UPDATE') return 'warning';
                  if (action === 'DELETE') return 'error';
                  return 'default';
                };

                return (
                  <ListItem key={activity.id || index} sx={{ px: 0 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {getActivityIcon(activity)}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="body1" fontWeight="medium">
                            {getActivityDescription(activity)}
                          </Typography>
                          {activity.table_name && (
                            <Chip
                              label={activity.table_name}
                              size="small"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.7rem' }}
                            />
                          )}
                          {action && (
                            <Chip
                              label={action}
                              size="small"
                              color={getActionColor(action)}
                              sx={{ height: 20, fontSize: '0.7rem', ml: 0.5 }}
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            {formatTimeAgo(activity.timestamp || activity.created_at || activity.createdAt || activity.date)}
                          </Typography>
                          {activity.user_name && (
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                              • by {activity.user_name}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  </ListItem>
                );
              })}
            </List>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default Dashboard;

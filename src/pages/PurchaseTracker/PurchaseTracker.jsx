import {
  Add,
  Delete,
  Edit,
  ErrorOutline,
  History,
  Inventory2,
  Remove,
  Search,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import purchaseTrackerApi from '../../services/purchaseTrackerApi';
import logger from '../../utils/logger';
import { sortByLabel } from '../../utils/sorting';
import { splitTrackerItems } from '../../utils/trackerItems';
import './PurchaseTracker.css';

const emptyForm = { name: '', quantity: '', purchasePrice: '' };
let debugActionSequence = 0;
const createDebugActionId = () => `purchase-action-${Date.now()}-${++debugActionSequence}`;
const debugTimestamp = () => new Date().toISOString();
const logDebug = (...args) => logger.debug('[PURCHASE-DEBUG]', ...args);
const logDebugError = (...args) => logger.error('[PURCHASE-DEBUG]', ...args);
const formatNumber = (value) => Number(value || 0).toLocaleString();
const formatDate = (value) => value ? new Date(value).toLocaleString() : 'Unknown date';
const getLatestPurchasePrice = (item) => item.latestPurchasePrice ?? item.purchasePrice ?? item.purchase_price ?? item.unitPrice ?? item.latest_purchase_price ?? item.unit_price;

const stockStatus = (quantity) => {
  if (Number(quantity) === 0) return { label: 'Out of stock', color: 'error' };
  if (Number(quantity) <= 10) return { label: 'Low stock', color: 'warning' };
  return { label: 'Healthy', color: 'success' };
};

const errorText = (error) => {
  if (error?.status === 401) return 'Authentication required. Please log in again.';
  return error?.message || 'Something went wrong. Please try again.';
};

function SummaryCard({ label, value, accent }) {
  return (
    <Card className="tracker-summary-card" sx={{ '--tracker-accent': accent }}>
      <CardContent>
        <Typography color="text.secondary" variant="body2">{label}</Typography>
        <Typography variant="h4" sx={{ mt: 1, fontWeight: 700 }}>{value}</Typography>
      </CardContent>
    </Card>
  );
}

function ItemDialog({ open, mode, item, busy, onClose, onSubmit }) {
  const isCreate = mode === 'create';
  const isRename = mode === 'rename';
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setForm(isRename ? { ...emptyForm, name: item?.name || '' } : emptyForm);
  }, [isRename, item, open]);

  const setField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    logDebug('FORM SUBMIT', { mode, itemId: item?.id, timestamp: debugTimestamp(), callPath: 'ItemDialog.submit' });
    onSubmit(form);
    logDebug('FORM SUBMIT END', { mode, itemId: item?.id, timestamp: debugTimestamp(), callPath: 'ItemDialog.submit' });
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={submit}>
        <DialogTitle>{isCreate ? 'Add tracker item' : isRename ? 'Rename item' : `${mode === 'add' ? 'Add quantity' : 'Remove quantity'}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {!isRename && !isCreate && (
              <Alert severity="info">{item?.name} currently has {formatNumber(item?.currentQuantity)} units.</Alert>
            )}
            {(isCreate || isRename) && <TextField label="Item name" value={form.name} onChange={setField('name')} required autoFocus fullWidth />}
            {!isRename && <TextField label={mode === 'add' ? 'Quantity to add' : isCreate ? 'Initial quantity' : 'Quantity to remove'} type="number" value={form.quantity} onChange={setField('quantity')} required fullWidth inputProps={{ min: isCreate ? 0 : 1, step: 1 }} />}
            {(isCreate || mode === 'add') && <TextField label="Purchase price" type="number" value={form.purchasePrice} onChange={setField('purchasePrice')} required={mode === 'add' || form.quantity !== '0'} fullWidth inputProps={{ min: 0, step: '0.01' }} InputProps={{ endAdornment: <InputAdornment position="end">ETB</InputAdornment> }} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={18} /> : null}>
            {busy ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function DetailsDialog({ open, item, history, loading, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{item?.name || 'Item details'}</DialogTitle>
      <DialogContent>
        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box> : item && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Stack direction="row" spacing={3} flexWrap="wrap">
              <Box><Typography variant="caption" color="text.secondary">Current quantity</Typography><Typography variant="h5">{formatNumber(item.currentQuantity)}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Current value</Typography><Typography variant="h5">{formatNumber(item.currentValue)} ETB</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Created</Typography><Typography>{formatDate(item.createdAt)}</Typography></Box>
            </Stack>
            <Divider />
            <Typography variant="h6">Recent activity</Typography>
            {history.length === 0 ? <Typography color="text.secondary">No activity recorded.</Typography> : history.map((entry) => (
              <Box key={entry.id} className="tracker-history-row">
                <Chip size="small" label={entry.action} color={entry.action === 'REMOVED' ? 'warning' : entry.action === 'EDITED' ? 'info' : 'success'} />
                <Box><Typography variant="body2">{entry.detail || `${entry.action.toLowerCase()} ${formatNumber(entry.quantity)} units`}</Typography><Typography variant="caption" color="text.secondary">{entry.purchasePrice != null ? `${formatNumber(entry.purchasePrice)} ETB purchase price · ` : ''}{formatDate(entry.createdAt)}</Typography></Box>
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

function PurchaseTracker() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ totalItems: 0, totalUnits: 0, totalValue: 0 });
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showHidden, setShowHidden] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [operation, setOperation] = useState('');
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState('');
  const [dialog, setDialog] = useState({ type: '', item: null });
  const [details, setDetails] = useState({ open: false, item: null, history: [], loading: false });
  const [view, setView] = useState('items');
  const operationRef = useRef(false);
  const initialLoadRef = useRef(false);
  const emptyItemsRef = useRef(null);

  const loadData = async (trigger = 'initial-load', actionId = createDebugActionId()) => {
    logDebug('LOAD START', { actionId, trigger, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.loadData' });
    setLoading(true);
    setPageError('');
    try {
      const [loadedItems, loadedSummary, loadedHistory] = await Promise.all([
        purchaseTrackerApi.getItems({ action: 'load-data', actionId, callPath: `PurchaseTracker.loadData(${trigger}).getItems` }),
        purchaseTrackerApi.getSummary({ action: 'load-data', actionId, callPath: `PurchaseTracker.loadData(${trigger}).getSummary` }),
        purchaseTrackerApi.getHistory(undefined, { action: 'load-data', actionId, callPath: `PurchaseTracker.loadData(${trigger}).getHistory` }),
      ]);
      setItems(Array.isArray(loadedItems) ? loadedItems : []);
      setSummary(loadedSummary || { totalItems: 0, totalUnits: 0, totalValue: 0 });
      setHistory(Array.isArray(loadedHistory) ? loadedHistory : []);
    } catch (error) {
      logDebugError('LOAD ERROR', { actionId, trigger, error: { name: error.name, message: error.message, status: error.status }, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.loadData' });
      setPageError(errorText(error));
    } finally {
      setLoading(false);
      logDebug('LOAD END', { actionId, trigger, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.loadData' });
    }
  };

  useEffect(() => {
    logDebug('EFFECT RUN', { initialLoadAlreadyStarted: initialLoadRef.current, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.initialLoadEffect' });
    if (initialLoadRef.current) {
      logDebug('EFFECT SKIPPED', { reason: 'initial load already started', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.initialLoadEffect' });
      return;
    }
    initialLoadRef.current = true;
    loadData('initial-load');
    return () => logDebug('COMPONENT UNMOUNT', { timestamp: debugTimestamp(), callPath: 'PurchaseTracker' });
  }, []);

  const shownItems = useMemo(() => {
    const result = splitTrackerItems(items, { search, filter, showHidden });
    return { ...result, inStock: sortByLabel(result.inStock), empty: sortByLabel(result.empty) };
  }, [items, search, filter, showHidden]);
  const nothingShown = shownItems.inStock.length === 0 && shownItems.empty.length === 0;

  // The empty items come after the others, so go to them when they are opened
  useEffect(() => {
    if (showHidden) emptyItemsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [showHidden]);

  // Say where an item went when it leaves the list
  const hiddenNote = (leftQuantity) => leftQuantity === 0 && !showHidden && !search.trim()
    ? ' It has quantity 0, so it is now under "Show hidden items".' : '';

  const historyActions = useMemo(() => sortByLabel(Array.from(new Set(history.map((entry) => entry.action).filter(Boolean)))), [history]);
  const visibleHistory = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    return history.filter((entry) => {
      const searchableText = [entry.itemName, entry.action, entry.detail].filter(Boolean).join(' ').toLowerCase();
      const matchesSearch = !query || searchableText.includes(query);
      const matchesAction = historyFilter === 'all' || entry.action === historyFilter;
      return matchesSearch && matchesAction;
    });
  }, [history, historySearch, historyFilter]);

  const closeDialog = () => {
    logDebug('DIALOG CLOSE', { operation, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.closeDialog' });
    if (!operation) setDialog({ type: '', item: null });
  };
  const mutate = async (action, message, debugDetails) => {
    const { actionId, actionName, itemId, quantity } = debugDetails;
    logDebug('ACTION START', { actionId, action: actionName, itemId, quantity, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate' });
    if (operationRef.current) {
      logDebug('ACTION SKIPPED', { actionId, action: actionName, reason: 'operation already in progress', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate' });
      return;
    }
    operationRef.current = true;
    setOperation(actionName);
    try {
      logDebug('MUTATION INVOKE', { actionId, action: actionName, itemId, quantity, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate -> purchaseTrackerApi' });
      await action();
      await loadData('mutation-success', actionId);
      setDialog({ type: '', item: null });
      setToast(message);
      logDebug('ACTION SUCCESS', { actionId, action: actionName, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate' });
    } catch (error) {
      logDebugError('ACTION ERROR', { actionId, action: actionName, itemId, quantity, error: { name: error.name, message: error.message, status: error.status }, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate' });
      if (error.status === 404) {
        await loadData('mutation-404-recovery', actionId);
      }
      setPageError(errorText(error));
    } finally {
      setOperation('');
      operationRef.current = false;
      logDebug('ACTION END', { actionId, action: actionName, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.mutate' });
    }
  };

  const submitItem = (form) => {
    const type = dialog.type;
    const actionId = createDebugActionId();
    const actionName = type === 'create' ? 'create-item' : type === 'rename' ? 'rename-item' : type === 'add' ? 'add-quantity' : 'remove-quantity';
    const quantity = Number(form.quantity);
    const purchasePrice = Number(form.purchasePrice);
    const itemId = dialog.item?.id;
    logDebug('HANDLER START', { actionId, action: actionName, itemId, quantity, timestamp: debugTimestamp(), callPath: 'ItemDialog.submit -> PurchaseTracker.submitItem' });
    if ((type === 'create' || type === 'rename') && !form.name.trim()) {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'validation-failure', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return setPageError('Item name is required.');
    }
    if (type !== 'rename' && (!Number.isInteger(quantity) || quantity < (type === 'create' ? 0 : 1))) {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'validation-failure', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return setPageError(type === 'create' ? 'Initial quantity must be a whole number of zero or more.' : 'Quantity must be a positive whole number.');
    }
    if ((type === 'create' && quantity > 0 || type === 'add') && (!Number.isFinite(purchasePrice) || purchasePrice < 0)) {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'validation-failure', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return setPageError('Purchase price is required.');
    }
    if (type === 'create') {
      const data = { name: form.name.trim(), quantity };
      if (quantity > 0) data.purchasePrice = purchasePrice;
      logDebug('HANDLER END', { actionId, action: actionName, result: 'mutation-started', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return mutate(() => purchaseTrackerApi.createItem(data, { action: actionName, actionId, callPath: 'PurchaseTracker.submitItem -> createItem' }), `Tracker item created.${hiddenNote(quantity)}`, { actionId, actionName, itemId, quantity });
    }
    if (type === 'rename') {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'mutation-started', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return mutate(() => purchaseTrackerApi.renameItem(dialog.item.id, { name: form.name.trim() }, { action: actionName, actionId, callPath: 'PurchaseTracker.submitItem -> renameItem' }), 'Item renamed.', { actionId, actionName, itemId, quantity });
    }
    if (type === 'add') {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'mutation-started', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return mutate(() => purchaseTrackerApi.addQuantity(dialog.item.id, { quantity, purchasePrice }, { action: actionName, actionId, callPath: 'PurchaseTracker.submitItem -> addQuantity' }), 'Quantity added.', { actionId, actionName, itemId, quantity });
    }
    if (quantity > Number(dialog.item.currentQuantity)) {
      logDebug('HANDLER END', { actionId, action: actionName, result: 'validation-failure', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
      return setPageError('Cannot remove more than the available quantity.');
    }
    logDebug('HANDLER END', { actionId, action: actionName, result: 'mutation-started', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.submitItem' });
    return mutate(() => purchaseTrackerApi.removeQuantity(dialog.item.id, { quantity }, { action: actionName, actionId, callPath: 'PurchaseTracker.submitItem -> removeQuantity' }), `Quantity removed.${hiddenNote(Number(dialog.item.currentQuantity) - quantity)}`, { actionId, actionName, itemId, quantity });
  };

  const openDetails = async (item) => {
    const actionId = createDebugActionId();
    logDebug('HANDLER START', { actionId, action: 'view-details', itemId: item.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDetails' });
    setDetails({ open: true, item, history: [], loading: true });
    try {
      const [loadedItem, loadedHistory] = await Promise.all([
        purchaseTrackerApi.getItem(item.id, { action: 'view-details', actionId, callPath: 'PurchaseTracker.openDetails -> getItem' }),
        purchaseTrackerApi.getHistory(item.id, { action: 'view-details', actionId, callPath: 'PurchaseTracker.openDetails -> getHistory' }),
      ]);
      setDetails({ open: true, item: loadedItem, history: Array.isArray(loadedHistory) ? loadedHistory : [], loading: false });
      logDebug('HANDLER END', { actionId, action: 'view-details', itemId: item.id, result: 'success', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDetails' });
    } catch (error) {
      logDebugError('HANDLER ERROR', { actionId, action: 'view-details', itemId: item.id, error: { name: error.name, message: error.message, status: error.status }, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDetails' });
      setDetails({ open: true, item, history: [], loading: false });
      setPageError(errorText(error));
      logDebug('HANDLER END', { actionId, action: 'view-details', itemId: item.id, result: 'failure', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDetails' });
    }
  };

  const deleteItem = async (item) => {
    const actionId = createDebugActionId();
    logDebug('HANDLER START', { actionId, action: 'delete-item', itemId: item.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
    const confirmed = window.confirm('Are you sure you want to delete this tracker item? Its tracker history will also be deleted.');
    logDebug('DELETE CONFIRMATION', { actionId, itemId: item.id, confirmed, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
    if (!confirmed) {
      logDebug('HANDLER END', { actionId, action: 'delete-item', result: 'cancelled', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
      return;
    }
    if (operationRef.current) {
      logDebug('HANDLER END', { actionId, action: 'delete-item', result: 'skipped-operation-in-progress', timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
      return;
    }
    operationRef.current = true;
    setOperation(`delete-${item.id}`);
    try {
      logDebug('MUTATION INVOKE', { actionId, action: 'delete-item', itemId: item.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem -> deleteItem' });
      await purchaseTrackerApi.deleteItem(item.id, { action: 'delete-item', actionId, callPath: 'PurchaseTracker.deleteItem -> deleteItem' });
      await loadData('delete-success', actionId);
      setToast('Tracker item deleted.');
      logDebug('HANDLER SUCCESS', { actionId, action: 'delete-item', itemId: item.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
    } catch (error) {
      logDebugError('HANDLER ERROR', { actionId, action: 'delete-item', itemId: item.id, error: { name: error.name, message: error.message, status: error.status }, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
      setPageError(errorText(error));
    } finally {
      setOperation('');
      operationRef.current = false;
      logDebug('HANDLER END', { actionId, action: 'delete-item', itemId: item.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.deleteItem' });
    }
  };

  const openDialog = (type, item = null) => {
    const actionId = createDebugActionId();
    logDebug('CLICK', { actionId, action: type === 'create' ? 'create-item' : type === 'add' ? 'add-quantity' : type === 'remove' ? 'remove-quantity' : 'rename-item', itemId: item?.id, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDialog' });
    setDialog({ type, item });
    logDebug('CLICK END', { actionId, action: type, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.openDialog' });
  };

  const toggleView = () => {
    const nextView = view === 'items' ? 'history' : 'items';
    logDebug('CLICK', { actionId: createDebugActionId(), action: `view-${nextView}`, timestamp: debugTimestamp(), callPath: 'PurchaseTracker.toggleView' });
    setView(nextView);
  };

  const renderItem = (item) => {
    const status = stockStatus(item.currentQuantity);
    const latestPurchasePrice = getLatestPurchasePrice(item);
    return <Card className="tracker-item-card" key={item.id}><CardContent><Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}><Box sx={{ minWidth: 0 }}><Typography variant="h6" noWrap title={item.name}>{item.name}</Typography><Chip size="small" label={status.label} color={status.color} /></Box></Stack><Box className="tracker-item-metrics"><Box><Typography className="tracker-metric-value" variant="h4">{formatNumber(item.currentQuantity)}</Typography><Typography className="tracker-metric-label" variant="caption">Total quantity</Typography></Box><Box><Typography className="tracker-metric-value" variant="h6">{latestPurchasePrice != null ? `${formatNumber(latestPurchasePrice)} ETB` : 'Not available'}</Typography><Typography className="tracker-metric-label" variant="caption">Latest purchase price</Typography></Box></Box></CardContent><CardActions className="tracker-item-actions"><Tooltip title="View details"><IconButton aria-label={`View ${item.name}`} onClick={() => openDetails(item)}><Visibility /></IconButton></Tooltip><Tooltip title="Add quantity"><IconButton aria-label={`Add quantity to ${item.name}`} color="success" onClick={() => openDialog('add', item)}><Add /></IconButton></Tooltip><Tooltip title="Remove quantity"><IconButton aria-label={`Remove quantity from ${item.name}`} color="warning" onClick={() => openDialog('remove', item)}><Remove /></IconButton></Tooltip><Tooltip title="Rename"><IconButton aria-label={`Rename ${item.name}`} onClick={() => openDialog('rename', item)}><Edit /></IconButton></Tooltip><Tooltip title="Delete"><IconButton aria-label={`Delete ${item.name}`} color="error" onClick={() => deleteItem(item)} disabled={operation === `delete-${item.id}`}><Delete /></IconButton></Tooltip></CardActions></Card>;
  };

  return (
    <DashboardLayout>
      <Box className="purchase-tracker-page">
        <Box className="tracker-hero">
          <Box><Typography variant="h4" fontWeight={700}>Purchase Tracker</Typography><Typography color="text.secondary">Track independent purchase quantities and value.</Typography></Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} className="tracker-hero-actions">
            <Button variant="outlined" startIcon={<History />} onClick={toggleView}>{view === 'items' ? 'View history' : 'View items'}</Button>
            {view === 'items' && <Button variant="contained" startIcon={<Add />} onClick={() => openDialog('create')}>Add tracker item</Button>}
          </Stack>
        </Box>
        {pageError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setPageError('')} icon={<ErrorOutline />}>{pageError}</Alert>}
        <Box className="tracker-summary-grid">
          <SummaryCard label="Total items" value={formatNumber(summary.totalItems)} accent="#0CC7E8" />
          <SummaryCard label="Total units" value={formatNumber(summary.totalUnits)} accent="#10B981" />
          <SummaryCard label="Total stock value" value={`${formatNumber(summary.totalValue)} ETB`} accent="#F59E0B" />
        </Box>
        {view === 'items' && <Card className="tracker-toolbar"><CardContent><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between"><TextField value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tracker items" fullWidth InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} /><ToggleButtonGroup value={filter} exclusive onChange={(event, value) => value && setFilter(value)} size="small"><ToggleButton value="all">All</ToggleButton><ToggleButton value="attention">Needs attention</ToggleButton></ToggleButtonGroup></Stack>
          {!loading && !search.trim() && shownItems.emptyCount > 0 && (
            <Button size="small" sx={{ mt: 2 }} startIcon={showHidden ? <VisibilityOff /> : <Visibility />} onClick={() => setShowHidden((shown) => !shown)}>
              {showHidden ? 'Hide items with quantity 0' : `Show hidden items (${shownItems.hiddenCount})`}
            </Button>
          )}
        </CardContent></Card>}
        {view === 'items' && (loading ? <Box className="tracker-loading"><CircularProgress /><Typography color="text.secondary">Loading tracker items...</Typography></Box> : nothingShown ? <Card><CardContent sx={{ textAlign: 'center', py: 6 }}><Inventory2 color="disabled" sx={{ fontSize: 48 }} /><Typography variant="h6" sx={{ mt: 1 }}>{shownItems.hiddenCount ? 'Only hidden items here' : items.length ? 'No matching items' : 'No tracker items yet'}</Typography><Typography color="text.secondary">{shownItems.hiddenCount ? 'These items have quantity 0. Press "Show hidden items" to see them.' : items.length ? 'Try a different search or filter.' : 'Add your first independent purchase tracker item.'}</Typography></CardContent></Card> : <>
          {shownItems.inStock.length > 0 && <Box className="tracker-items-grid">{shownItems.inStock.map(renderItem)}</Box>}
          {shownItems.empty.length > 0 && <>
            <Stack ref={emptyItemsRef} className="tracker-empty-heading" direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
              <Typography variant="h6">Quantity 0 ({shownItems.empty.length})</Typography>
              {showHidden && !search.trim() && <Button size="small" startIcon={<VisibilityOff />} onClick={() => setShowHidden(false)}>Hide</Button>}
            </Stack>
            <Box className="tracker-items-grid">{shownItems.empty.map(renderItem)}</Box>
          </>}
        </>)}
        {view === 'history' && <>
          <Card className="tracker-toolbar"><CardContent><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search history" fullWidth InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} /><TextField select label="Action" value={historyFilter} onChange={(event) => setHistoryFilter(event.target.value)} sx={{ minWidth: { sm: 190 } }}><MenuItem value="all">All actions</MenuItem>{historyActions.map((action) => <MenuItem key={action} value={action}>{action}</MenuItem>)}</TextField></Stack></CardContent></Card>
          <Card className="tracker-history-panel"><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}><History color="primary" /><Box><Typography variant="h6">Tracker history</Typography><Typography variant="body2" color="text.secondary">A record of every quantity and price change.</Typography></Box></Stack>{visibleHistory.length === 0 ? <Typography color="text.secondary" sx={{ py: 4 }}>{history.length ? 'No history matches these filters.' : 'No tracker activity yet.'}</Typography> : visibleHistory.map((entry) => <Box className="tracker-history-row" key={entry.id}><Chip size="small" label={entry.action} color={entry.action === 'REMOVED' ? 'warning' : entry.action === 'EDITED' ? 'info' : 'success'} /><Box><Typography variant="body2" fontWeight={600}>{entry.itemName}</Typography><Typography variant="body2">{entry.detail || `${entry.action.toLowerCase()} ${formatNumber(entry.quantity)} units`}</Typography><Typography variant="caption" color="text.secondary">{entry.purchasePrice != null ? `${formatNumber(entry.purchasePrice)} ETB · ` : ''}{formatDate(entry.createdAt)}</Typography></Box></Box>)}</CardContent></Card>
        </>}
      </Box>
      <ItemDialog open={Boolean(dialog.type)} mode={dialog.type} item={dialog.item} busy={Boolean(operation)} onClose={closeDialog} onSubmit={submitItem} />
      <DetailsDialog open={details.open} item={details.item} history={details.history} loading={details.loading} onClose={() => setDetails((current) => ({ ...current, open: false }))} />
      <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast('')} message={toast} />
    </DashboardLayout>
  );
}

export default PurchaseTracker;

import apiService from './api';
import logger from '../utils/logger';

const trackerPath = '/purchase-tracker';
let debugRequestSequence = 0;

const createDebugRequestId = () => `purchase-${Date.now()}-${++debugRequestSequence}`;
const debugTimestamp = () => new Date().toISOString();
const sanitizeDebugValue = (value, key = '') => {
  if (/token|authorization|password|secret|cookie/i.test(key)) return '[REDACTED]';
  if (value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.map((entry) => sanitizeDebugValue(entry));
  if (typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([entryKey, entryValue]) => [entryKey, sanitizeDebugValue(entryValue, entryKey)]));
  return String(value);
};

const logDebug = (...args) => logger.debug('[PURCHASE-DEBUG]', ...args);
const logDebugError = (...args) => logger.error('[PURCHASE-DEBUG]', ...args);

const getErrorMessage = (error) => {
  const response = error.response;
  const data = response?.data;
  if (Array.isArray(data?.errors)) {
    return data.errors.map((entry) => entry.msg).filter(Boolean).join('. ') || 'Please check your input.';
  }
  if (data?.message) return data.message;
  if (response?.status === 500) return 'Something went wrong. Please try again.';
  if (response?.status === 403) return 'You do not have permission to perform this action.';
  if (response?.status === 404) return 'The tracker item was not found.';
  return error.message || 'Something went wrong. Please try again.';
};

const request = async (operation, metadata) => {
  const requestId = createDebugRequestId();
  const timestamp = debugTimestamp();
  const endpoint = `${apiService.baseURL}${metadata.endpoint}`;
  const requestDetails = {
    requestId,
    method: metadata.method,
    endpoint,
    itemId: metadata.itemId,
    quantity: metadata.quantity,
    operation: metadata.operation,
    action: metadata.action,
    timestamp,
    callPath: metadata.callPath,
  };
  logDebug('API REQUEST START', requestDetails);
  try {
    const response = await operation();
    logDebug('API REQUEST END', {
      ...requestDetails,
      status: response.status,
      response: sanitizeDebugValue(response.data),
      success: true,
      timestamp: debugTimestamp(),
    });
    return response.data;
  } catch (error) {
    logDebugError('API REQUEST END', {
      ...requestDetails,
      status: error.response?.status,
      response: sanitizeDebugValue(error.response?.data),
      success: false,
      error: {
        name: error.name,
        message: error.message,
        code: error.code,
        status: error.response?.status,
      },
      timestamp: debugTimestamp(),
    });
    const normalizedError = new Error(getErrorMessage(error));
    normalizedError.status = error.response?.status;
    normalizedError.response = error.response;
    throw normalizedError;
  }
};

const purchaseTrackerApi = {
  getItems: (metadata = {}) => request(() => apiService.axios.get(`${trackerPath}/items`), { method: 'GET', endpoint: `${trackerPath}/items`, ...metadata }),
  createItem: (data, metadata = {}) => request(() => apiService.axios.post(`${trackerPath}/items`, data), { method: 'POST', endpoint: `${trackerPath}/items`, ...metadata, operation: 'create-item' }),
  getItem: (id, metadata = {}) => request(() => apiService.axios.get(`${trackerPath}/items/${id}`), { method: 'GET', endpoint: `${trackerPath}/items/${id}`, ...metadata, itemId: id, operation: 'get-item' }),
  renameItem: (id, data, metadata = {}) => request(() => apiService.axios.put(`${trackerPath}/items/${id}`, data), { method: 'PUT', endpoint: `${trackerPath}/items/${id}`, ...metadata, itemId: id, operation: 'rename-item' }),
  deleteItem: (id, metadata = {}) => request(() => apiService.axios.delete(`${trackerPath}/items/${id}`), { method: 'DELETE', endpoint: `${trackerPath}/items/${id}`, ...metadata, itemId: id, operation: 'delete-item' }),
  addQuantity: (id, data, metadata = {}) => request(() => apiService.axios.post(`${trackerPath}/items/${id}/add`, data), { method: 'POST', endpoint: `${trackerPath}/items/${id}/add`, ...metadata, itemId: id, quantity: data.quantity, operation: 'add-quantity' }),
  removeQuantity: (id, data, metadata = {}) => request(() => apiService.axios.post(`${trackerPath}/items/${id}/remove`, data), { method: 'POST', endpoint: `${trackerPath}/items/${id}/remove`, ...metadata, itemId: id, quantity: data.quantity, operation: 'remove-quantity' }),
  getHistory: (itemId, metadata = {}) => request(() => apiService.axios.get(`${trackerPath}/history`, { params: itemId ? { itemId } : undefined }), { method: 'GET', endpoint: `${trackerPath}/history${itemId ? `?itemId=${itemId}` : ''}`, ...metadata, itemId, operation: itemId ? 'get-item-history' : 'get-history' }),
  getSummary: (metadata = {}) => request(() => apiService.axios.get(`${trackerPath}/summary`), { method: 'GET', endpoint: `${trackerPath}/summary`, ...metadata, operation: 'get-summary' }),
};

export default purchaseTrackerApi;

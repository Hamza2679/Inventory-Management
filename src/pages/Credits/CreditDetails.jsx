import { Close, Edit } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useState } from 'react';
import { useRole } from '../../hooks/useRole';
import { useGetCreditQuery } from '../../store/api/creditsApi';
import CreditActionDialog from './CreditActionDialog';
import { formatBirr } from './creditMath';

const describeEvent = ({ type, detail }) => {
  switch (type) {
    case 'created': return `Goods taken, ${formatBirr(detail.total)}`;
    case 'payment': return `Paid ${formatBirr(detail.amount)}`;
    case 'price_changed': return `Price of ${detail.product_name} changed from ${formatBirr(detail.old_price)} to ${formatBirr(detail.new_price)}`;
    case 'returned': return `Returned: ${detail.items.map((row) => `${row.quantity} × ${row.product_name}`).join(', ')}`;
    case 'money_back': return `${formatBirr(detail.amount)} given back to the customer`;
    case 'closed': return `Fully paid, saved as a sale of ${formatBirr(detail.total)}`;
    case 'cancelled': return 'Credit cancelled';
    default: return type;
  }
};

const Amount = ({ label, value, color }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="subtitle1" fontWeight="bold" color={color} sx={{ overflowWrap: 'anywhere' }}>{formatBirr(value)}</Typography>
  </Box>
);

/** Everything about one credit, with the actions on it. */
const CreditDetails = ({ creditId, onClose }) => {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const { isOwnerOrAdmin } = useRole();
  const { currentData: credit, error } = useGetCreditQuery(creditId);
  const [action, setAction] = useState(null);
  const isOpen = credit?.status === 'open';

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreen}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {credit ? credit.customer_name : 'Credit'}
          {credit && (
            <Typography variant="body2" color="text.secondary">
              {credit.customer_contact ? `${credit.customer_contact} • ` : ''}
              Taken {credit.taken_at_ethiopian_formatted} EC{credit.employee_name ? ` • By ${credit.employee_name}` : ''}
            </Typography>
          )}
        </Box>
        <IconButton onClick={onClose} aria-label="Close"><Close /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error">{error?.data?.message || 'This credit could not be loaded. Please try again.'}</Alert>}
        {!credit && !error && <Box sx={{ textAlign: 'center', p: 4 }}><CircularProgress /></Box>}
        {credit && (
          <Stack spacing={2}>
            {credit.status === 'closed' && <Alert severity="success">Fully paid on {credit.finished_at_ethiopian_formatted} EC. For a refund, use the Sales page.</Alert>}
            {credit.status === 'cancelled' && <Alert severity="info">Cancelled on {credit.finished_at_ethiopian_formatted} EC. It is not in sales or profit.</Alert>}

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
              <Amount label="Total" value={credit.total} />
              <Amount label="Paid" value={credit.paid} color="success.main" />
              <Amount label="Still owed" value={credit.balance} color={credit.balance > 0 ? 'error.main' : 'text.primary'} />
            </Box>
            {credit.note && <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>Note: {credit.note}</Typography>}

            <Divider />
            <Typography fontWeight="bold">Goods</Typography>
            <List dense disablePadding>
              {credit.items.map((item) => (
                <ListItem
                  key={item.id}
                  disableGutters
                  secondaryAction={isOpen && isOwnerOrAdmin && item.remaining_quantity > 0 && (
                    <IconButton edge="end" aria-label={`Change price of ${item.product_name}`} onClick={() => setAction({ type: 'price', item })}>
                      <Edit />
                    </IconButton>
                  )}
                >
                  <ListItemText
                    sx={{ overflowWrap: 'anywhere' }}
                    primary={item.product_name}
                    secondary={`${item.remaining_quantity} × ${formatBirr(item.price)} = ${formatBirr(item.remaining_quantity * item.price)}${item.returned_quantity ? ` • ${item.returned_quantity} returned` : ''}`}
                  />
                </ListItem>
              ))}
            </List>

            <Divider />
            <Typography fontWeight="bold">Payments</Typography>
            {credit.payments.length === 0 && <Typography variant="body2" color="text.secondary">Nothing paid yet</Typography>}
            <List dense disablePadding>
              {credit.payments.map((payment) => (
                <ListItem key={payment.id} disableGutters>
                  <ListItemText
                    primary={payment.kind === 'payment' ? formatBirr(payment.amount) : `${formatBirr(payment.amount)} given back`}
                    secondary={`${payment.paid_at_ethiopian_formatted} EC${payment.user_name ? ` • ${payment.user_name}` : ''}`}
                  />
                </ListItem>
              ))}
            </List>

            <Divider />
            <Typography fontWeight="bold">History</Typography>
            <List dense disablePadding>
              {credit.events.map((event) => (
                <ListItem key={event.id} disableGutters>
                  <ListItemText
                    sx={{ overflowWrap: 'anywhere' }}
                    primary={describeEvent(event)}
                    secondary={`${event.created_at_ethiopian_formatted} EC${event.user_name ? ` • ${event.user_name}` : ''}${event.reason ? ` • ${event.reason}` : ''}`}
                  />
                </ListItem>
              ))}
            </List>
          </Stack>
        )}
      </DialogContent>
      {isOpen && (
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'space-between', '& > :not(style) ~ :not(style)': { ml: 0 } }}>
          <Box>
            <Button color="error" onClick={() => setAction({ type: 'cancel' })}>Cancel credit</Button>
            <Button onClick={() => setAction({ type: 'return' })}>Return goods</Button>
          </Box>
          <Button variant="contained" onClick={() => setAction({ type: 'payment' })}>Add payment</Button>
        </DialogActions>
      )}
      {action && <CreditActionDialog {...action} credit={credit} onClose={() => setAction(null)} />}
    </Dialog>
  );
};

export default CreditDetails;

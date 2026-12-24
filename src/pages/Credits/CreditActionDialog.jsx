import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { nanoid } from '@reduxjs/toolkit';
import React, { useMemo, useState } from 'react';
import DayChoice from '../../components/DayChoice';
import {
  useCancelCreditMutation,
  useChangeCreditPriceMutation,
  usePayCreditMutation,
  useReturnCreditItemsMutation,
} from '../../store/api/creditsApi';
import { ethiopianToGregorianString } from '../../utils/ethiopianDate';
import { formatBirr, previewChange } from './creditMath';

const TITLES = {
  payment: 'Add payment',
  price: 'Change price',
  return: 'Return goods',
  cancel: 'Cancel credit',
};

/** One change on an open credit: payment, price, return or cancel. */
const CreditActionDialog = ({ type, credit, item, onClose }) => {
  const [amount, setAmount] = useState(type === 'price' ? String(item.price) : '');
  const [paidOn, setPaidOn] = useState('');
  const [quantities, setQuantities] = useState({});
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const [pay, payState] = usePayCreditMutation();
  const [changePrice, priceState] = useChangeCreditPriceMutation();
  const [returnItems, returnState] = useReturnCreditItemsMutation();
  const [cancelCredit, cancelState] = useCancelCreditMutation();
  const isSaving = [payState, priceState, returnState, cancelState].some((state) => state.isLoading);

  // The same form sent twice counts once on the server; a changed form is a new request
  const requestId = useMemo(() => nanoid(), [amount, paidOn, quantities, reason]);

  const openItems = credit.items.filter((row) => row.remaining_quantity > 0);
  const returns = type === 'cancel'
    ? Object.fromEntries(openItems.map((row) => [row.id, row.remaining_quantity]))
    : quantities;
  const preview = previewChange(credit, {
    payment: type === 'payment' ? amount : 0,
    prices: type === 'price' && amount !== '' ? { [item.id]: amount } : {},
    returns,
  });

  const validate = () => {
    const number = Number(amount);
    if (type === 'payment' && !(number > 0)) return 'Please enter how much was paid';
    if (type === 'payment' && preview.moneyBack > 0) return `The customer owes only ${formatBirr(credit.balance)}`;
    if (type === 'price' && (amount === '' || !(number >= 0))) return 'Please enter the new price';
    if (type === 'price' && number === item.price) return 'The new price is the same as the old price';
    if (type === 'return') {
      if (!openItems.some((row) => Number(returns[row.id]) > 0)) return 'Please enter how many are returned';
      const wrong = openItems.find((row) => {
        const quantity = Number(returns[row.id] || 0);
        return !Number.isInteger(quantity) || quantity < 0 || quantity > row.remaining_quantity;
      });
      if (wrong) return `The customer has ${wrong.remaining_quantity} of ${wrong.product_name}`;
    }
    if (type !== 'payment' && reason.trim().length < 3) return 'Please write the reason (at least 3 letters)';
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const base = { creditId: credit.id, request_id: requestId };
    const withReason = { ...base, reason: reason.trim(), money_back: preview.moneyBack };
    try {
      if (type === 'payment') {
        await pay({ ...base, amount: Number(amount), ...(paidOn && { paid_on: ethiopianToGregorianString(paidOn) }) }).unwrap();
      } else if (type === 'price') {
        await changePrice({ ...withReason, item_id: item.id, price: Number(amount) }).unwrap();
      } else if (type === 'return') {
        const items = openItems
          .filter((row) => Number(returns[row.id]) > 0)
          .map((row) => ({ item_id: row.id, quantity: Number(returns[row.id]) }));
        await returnItems({ ...withReason, items }).unwrap();
      } else {
        await cancelCredit(withReason).unwrap();
      }
      onClose();
    } catch (err) {
      setError(err?.data?.message || 'The connection was lost. Please try again; it will not be counted twice.');
    }
  };

  const showPreview = !validate() || type === 'cancel';

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{TITLES[type]}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography>
              {credit.customer_name} owes <strong>{formatBirr(credit.balance)}</strong>
            </Typography>

            {type === 'payment' && (
              <>
                <TextField
                  autoFocus
                  fullWidth
                  label="Amount paid"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">Br</InputAdornment>,
                    endAdornment: (
                      <Button size="small" onClick={() => setAmount(String(credit.balance))} sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        Pay all
                      </Button>
                    ),
                  }}
                />
                <DayChoice title="Payment date" sentence="This payment will be saved on" value={paidOn} onChange={setPaidOn} />
              </>
            )}

            {type === 'price' && (
              <TextField
                autoFocus
                fullWidth
                label={`New price for one ${item.product_name}`}
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputProps={{ min: 0, step: 'any', inputMode: 'decimal' }}
                InputProps={{ startAdornment: <InputAdornment position="start">Br</InputAdornment> }}
                helperText={`Now: ${formatBirr(item.price)} for one, ${item.remaining_quantity} with the customer`}
              />
            )}

            {type === 'return' && openItems.map((row) => (
              <TextField
                key={row.id}
                fullWidth
                label={`How many ${row.product_name} came back?`}
                type="number"
                value={quantities[row.id] ?? ''}
                onChange={(e) => setQuantities((previous) => ({ ...previous, [row.id]: e.target.value }))}
                inputProps={{ min: 0, max: row.remaining_quantity, step: 1, inputMode: 'numeric' }}
                helperText={`The customer has ${row.remaining_quantity}`}
              />
            ))}

            {type === 'cancel' && (
              <Alert severity="info">
                All goods go back to stock. Nothing is added to sales or profit.
              </Alert>
            )}

            {type !== 'payment' && (
              <TextField
                fullWidth
                required
                label="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                inputProps={{ maxLength: 500 }}
              />
            )}

            {showPreview && (
              <Box aria-live="polite">
                {preview.moneyBack > 0 && (
                  <Alert severity="warning" sx={{ mb: 1 }}>
                    The customer has paid more than this. Give back <strong>{formatBirr(preview.moneyBack)}</strong> to the customer.
                  </Alert>
                )}
                {preview.belowCost && (
                  <Alert severity="warning" sx={{ mb: 1 }}>
                    This price is lower than what the goods cost you. It will be a loss.
                  </Alert>
                )}
                {preview.result === 'open' && (
                  <Alert severity="info">After this the customer owes {formatBirr(preview.balance)}.</Alert>
                )}
                {preview.result === 'closed' && (
                  <Alert severity="success">
                    This finishes the credit. It will be saved as a sale of {formatBirr(preview.total)}.
                  </Alert>
                )}
                {preview.result === 'cancelled' && type === 'return' && (
                  <Alert severity="info">Everything is returned, so this credit will be cancelled.</Alert>
                )}
              </Box>
            )}

            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSaving}>Close</Button>
          <Button
            type="submit"
            variant="contained"
            color={type === 'cancel' ? 'error' : 'primary'}
            disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {preview.moneyBack > 0 && type !== 'payment' ? `Give back ${formatBirr(preview.moneyBack)} and save` : TITLES[type]}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CreditActionDialog;

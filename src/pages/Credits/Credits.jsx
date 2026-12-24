import { Add, MenuBook, Search } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Divider,
  Grid,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import { useGetCreditsQuery, useGetCreditSummaryQuery } from '../../store/api/creditsApi';
import CreditDetails from './CreditDetails';
import { formatBirr, groupByCustomer } from './creditMath';

const TABS = [['open', 'Not paid yet'], ['closed', 'Fully paid'], ['cancelled', 'Cancelled']];

const Credits = () => {
  const navigate = useNavigate();
  // The tab and the open credit are in the address, so a refresh stays on them
  const [searchParams, setSearchParams] = useSearchParams();
  const status = TABS.some(([value]) => value === searchParams.get('status')) ? searchParams.get('status') : 'open';
  const creditId = Number(searchParams.get('credit')) || null;
  const [searchTerm, setSearchTerm] = useState('');

  const { currentData: credits, error, refetch } = useGetCreditsQuery(status, { refetchOnMountOrArgChange: true });
  const { data: summary } = useGetCreditSummaryQuery(undefined, { refetchOnMountOrArgChange: true });

  const setAddress = (changes) => {
    const next = Object.fromEntries(Object.entries({ status, credit: creditId, ...changes }).filter(([, value]) => value));
    setSearchParams(next);
  };

  const term = searchTerm.trim().toLowerCase();
  const customers = groupByCustomer((credits || []).filter((credit) => (
    `${credit.customer_name} ${credit.customer_contact || ''} ${credit.items_summary || ''}`.toLowerCase().includes(term)
  )));

  return (
    <DashboardLayout>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold">Credit</Typography>
          <Typography color="text.secondary">የብድር መዝገብ</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/sales/add?credit=1')}>
          New Credit
        </Button>
      </Box>

      <Card sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">Customers owe you</Typography>
            <Typography variant="h5" fontWeight="bold" color="error.main">{summary ? formatBirr(summary.balance) : '...'}</Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">Customers</Typography>
            <Typography variant="h6" fontWeight="bold">{summary?.customer_count ?? '...'}</Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">Open credits</Typography>
            <Typography variant="h6" fontWeight="bold">{summary?.open_count ?? '...'}</Typography>
          </Grid>
        </Grid>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Credit is added to sales and profit on the day it is fully paid.
        </Typography>
      </Card>

      <Tabs value={status} onChange={(event, value) => setAddress({ status: value })} variant="fullWidth" sx={{ mb: 2 }}>
        {TABS.map(([value, label]) => <Tab key={value} value={value} label={label} />)}
      </Tabs>

      <TextField
        fullWidth
        placeholder="Search customer, phone or product..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
        sx={{ mb: 2 }}
      />

      {error && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={refetch}>Try again</Button>}>
          {error?.data?.message || 'The credits could not be loaded.'}
        </Alert>
      )}
      {!credits && !error && <Box sx={{ textAlign: 'center', p: 4 }}><CircularProgress /></Box>}
      {credits && customers.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <MenuBook sx={{ fontSize: 56, color: 'text.secondary', mb: 1 }} />
          <Typography color="text.secondary">{term ? 'Nothing found' : 'No credits here'}</Typography>
        </Card>
      )}

      {customers.map((customer) => (
        <Card key={customer.key} sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, p: 2 }}>
            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <Typography variant="h6" fontWeight="bold">{customer.name}</Typography>
              {customer.contact && <Typography variant="body2" color="text.secondary">{customer.contact}</Typography>}
            </Box>
            {status === 'open' && (
              <Typography variant="h6" fontWeight="bold" color="error.main">owes {formatBirr(customer.balance)}</Typography>
            )}
          </Box>
          <Divider />
          <List disablePadding>
            {customer.credits.map((credit) => (
              <ListItemButton key={credit.id} onClick={() => setAddress({ credit: credit.id })}>
                <ListItemText
                  sx={{ overflowWrap: 'anywhere' }}
                  primary={credit.items_summary}
                  secondary={status === 'open'
                    ? `Taken ${credit.taken_at_ethiopian_formatted} EC • Total ${formatBirr(credit.total)} • Paid ${formatBirr(credit.paid)} • Owes ${formatBirr(credit.balance)}`
                    : `Taken ${credit.taken_at_ethiopian_formatted} EC • ${status === 'closed' ? `Fully paid ${credit.finished_at_ethiopian_formatted} EC • ${formatBirr(credit.total)}` : `Cancelled ${credit.finished_at_ethiopian_formatted} EC`}`}
                />
              </ListItemButton>
            ))}
          </List>
        </Card>
      ))}

      {creditId && <CreditDetails key={creditId} creditId={creditId} onClose={() => setAddress({ credit: null })} />}
    </DashboardLayout>
  );
};

export default Credits;

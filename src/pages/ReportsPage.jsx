import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ClearAllOutlinedIcon from '@mui/icons-material/ClearAllOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useGstReport } from '../hooks/useReports.js';
import { formatInr as fmt } from '../utils/currency.js';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';

const TABLE_SX = {
  '& thead th': {
    bgcolor: '#F8FAFC',
    color: '#475569',
    fontSize: '0.72rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    borderBottom: '1.5px solid #E2E8F0',
    py: 1.35,
    whiteSpace: 'nowrap',
  },
  '& tbody td': {
    py: 1.45,
    borderBottomColor: '#F1F5F9',
    fontSize: '0.825rem',
    fontVariantNumeric: 'tabular-nums',
  },
  '& tbody tr:last-of-type td': {
    borderBottom: 0,
  },
};

const TOTAL_ROW_SX = {
  bgcolor: '#F8FAFC',
  '& td': {
    borderTop: '2px solid #CBD5E1',
    borderBottom: '0 !important',
    py: 1.5,
    fontWeight: 700,
    fontSize: '0.84rem',
    color: '#0F172A',
    fontVariantNumeric: 'tabular-nums',
  },
};

function ewbChipStyle(status) {
  if (status === 'Active' || status === 'Generated') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Expiring Soon' || status === 'Pending' || status === 'Auto-Retry') {
    return { bgcolor: '#FEF3C7', color: '#B45309' };
  }
  if (status === 'Expired' || status === 'Failed') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

const DOC_TYPE_TAG = {
  sales_invoice: { label: 'Sales', bg: '#DBEAFE', color: '#1D4ED8' },
  purchase_invoice: { label: 'Purchase', bg: '#FEF3C7', color: '#B45309' },
  delivery_note: { label: 'Delivery', bg: '#CCFBF1', color: '#0F766E' },
};

function einvChipStyle(status) {
  if (status === 'Generated') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Pending' || status === 'Auto-Retry') return { bgcolor: '#FEF3C7', color: '#B45309' };
  if (status === 'Failed') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

function PositionChip({ value }) {
  const num = Number(value) || 0;
  if (num < -0.005) {
    return (
      <Chip
        size="small"
        label="Excess ITC"
        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, bgcolor: '#DCFCE7', color: '#15803D' }}
      />
    );
  }
  if (num > 0.005) {
    return (
      <Chip
        size="small"
        label="Tax Payable"
        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, bgcolor: '#FEF3C7', color: '#B45309' }}
      />
    );
  }
  return (
    <Chip
      size="small"
      label="Balanced"
      sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, bgcolor: '#F1F5F9', color: '#475569' }}
    />
  );
}

function netAmountColor(value) {
  const num = Number(value) || 0;
  if (num < -0.005) return '#15803D';
  if (num > 0.005) return '#B45309';
  return '#1E293B';
}

function RollupKpiCards({ totals }) {
  const net = Number(totals?.net_tax) || 0;
  const isExcessItc = net < -0.005;
  return (
    <Grid container spacing={2} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 6, md: 3 }}>
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            Total Sales Taxable
          </Typography>
          <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
            {fmt(totals?.sales_taxable)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Across {totals?.sales_count ?? 0} sales invoice(s)
          </Typography>
        </Paper>
      </Grid>
      <Grid size={{ xs: 6, md: 3 }}>
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            Total Output Tax
          </Typography>
          <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
            {fmt(totals?.output_total_tax)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            GST charged to customers
          </Typography>
        </Paper>
      </Grid>
      <Grid size={{ xs: 6, md: 3 }}>
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            Total Input Tax (ITC)
          </Typography>
          <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
            {fmt(totals?.itc_total_tax)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Across {totals?.purchase_count ?? 0} purchase / import bill(s)
          </Typography>
        </Paper>
      </Grid>
      <Grid size={{ xs: 6, md: 3 }}>
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 2.5,
            bgcolor: isExcessItc ? '#ECFDF5' : '#FFFBEB',
            borderColor: 'transparent',
          }}
        >
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            Net GST Position (Output − ITC)
          </Typography>
          <Typography
            variant="h5"
            fontWeight={700}
            sx={{ mt: 0.5, color: netAmountColor(net), fontVariantNumeric: 'tabular-nums' }}
          >
            {fmt(net)}
          </Typography>
          <Typography variant="caption" sx={{ color: isExcessItc ? '#15803D' : '#64748B' }}>
            {isExcessItc
              ? `Excess ITC credit of ${fmt(Math.abs(net))} carried forward`
              : net > 0.005
                ? 'Net tax payable before challan / cash offset'
                : 'Output tax equals Input ITC'}
          </Typography>
        </Paper>
      </Grid>
    </Grid>
  );
}

export function ReportsPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [tab, setTab] = useState(0);
  const [gstin, setGstin] = useState('');
  const [fiscalYear, setFiscalYear] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [groupBy, setGroupBy] = useState('year');
  const [ewbStatus, setEwbStatus] = useState('');

  const dateParams =
    fromDate && toDate
      ? { from_date: fromDate, to_date: toDate }
      : fiscalYear
        ? { fiscal_year: fiscalYear }
        : {};

  const hasFilters = Boolean(gstin || fiscalYear || fromDate || toDate || ewbStatus);
  const clearFilters = () => {
    setGstin('');
    setFiscalYear('');
    setFromDate('');
    setToDate('');
    setEwbStatus('');
  };

  const gstinReport = useGstReport(
    'gstin-summary',
    { gstin: gstin || undefined, ...dateParams },
    tab === 0,
  );
  const yearReport = useGstReport(
    'year-summary',
    { gstin: gstin || undefined, ...dateParams, group_by: groupBy },
    tab === 1,
  );
  const ewbReport = useGstReport(
    'e-waybill-register',
    { gstin: gstin || undefined, ...dateParams, status: ewbStatus || undefined },
    tab === 2,
  );
  const liabReport = useGstReport(
    'monthly-liability',
    { gstin: gstin || undefined, ...dateParams },
    tab === 3,
  );
  const itcReport = useGstReport(
    'itc-summary',
    { gstin: gstin || undefined, ...dateParams },
    tab === 4,
  );
  const pvpReport = useGstReport(
    'payable-vs-paid',
    { gstin: gstin || undefined, ...dateParams },
    tab === 5,
  );

  const einvGstin = gstin || gstins[0]?.gstin || '';
  const einvParams =
    fromDate && toDate
      ? { gstin: einvGstin, from_date: fromDate, to_date: toDate }
      : { gstin: einvGstin, fiscal_year: fiscalYear || '2026-27' };
  const einvReport = useGstReport('e-invoice-summary', einvParams, tab === 2 && Boolean(einvGstin));

  const isFetching =
    (tab === 0 && gstinReport.isFetching) ||
    (tab === 1 && yearReport.isFetching) ||
    (tab === 2 && (ewbReport.isFetching || einvReport.isFetching)) ||
    (tab === 3 && liabReport.isFetching) ||
    (tab === 4 && itcReport.isFetching) ||
    (tab === 5 && pvpReport.isFetching);

  const handleRefresh = () => {
    if (tab === 0) gstinReport.refetch();
    else if (tab === 1) yearReport.refetch();
    else if (tab === 3) liabReport.refetch();
    else if (tab === 4) itcReport.refetch();
    else if (tab === 5) pvpReport.refetch();
    else {
      ewbReport.refetch();
      einvReport.refetch();
    }
  };

  const gData = gstinReport.data || { totals: {}, items: [] };
  const yData = yearReport.data || { totals: {}, items: [] };
  const ewbData = ewbReport.data || { summary: {}, items: [] };
  const einvRows = Array.isArray(einvReport.data) ? einvReport.data : [];
  const liabData = liabReport.data || { totals: {}, items: [] };
  const itcData = itcReport.data || { summary: {}, by_classification: [], items: [] };
  const pvpData = pvpReport.data || { totals: {}, items: [] };

  const yPagination = usePagination(yData.items);
  const ewbPagination = usePagination(ewbData.items);
  const einvPagination = usePagination(einvRows);
  const liabPagination = usePagination(liabData.items);
  const itcPagination = usePagination(itcData.items);
  const pvpPagination = usePagination(pvpData.items);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          width: '100%',
          mb: 2,
        }}
      >
        <Stack direction="row" alignItems="center" gap={1.25}>
          <AssessmentOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">GST Reports &amp; Tax Analytics</Typography>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: 'auto', flexShrink: 0 }}>
          {hasFilters && (
            <Button
              size="small"
              color="inherit"
              startIcon={<ClearAllOutlinedIcon fontSize="small" />}
              onClick={clearFilters}
              sx={{ height: 30, px: 1.25, fontSize: '0.75rem' }}
            >
              Clear Filters
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            startIcon={<SyncOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={handleRefresh}
            sx={{ height: 30, px: 1.5, fontSize: '0.76rem', whiteSpace: 'nowrap' }}
          >
            Refresh
          </Button>
        </Stack>
      </Box>

      {!gstins.length && !gstinsQuery.isLoading && (
        <Alert
          severity="warning"
          sx={{ mb: 2, borderRadius: 2.5 }}
          action={
            <Button color="inherit" size="small" onClick={onOpenRegistry}>
              Register GSTIN
            </Button>
          }
        >
          Register at least one active GSTIN to view branch-wise tax and E-Invoice reports.
        </Alert>
      )}

      <Paper variant="outlined" sx={{ mb: 2.5, overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_e, v) => setTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2, borderBottom: '1px solid #E2E8F0' }}
        >
          <Tab label="GSTIN-Wise Tax Roll-Up" />
          <Tab label="Year / Monthly Roll-Up" />
          <Tab label="E-Way Bill & E-Invoice Register" />
          <Tab label="Monthly Liability Summary" />
          <Tab label="ITC Summary" />
          <Tab label="Payable vs Paid" />
        </Tabs>

        {isFetching && <LinearProgress sx={{ height: 2 }} />}

        <Box sx={{ p: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="GSTIN Filter"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
              >
                <MenuItem value="">All Registered GSTINs</MenuItem>
                {gstins.map((g) => (
                  <MenuItem key={g.gstin} value={g.gstin}>
                    {g.gstin} — {g.branch_name || g.state}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <TextField
                fullWidth
                size="small"
                label="Fiscal Year (optional)"
                placeholder="2026-27"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 2.5 }}>
              <TextField
                type="date"
                fullWidth
                size="small"
                label="From Date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 2.5 }}>
              <TextField
                type="date"
                fullWidth
                size="small"
                label="To Date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>

            {tab === 1 && (
              <Grid size={{ xs: 6, md: 2 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Group By"
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                >
                  <MenuItem value="year">Financial Year</MenuItem>
                  <MenuItem value="month">Month</MenuItem>
                </TextField>
              </Grid>
            )}

            {tab === 2 && (
              <Grid size={{ xs: 6, md: 2 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="EWB Status"
                  value={ewbStatus}
                  onChange={(e) => setEwbStatus(e.target.value)}
                >
                  <MenuItem value="">All EWB Statuses</MenuItem>
                  <MenuItem value="Active">Active</MenuItem>
                  <MenuItem value="Expiring Soon">Expiring Soon</MenuItem>
                  <MenuItem value="Expired">Expired</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                  <MenuItem value="Failed">Failed</MenuItem>
                  <MenuItem value="Pending">Pending</MenuItem>
                </TextField>
              </Grid>
            )}
          </Grid>
        </Box>
      </Paper>

      {tab === 0 && (
        <>
          <RollupKpiCards totals={gData.totals} />

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Branch-Wise GST Summary
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Net Tax = Output Tax − Input ITC · Negative = Excess ITC credit · Positive = Tax payable
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>GSTIN &amp; Branch</TableCell>
                    <TableCell align="right">Sales</TableCell>
                    <TableCell align="right">Sales Taxable</TableCell>
                    <TableCell align="right">Output Tax</TableCell>
                    <TableCell align="right">Purchases</TableCell>
                    <TableCell align="right">Input Tax (ITC)</TableCell>
                    <TableCell align="right">Net Tax</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!gData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No GSTIN transactions found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {(gData.items || []).map((row) => (
                    <TableRow key={row.gstin} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace', color: '#0F172A' }}>
                          {row.gstin}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.branch_name || row.state || '—'} · {row.filing_frequency}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{row.sales_count}</TableCell>
                      <TableCell align="right">{fmt(row.sales_taxable)}</TableCell>
                      <TableCell align="right">{fmt(row.output_total_tax)}</TableCell>
                      <TableCell align="right">{row.purchase_count}</TableCell>
                      <TableCell align="right">{fmt(row.itc_total_tax)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: netAmountColor(row.net_tax) }}>
                        {fmt(row.net_tax)}
                      </TableCell>
                      <TableCell align="right">
                        <PositionChip value={row.net_tax} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {gData.items?.length > 1 && (
                    <TableRow sx={TOTAL_ROW_SX}>
                      <TableCell>Total ({gData.items.length} GSTINs)</TableCell>
                      <TableCell align="right">{gData.totals?.sales_count ?? 0}</TableCell>
                      <TableCell align="right">{fmt(gData.totals?.sales_taxable)}</TableCell>
                      <TableCell align="right">{fmt(gData.totals?.output_total_tax)}</TableCell>
                      <TableCell align="right">{gData.totals?.purchase_count ?? 0}</TableCell>
                      <TableCell align="right">{fmt(gData.totals?.itc_total_tax)}</TableCell>
                      <TableCell align="right" sx={{ color: `${netAmountColor(gData.totals?.net_tax)} !important` }}>
                        {fmt(gData.totals?.net_tax)}
                      </TableCell>
                      <TableCell align="right">
                        <PositionChip value={gData.totals?.net_tax} />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {tab === 1 && (
        <>
          <RollupKpiCards totals={yData.totals} />

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                {groupBy === 'month' ? 'Monthly Tax Roll-Up' : 'Financial Year Tax Roll-Up'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Net Tax = Output Tax − Input ITC
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>{groupBy === 'month' ? 'Month (Period)' : 'Financial Year'}</TableCell>
                    <TableCell align="right">Active GSTINs</TableCell>
                    <TableCell align="right">Sales Taxable</TableCell>
                    <TableCell align="right">Output Tax</TableCell>
                    <TableCell align="right">Purchase Taxable</TableCell>
                    <TableCell align="right">Input ITC</TableCell>
                    <TableCell align="right">Net Tax</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!yData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No transactions recorded yet for FY/monthly roll-up.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {yPagination.pagedItems.map((row) => (
                    <TableRow key={row.month || row.fiscal_year} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0F172A' }}>
                        {groupBy === 'month' ? `${row.month} (${row.period})` : `FY ${row.fiscal_year}`}
                      </TableCell>
                      <TableCell align="right">{row.active_gstins}</TableCell>
                      <TableCell align="right">{fmt(row.sales_taxable)}</TableCell>
                      <TableCell align="right">{fmt(row.output_total_tax)}</TableCell>
                      <TableCell align="right">{fmt(row.purchase_taxable)}</TableCell>
                      <TableCell align="right">{fmt(row.itc_total_tax)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: netAmountColor(row.net_tax) }}>
                        {fmt(row.net_tax)}
                      </TableCell>
                      <TableCell align="right">
                        <PositionChip value={row.net_tax} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {yData.items?.length > 1 && (
                    <TableRow sx={TOTAL_ROW_SX}>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">—</TableCell>
                      <TableCell align="right">{fmt(yData.totals?.sales_taxable)}</TableCell>
                      <TableCell align="right">{fmt(yData.totals?.output_total_tax)}</TableCell>
                      <TableCell align="right">{fmt(yData.totals?.purchase_taxable)}</TableCell>
                      <TableCell align="right">{fmt(yData.totals?.itc_total_tax)}</TableCell>
                      <TableCell align="right" sx={{ color: `${netAmountColor(yData.totals?.net_tax)} !important` }}>
                        {fmt(yData.totals?.net_tax)}
                      </TableCell>
                      <TableCell align="right">
                        <PositionChip value={yData.totals?.net_tax} />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={yPagination} />
          </Paper>
        </>
      )}

      {tab === 2 && (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Stack direction="row" alignItems="center" gap={0.75}>
                  <LocalShippingOutlinedIcon fontSize="small" color="primary" />
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    Total E-Way Bills
                  </Typography>
                </Stack>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {ewbData.summary?.total ?? 0}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {ewbData.summary?.pending_or_failed ?? 0} pending / failed
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Active EWBs
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {ewbData.summary?.active ?? 0}
                </Typography>
                <Typography variant="caption" color="warning.dark">
                  {ewbData.summary?.expiring_soon ?? 0} expiring soon
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Expired / Cancelled
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {(ewbData.summary?.expired ?? 0) + (ewbData.summary?.cancelled ?? 0)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {ewbData.summary?.expired ?? 0} expired · {ewbData.summary?.cancelled ?? 0} cancelled
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Goods Value
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(ewbData.summary?.total_invoice_value)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Sales + Purchase shipment value (not tax)
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                E-Way Bill Register
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Outward &amp; inward goods movement register
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>EWB Number</TableCell>
                    <TableCell>Document &amp; Date</TableCell>
                    <TableCell>Party &amp; PoS</TableCell>
                    <TableCell>Transport &amp; Validity</TableCell>
                    <TableCell align="right">Invoice Value</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!ewbData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          No E-Way Bills logged for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {ewbPagination.pagedItems.map((r) => {
                    const chip = ewbChipStyle(r.status);
                    const tag = DOC_TYPE_TAG[r.doc_type];
                    const validText = r.valid_upto ? String(r.valid_upto).replace('T', ' ').slice(0, 16) : '—';
                    return (
                      <TableRow key={`${r.name}-${r.e_waybill_number}`} hover>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{r.e_waybill_number || '—'}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
                            {tag && (
                              <Chip
                                size="small"
                                label={tag.label}
                                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: tag.bg, color: tag.color }}
                              />
                            )}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                            {r.posting_date} · {r.company_gstin}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{r.party_name || '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">{r.place_of_supply || '—'}</Typography>
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Typography variant="caption" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                              {r.vehicle_no || r.transporter_name || '—'}{r.distance ? ` (${r.distance} km)` : ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                              Valid upto: {validText}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(r.invoice_value)}</TableCell>
                        <TableCell align="right">
                          <Chip label={r.status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={ewbPagination} />
          </Paper>

          <Paper variant="outlined" sx={{ overflow: 'hidden', mt: 1 }}>
            <Box sx={{ px: 2.25, py: 1.5, borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                E-Invoice Summary {einvGstin ? `— ${einvGstin}` : ''}
              </Typography>
              {!gstin && einvGstin && (
                <Typography variant="caption" color="text.secondary">
                  Select a specific GSTIN above to switch branches
                </Typography>
              )}
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Party</TableCell>
                    <TableCell>IRN</TableCell>
                    <TableCell align="right">Value</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!einvRows.length && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          No sales invoices found for e-Invoice summary.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {einvPagination.pagedItems.map((r) => {
                    const chip = einvChipStyle(r.einvoice_status);
                    return (
                      <TableRow key={`${r.company_gstin}-${r.name}`} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                        <TableCell>{r.posting_date}</TableCell>
                        <TableCell>{r.party_name || '—'}</TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>
                            {r.irn || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(r.invoice_value)}</TableCell>
                        <TableCell align="right">
                          <Chip label={r.einvoice_status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={einvPagination} />
          </Paper>
        </Stack>
      )}

      {tab === 3 && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Gross Liability (Output + RCM)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(liabData.totals?.gross_liability)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Eligible ITC Offset
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(liabData.totals?.eligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Net Tax Payable
                </Typography>
                <Typography variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(liabData.totals?.net_tax_payable)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Paid via Challans
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(liabData.totals?.challan_paid)}
                </Typography>
                <Typography variant="caption" color={liabData.totals?.balance_due > 0 ? 'error.main' : 'success.main'}>
                  Balance due: {fmt(liabData.totals?.balance_due)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Monthly Liability Register
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Net Payable = max(0, Output − Eligible ITC) + RCM · Balance Due = Net Payable − Paid PMT-06 Challans
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>Month &amp; GSTIN</TableCell>
                    <TableCell align="right">Output Tax</TableCell>
                    <TableCell align="right">RCM Cash</TableCell>
                    <TableCell align="right">Eligible ITC</TableCell>
                    <TableCell align="right">Net Payable</TableCell>
                    <TableCell align="right">Challan Paid</TableCell>
                    <TableCell align="right">Balance Due</TableCell>
                    <TableCell align="right">GSTR-3B</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!liabData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No monthly tax liability records found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {liabPagination.pagedItems.map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.month} ({row.period})</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {row.gstin} {row.branch_name ? `· ${row.branch_name}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.output_tax)}</TableCell>
                      <TableCell align="right">{fmt(row.rcm_liability)}</TableCell>
                      <TableCell align="right">{fmt(row.eligible_itc)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(row.net_tax_payable)}</TableCell>
                      <TableCell align="right">{fmt(row.challan_paid)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: row.balance_due > 0 ? '#BE123C' : '#15803D' }}>
                        {fmt(row.balance_due)}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={row.gstr3b_status}
                          size="small"
                          color={row.gstr3b_status === 'Filed' ? 'success' : row.gstr3b_status === 'Generated' ? 'info' : 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {liabData.items?.length > 1 && (
                    <TableRow sx={TOTAL_ROW_SX}>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">{fmt(liabData.totals?.output_tax)}</TableCell>
                      <TableCell align="right">{fmt(liabData.totals?.rcm_liability)}</TableCell>
                      <TableCell align="right">{fmt(liabData.totals?.eligible_itc)}</TableCell>
                      <TableCell align="right">{fmt(liabData.totals?.net_tax_payable)}</TableCell>
                      <TableCell align="right">{fmt(liabData.totals?.challan_paid)}</TableCell>
                      <TableCell align="right" sx={{ color: `${liabData.totals?.balance_due > 0 ? '#BE123C' : '#15803D'} !important` }}>
                        {fmt(liabData.totals?.balance_due)}
                      </TableCell>
                      <TableCell align="right">—</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={liabPagination} />
          </Paper>
        </>
      )}

      {tab === 4 && (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Purchase Tax
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(itcData.summary?.total_purchase_tax)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Eligible ITC
                </Typography>
                <Typography variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(itcData.summary?.eligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Blocked ITC (Sec 17(5))
                </Typography>
                <Typography variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(itcData.summary?.ineligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  2B Matched ({itcData.summary?.matched_in_2b_count ?? 0} bills)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(itcData.summary?.matched_in_2b_tax)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                ITC by Classification
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Eligible ITC offsets GSTR-3B output tax · Section 17(5) blocked tax cannot be claimed
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>Classification</TableCell>
                    <TableCell align="right">Invoices</TableCell>
                    <TableCell align="right">Total Tax</TableCell>
                    <TableCell align="right">Eligible ITC</TableCell>
                    <TableCell align="right">Ineligible ITC</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!itcData.by_classification?.length && (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          No purchase ITC records found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {(itcData.by_classification || []).map((c) => (
                    <TableRow key={c.classification} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{c.classification}</TableCell>
                      <TableCell align="right">{c.doc_count}</TableCell>
                      <TableCell align="right">{fmt(c.total_tax)}</TableCell>
                      <TableCell align="right" sx={{ color: '#15803D', fontWeight: 700 }}>{fmt(c.eligible_itc)}</TableCell>
                      <TableCell align="right" sx={{ color: c.ineligible_itc > 0 ? '#BE123C' : 'text.secondary' }}>{fmt(c.ineligible_itc)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box sx={{ px: 2.25, py: 1.5, borderBottom: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Monthly ITC Register
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>Month &amp; GSTIN</TableCell>
                    <TableCell align="right">Taxable Value</TableCell>
                    <TableCell align="right">Eligible ITC</TableCell>
                    <TableCell align="right">Blocked 17(5)</TableCell>
                    <TableCell align="right">RCM ITC</TableCell>
                    <TableCell align="right">Deferred ITC</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!itcData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          No monthly ITC entries found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {itcPagination.pagedItems.map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.month} ({row.period})</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{row.gstin}</Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.taxable_value)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#15803D' }}>{fmt(row.eligible_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.ineligible_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.rcm_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.deferred_itc)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={itcPagination} />
          </Paper>
        </Stack>
      )}

      {tab === 5 && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Gross Tax Payable
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(pvpData.totals?.gross_payable)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Settled via ITC + Cash
                </Typography>
                <Typography variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(pvpData.totals?.total_settled)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Pending CPINs (Unpaid)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(pvpData.totals?.pending_cpin_amount)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Balance Shortfall
                </Typography>
                <Typography variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(pvpData.totals?.balance_due)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2.25,
                py: 1.5,
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                GST Payable vs Paid (PMT-06 Challans)
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Gross Payable is settled via Eligible ITC + Paid PMT-06 Challans
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" sx={TABLE_SX}>
                <TableHead>
                  <TableRow>
                    <TableCell>Month &amp; GSTIN</TableCell>
                    <TableCell align="right">Gross Payable</TableCell>
                    <TableCell align="right">Paid via ITC</TableCell>
                    <TableCell align="right">Cash Payable</TableCell>
                    <TableCell align="right">Challan Paid</TableCell>
                    <TableCell align="right">Pending CPIN</TableCell>
                    <TableCell align="right">Balance Due</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!pvpData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No payable vs paid records found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {pvpPagination.pagedItems.map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.month} ({row.period})</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{row.gstin}</Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.gross_payable)}</TableCell>
                      <TableCell align="right">{fmt(row.paid_via_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.cash_payable)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(row.cash_paid_challans)}</TableCell>
                      <TableCell align="right">{fmt(row.pending_cpin_amount)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: row.balance_due > 0 ? '#BE123C' : '#15803D' }}>
                        {fmt(row.balance_due)}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={row.payment_status}
                          size="small"
                          color={row.payment_status === 'Settled' ? 'success' : row.payment_status === 'Partially Paid' ? 'warning' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {pvpData.items?.length > 1 && (
                    <TableRow sx={TOTAL_ROW_SX}>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">{fmt(pvpData.totals?.gross_payable)}</TableCell>
                      <TableCell align="right">{fmt(pvpData.totals?.paid_via_itc)}</TableCell>
                      <TableCell align="right">{fmt(pvpData.totals?.cash_payable)}</TableCell>
                      <TableCell align="right">{fmt(pvpData.totals?.cash_paid_challans)}</TableCell>
                      <TableCell align="right">{fmt(pvpData.totals?.pending_cpin_amount)}</TableCell>
                      <TableCell align="right" sx={{ color: `${pvpData.totals?.balance_due > 0 ? '#BE123C' : '#15803D'} !important` }}>
                        {fmt(pvpData.totals?.balance_due)}
                      </TableCell>
                      <TableCell align="right">—</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={pvpPagination} />
          </Paper>
        </>
      )}
    </Box>
  );
}

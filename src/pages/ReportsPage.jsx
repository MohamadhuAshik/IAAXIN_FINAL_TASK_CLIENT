import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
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
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useGstReport } from '../hooks/useReports.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

function ewbChipStyle(status) {
  if (status === 'Active' || status === 'Generated') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Expiring Soon') return { bgcolor: '#FEF3C7', color: '#B45309' };
  if (status === 'Expired') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

function einvChipStyle(status) {
  if (status === 'Generated') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Pending' || status === 'Auto-Retry') return { bgcolor: '#FEF3C7', color: '#B45309' };
  if (status === 'Failed') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

export function ReportsPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [tab, setTab] = useState(0); // 0 = GSTIN Roll-up, 1 = Year/Month Roll-up, 2 = E-Invoice & E-Way Bill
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

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        gap={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Stack direction="row" alignItems="center" gap={1.25}>
            <AssessmentOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">GST Reports &amp; Roll-Ups</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            GSTIN-wise and FY / monthly tax roll-ups (#78), plus E-Invoice Summary &amp; E-Way Bill Register (#75).
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<SyncOutlinedIcon />} onClick={handleRefresh}>
          Refresh Report
        </Button>
      </Stack>

      {!gstins.length && !gstinsQuery.isLoading && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner severity="warning">
            Register at least one active GSTIN to view branch-wise tax and E-Invoice reports.{' '}
            <Button size="small" onClick={onOpenRegistry} sx={{ ml: 1 }}>
              Register GSTIN
            </Button>
          </AlertBanner>
        </Box>
      )}

      <Paper variant="outlined" sx={{ mb: 2.5 }}>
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
          <Tab label="ITC Summary (#71)" />
          <Tab label="Payable vs Paid (#72)" />
        </Tabs>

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
                </TextField>
              </Grid>
            )}
          </Grid>
        </Box>
      </Paper>

      {tab === 0 && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Sales Taxable
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(gData.totals?.sales_taxable)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Output Tax
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(gData.totals?.output_total_tax)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Input Tax (ITC)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(gData.totals?.itc_total_tax)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Net GST Position
                </Typography>
                <Typography variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5 }}>
                  {fmt(gData.totals?.net_tax)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined">
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>GSTIN &amp; Branch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Sales (#)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Sales Taxable
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Output Tax
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Purchases (#)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Input Tax (ITC)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Net Tax
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!gData.items?.length && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No GSTIN transactions found for the selected filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {(gData.items || []).map((row) => (
                    <TableRow key={row.gstin} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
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
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmt(row.net_tax)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {tab === 1 && (
        <Paper variant="outlined">
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700 }}>{groupBy === 'month' ? 'Month (Period)' : 'Financial Year'}</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Active GSTINs
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Sales Taxable
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Output Tax
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Purchase Taxable
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Input ITC
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Net Tax
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!yData.items?.length && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No transactions recorded yet for FY/monthly roll-up.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {(yData.items || []).map((row) => (
                  <TableRow key={row.month || row.fiscal_year} hover>
                    <TableCell sx={{ fontWeight: 700 }}>
                      {groupBy === 'month' ? `${row.month} (${row.period})` : `FY ${row.fiscal_year}`}
                    </TableCell>
                    <TableCell align="right">{row.active_gstins}</TableCell>
                    <TableCell align="right">{fmt(row.sales_taxable)}</TableCell>
                    <TableCell align="right">{fmt(row.output_total_tax)}</TableCell>
                    <TableCell align="right">{fmt(row.purchase_taxable)}</TableCell>
                    <TableCell align="right">{fmt(row.itc_total_tax)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmt(row.net_tax)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {tab === 2 && (
        <Stack gap={2.5}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Stack direction="row" alignItems="center" gap={0.75}>
                  <LocalShippingOutlinedIcon fontSize="small" color="primary" />
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    Total E-Way Bills
                  </Typography>
                </Stack>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
                  {ewbData.summary?.total ?? 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Active EWBs
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
                  {ewbData.summary?.active ?? 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Expired / Cancelled
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
                  {(ewbData.summary?.expired ?? 0) + (ewbData.summary?.cancelled ?? 0)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Goods Value
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(ewbData.summary?.total_invoice_value)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined">
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                E-Way Bill Register
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>EWB Number</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Document &amp; Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Party &amp; PoS</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Transport / Valid Upto</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Invoice Value
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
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
                  {(ewbData.items || []).map((r) => {
                    const chip = ewbChipStyle(r.status);
                    return (
                      <TableRow key={`${r.name}-${r.e_waybill_number}`} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{r.e_waybill_number || '—'}</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {r.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {r.posting_date} · {r.company_gstin}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{r.party_name || '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {r.place_of_supply || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" display="block">
                            {r.vehicle_no || r.transporter_name || '—'} {r.distance ? `(${r.distance} km)` : ''}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Valid upto: {r.valid_upto || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {fmt(r.invoice_value)}
                        </TableCell>
                        <TableCell>
                          <Chip label={r.status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper variant="outlined">
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                E-Invoice Summary {einvGstin ? `— ${einvGstin}` : ''}
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Invoice</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Party</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>IRN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Value
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>e-Invoice Status</TableCell>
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
                  {einvRows.map((r) => {
                    const chip = einvChipStyle(r.einvoice_status);
                    return (
                      <TableRow key={`${r.company_gstin}-${r.name}`} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{r.name}</TableCell>
                        <TableCell>{r.posting_date}</TableCell>
                        <TableCell>{r.party_name || '—'}</TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>
                            {r.irn || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {fmt(r.invoice_value)}
                        </TableCell>
                        <TableCell>
                          <Chip label={r.einvoice_status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Stack>
      )}

      {tab === 3 && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Gross Liability (Output + RCM)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(liabData.totals?.gross_liability)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Eligible ITC Offset
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(liabData.totals?.eligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Net Tax Payable
                </Typography>
                <Typography variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5 }}>
                  {fmt(liabData.totals?.net_tax_payable)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Paid via Challans (Bal Due: {fmt(liabData.totals?.balance_due)})
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(liabData.totals?.challan_paid)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined">
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Month &amp; GSTIN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Output Tax
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      RCM Cash
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Eligible ITC
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Net Payable
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Challan Paid
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">
                      Balance Due
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>GSTR-3B</TableCell>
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
                  {(liabData.items || []).map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {row.month} ({row.period})
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.gstin} {row.branch_name ? `· ${row.branch_name}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.output_tax)}</TableCell>
                      <TableCell align="right">{fmt(row.rcm_liability)}</TableCell>
                      <TableCell align="right">{fmt(row.eligible_itc)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmt(row.net_tax_payable)}
                      </TableCell>
                      <TableCell align="right">{fmt(row.challan_paid)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: row.balance_due > 0 ? 'error.main' : 'success.main' }}>
                        {fmt(row.balance_due)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={row.gstr3b_status}
                          size="small"
                          color={row.gstr3b_status === 'Filed' ? 'success' : row.gstr3b_status === 'Generated' ? 'info' : 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {tab === 4 && (
        <Stack gap={2.5}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Total Purchase Tax
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(itcData.summary?.total_purchase_tax)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Eligible ITC
                </Typography>
                <Typography variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5 }}>
                  {fmt(itcData.summary?.eligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Blocked ITC (Sec 17(5))
                </Typography>
                <Typography variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5 }}>
                  {fmt(itcData.summary?.ineligible_itc)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  2B Matched ({itcData.summary?.matched_in_2b_count ?? 0} bills)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(itcData.summary?.matched_in_2b_tax)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined">
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                ITC by Classification
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Classification</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Invoices</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Total Tax</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Eligible ITC</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Ineligible ITC</TableCell>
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
                      <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>{fmt(c.eligible_itc)}</TableCell>
                      <TableCell align="right" sx={{ color: c.ineligible_itc > 0 ? 'error.main' : 'text.secondary' }}>{fmt(c.ineligible_itc)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper variant="outlined">
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Monthly ITC Register
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Month &amp; GSTIN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Taxable Value</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Eligible ITC</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Blocked 17(5)</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">RCM ITC</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Deferred ITC</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(itcData.items || []).map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.month} ({row.period})</Typography>
                        <Typography variant="caption" color="text.secondary">{row.gstin}</Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.taxable_value)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main' }}>{fmt(row.eligible_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.ineligible_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.rcm_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.deferred_itc)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Stack>
      )}

      {tab === 5 && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Gross Tax Payable
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(pvpData.totals?.gross_payable)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Settled via ITC + Cash
                </Typography>
                <Typography variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5 }}>
                  {fmt(pvpData.totals?.total_settled)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Pending CPINs (Unpaid)
                </Typography>
                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                  {fmt(pvpData.totals?.pending_cpin_amount)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Balance Shortfall
                </Typography>
                <Typography variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5 }}>
                  {fmt(pvpData.totals?.balance_due)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined">
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Month &amp; GSTIN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Gross Payable</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Paid via ITC</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Cash Payable</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Challan Paid</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Pending CPIN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Balance Due</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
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
                  {(pvpData.items || []).map((row) => (
                    <TableRow key={`${row.gstin}-${row.month}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{row.month} ({row.period})</Typography>
                        <Typography variant="caption" color="text.secondary">{row.gstin}</Typography>
                      </TableCell>
                      <TableCell align="right">{fmt(row.gross_payable)}</TableCell>
                      <TableCell align="right">{fmt(row.paid_via_itc)}</TableCell>
                      <TableCell align="right">{fmt(row.cash_payable)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(row.cash_paid_challans)}</TableCell>
                      <TableCell align="right">{fmt(row.pending_cpin_amount)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: row.balance_due > 0 ? 'error.main' : 'success.main' }}>
                        {fmt(row.balance_due)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={row.payment_status}
                          size="small"
                          color={row.payment_status === 'Settled' ? 'success' : row.payment_status === 'Partially Paid' ? 'warning' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}
    </Box>
  );
}

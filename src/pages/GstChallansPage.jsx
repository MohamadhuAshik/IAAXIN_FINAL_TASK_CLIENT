import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import AddIcon from '@mui/icons-material/Add';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { CHALLAN_PAYMENT_MODES, CHALLAN_REASONS, CHALLAN_STATUSES } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useChallans,
  useCreateChallan,
  useDeleteChallan,
  usePayChallan,
  useUpdateChallan,
} from '../hooks/useChallans.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { formatPeriodShort, getInitialMonth, syncPeriodsForMonth } from '../components/calendar/calendarUtils.js';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

const EMPTY_BREAKUP = {
  igst: { tax: '', interest: '', penalty: '', fee: '', others: '' },
  cgst: { tax: '', interest: '', penalty: '', fee: '', others: '' },
  sgst: { tax: '', interest: '', penalty: '', fee: '', others: '' },
  cess: { tax: '', interest: '', penalty: '', fee: '', others: '' },
};

const HEAD_LABELS = [
  { key: 'igst', label: 'IGST' },
  { key: 'cgst', label: 'CGST' },
  { key: 'sgst', label: 'SGST' },
  { key: 'cess', label: 'Cess' },
];

const MINOR_KEYS = ['tax', 'interest', 'penalty', 'fee', 'others'];

function statusChipStyle(status) {
  if (status === 'Paid') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Generated') return { bgcolor: '#DBEAFE', color: '#1D4ED8' };
  if (status === 'Expired') return { bgcolor: '#FEF3C7', color: '#B45309' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

function sumBreakup(breakup) {
  let total = 0;
  for (const h of HEAD_LABELS) {
    for (const m of MINOR_KEYS) total += Number(breakup[h.key]?.[m]) || 0;
  }
  return Math.round(total * 100) / 100;
}

export function GstChallansPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [gstinFilter, setGstinFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    gstin: '',
    month: getInitialMonth(),
    reason: 'Monthly Payment',
    payment_mode: 'E-Payment',
    bank_name: '',
    cpin: '',
    notes: '',
    breakup: structuredClone(EMPTY_BREAKUP),
  });

  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({
    cin: '',
    paid_on: '',
    payment_mode: 'E-Payment',
    bank_name: '',
    bank_ref_no: '',
  });

  const challansQuery = useChallans({
    gstin: gstinFilter || undefined,
    status: statusFilter || undefined,
    search: search || undefined,
  });

  const createMut = useCreateChallan();
  const payMut = usePayChallan();
  const updateMut = useUpdateChallan();
  const deleteMut = useDeleteChallan();

  const summary = challansQuery.data?.summary || {
    total: 0,
    generated: 0,
    paid: 0,
    expired: 0,
    cancelled: 0,
    total_paid_amount: 0,
    total_pending_amount: 0,
  };
  const rows = challansQuery.data?.items || [];

  const openCreateModal = () => {
    setForm({
      gstin: gstinFilter || gstins[0]?.gstin || '',
      month: getInitialMonth(),
      reason: 'Monthly Payment',
      payment_mode: 'E-Payment',
      bank_name: '',
      cpin: '',
      notes: '',
      breakup: structuredClone(EMPTY_BREAKUP),
    });
    setCreateOpen(true);
  };

  const handleBreakupChange = (major, minor, value) => {
    setForm((prev) => ({
      ...prev,
      breakup: {
        ...prev.breakup,
        [major]: { ...prev.breakup[major], [minor]: value },
      },
    }));
  };

  const handleCreate = async () => {
    setFeedback(null);
    const period = syncPeriodsForMonth(form.month)[0] || undefined;
    try {
      const created = await createMut.mutateAsync({
        gstin: form.gstin,
        period,
        reason: form.reason,
        payment_mode: form.payment_mode,
        bank_name: form.bank_name || undefined,
        cpin: form.cpin || undefined,
        notes: form.notes || undefined,
        breakup: form.breakup,
      });
      setCreateOpen(false);
      setFeedback({
        type: 'success',
        message: `PMT-06 Challan generated! CPIN ${created.cpin} (valid until ${created.cpin_expiry_date}).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to create PMT-06 challan.' });
    }
  };

  const openPayDialog = (row) => {
    setPayForm({
      cin: '',
      paid_on: new Date().toISOString().slice(0, 10),
      payment_mode: row.payment_mode || 'E-Payment',
      bank_name: row.bank_name || '',
      bank_ref_no: '',
    });
    setPayModal(row);
  };

  const handlePaySubmit = async () => {
    if (!payModal) return;
    setFeedback(null);
    try {
      const paid = await payMut.mutateAsync({ challanId: payModal.challan_id, ...payForm });
      setPayModal(null);
      setFeedback({
        type: 'success',
        message: `CPIN ${paid.cpin} marked Paid! CIN ${paid.cin} recorded on ${paid.paid_on}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to record CIN payment.' });
    }
  };

  const handleCancel = async (row) => {
    setFeedback(null);
    try {
      await updateMut.mutateAsync({ challanId: row.challan_id, status: 'Cancelled' });
      setFeedback({ type: 'info', message: `Challan CPIN ${row.cpin} cancelled.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Could not cancel challan.' });
    }
  };

  const handleDelete = async (row) => {
    setFeedback(null);
    try {
      await deleteMut.mutateAsync(row.challan_id);
      setFeedback({ type: 'info', message: `Challan CPIN ${row.cpin} deleted.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Could not delete challan.' });
    }
  };

  const liveTotal = sumBreakup(form.breakup);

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
            <AccountBalanceOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">GST Challans (PMT-06)</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Generate GST PMT-06 challans (CPIN), track 15-day validity, and record bank payments (CPIN &rarr; CIN).
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateModal} disabled={!gstins.length}>
          Generate PMT-06 Challan
        </Button>
      </Stack>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner severity={feedback.type === 'error' ? 'error' : feedback.type === 'info' ? 'info' : 'success'}>
            {feedback.message}
          </AlertBanner>
        </Box>
      )}

      {!gstins.length && !gstinsQuery.isLoading && (
        <AlertBanner severity="warning">
          Register at least one active GSTIN before generating PMT-06 challans.{' '}
          <Button size="small" onClick={onOpenRegistry} sx={{ ml: 1 }}>
            Register GSTIN
          </Button>
        </AlertBanner>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <ReceiptLongOutlinedIcon fontSize="small" color="primary" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Active Unpaid (CPIN)
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.generated}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Pending: {fmt(summary.total_pending_amount)}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F0FDF4', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <CheckCircleOutlinedIcon fontSize="small" color="success" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Paid Challans (CIN)
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.paid}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Cash Paid: {fmt(summary.total_paid_amount)}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <WarningAmberRoundedIcon fontSize="small" sx={{ color: '#B45309' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Expired Unpaid
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.expired}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Total Challans
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.total}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Cancelled: {summary.cancelled}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              size="small"
              label="Search CPIN, CIN, GSTIN, Bank..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
              value={gstinFilter}
              onChange={(e) => setGstinFilter(e.target.value)}
            >
              <MenuItem value="">All GSTINs</MenuItem>
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} — {g.branch_name || g.state}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Challan Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {CHALLAN_STATUSES.map((st) => (
                <MenuItem key={st} value={st}>
                  {st}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      <Paper variant="outlined">
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                <TableCell sx={{ fontWeight: 700 }}>CPIN / CIN</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>GSTIN &amp; Period</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Reason / Mode</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Tax Breakup</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Total Amount
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status &amp; Validity</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No PMT-06 challans created yet. Click &ldquo;Generate PMT-06 Challan&rdquo; to create a CPIN.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const chip = statusChipStyle(row.status);
                return (
                  <TableRow key={row.challan_id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        CPIN: {row.cpin}
                      </Typography>
                      <Typography variant="caption" color={row.cin ? 'success.main' : 'text.secondary'} display="block">
                        {row.cin ? `CIN: ${row.cin}` : 'Unpaid (awaiting CIN)'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.gstin}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.period ? formatPeriodShort(row.period) : 'General'} {row.branch_name ? `· ${row.branch_name}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.reason}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.payment_mode} {row.bank_name ? `(${row.bank_name})` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" display="block">
                        IGST: {fmt(row.breakup?.igst?.total)} | CGST: {fmt(row.breakup?.cgst?.total)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        SGST: {fmt(row.breakup?.sgst?.total)} | Cess: {fmt(row.breakup?.cess?.total)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700}>
                        {fmt(row.total_amount)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={row.status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                        {row.status === 'Paid'
                          ? `Paid ${row.paid_on}`
                          : `Exp ${row.cpin_expiry_date}`}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" justifyContent="flex-end" alignItems="center" gap={0.5}>
                        {row.status === 'Generated' && (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<PaymentsOutlinedIcon />}
                              onClick={() => openPayDialog(row)}
                            >
                              Record CIN
                            </Button>
                            <Tooltip title="Cancel Challan">
                              <IconButton size="small" onClick={() => handleCancel(row)}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        {row.status !== 'Paid' && (
                          <Tooltip title="Delete Challan">
                            <IconButton size="small" color="error" onClick={() => handleDelete(row)}>
                              <DeleteOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Generate PMT-06 GST Challan (CPIN)</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.25 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="GSTIN"
                value={form.gstin}
                onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value }))}
              >
                {gstins.map((g) => (
                  <MenuItem key={g.gstin} value={g.gstin}>
                    {g.gstin} — {g.branch_name || g.state}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                type="month"
                fullWidth
                size="small"
                label="Tax Period"
                value={form.month}
                onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Reason"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              >
                {CHALLAN_REASONS.map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Payment Mode"
                value={form.payment_mode}
                onChange={(e) => setForm((p) => ({ ...p, payment_mode: e.target.value }))}
              >
                {CHALLAN_PAYMENT_MODES.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Bank Name (optional)"
                value={form.bank_name}
                onChange={(e) => setForm((p) => ({ ...p, bank_name: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="CPIN (auto if blank)"
                placeholder="14-digit portal CPIN"
                value={form.cpin}
                onChange={(e) => setForm((p) => ({ ...p, cpin: e.target.value.toUpperCase() }))}
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 1, mb: 1 }}>
                Major / Minor Tax Head Breakup (INR)
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                      <TableCell sx={{ fontWeight: 700 }}>Head</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Tax</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Interest</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Penalty</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Fee</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Others</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {HEAD_LABELS.map((h) => (
                      <TableRow key={h.key}>
                        <TableCell sx={{ fontWeight: 700 }}>{h.label}</TableCell>
                        {MINOR_KEYS.map((m) => (
                          <TableCell key={m} sx={{ p: 0.75 }}>
                            <TextField
                              type="number"
                              size="small"
                              placeholder="0"
                              value={form.breakup[h.key][m]}
                              onChange={(e) => handleBreakupChange(h.key, m, e.target.value)}
                              slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mt: 1.25 }}>
                Total Challan Amount: {fmt(liveTotal)}
              </Typography>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Notes / Reference"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={createMut.isPending || liveTotal <= 0} onClick={handleCreate}>
            Generate CPIN Challan
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(payModal)} onClose={() => setPayModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Record Bank Payment (CPIN &rarr; CIN)</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            CPIN: <strong>{payModal?.cpin}</strong> &nbsp;|&nbsp; Amount: <strong>{fmt(payModal?.total_amount)}</strong>
          </Typography>
          <Stack gap={2}>
            <TextField
              fullWidth
              size="small"
              label="CIN (Challan Identification Number)"
              placeholder="e.g., HDFC2612230098712"
              value={payForm.cin}
              onChange={(e) => setPayForm((p) => ({ ...p, cin: e.target.value.toUpperCase() }))}
            />
            <TextField
              type="date"
              fullWidth
              size="small"
              label="Payment Date"
              value={payForm.paid_on}
              onChange={(e) => setPayForm((p) => ({ ...p, paid_on: e.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              fullWidth
              size="small"
              label="Bank Name"
              value={payForm.bank_name}
              onChange={(e) => setPayForm((p) => ({ ...p, bank_name: e.target.value }))}
            />
            <TextField
              fullWidth
              size="small"
              label="UTR / Bank Reference No."
              value={payForm.bank_ref_no}
              onChange={(e) => setPayForm((p) => ({ ...p, bank_ref_no: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPayModal(null)}>Cancel</Button>
          <Button variant="contained" color="success" disabled={payMut.isPending || !payForm.cin.trim()} onClick={handlePaySubmit}>
            Mark Challan Paid
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

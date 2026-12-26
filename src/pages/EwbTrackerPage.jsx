import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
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
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CloudSyncOutlinedIcon from '@mui/icons-material/CloudSyncOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useEwbTracker,
  useRunEwbStatusSync,
  useSyncEWaybill,
  useSyncEwbByDate,
} from '../hooks/useDocuments.js';
import { EwbHistoryDialog } from '../components/documents/EwbHistoryDialog.jsx';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

const TRACKER_STATUS_OPTIONS = [
  'Active',
  'Expiring Soon',
  'Expired',
  'Cancelled',
  'Extendable',
  'Portal Only',
];

const STATE_PILL = {
  Active: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  'Expiring Soon': { bg: '#FFFBEB', color: '#B45309', border: '#FCD34D' },
  Expired: { bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' },
  Cancelled: { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' },
};

function KpiCard({ label, value, caption, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.75,
        borderRadius: 2.5,
        bgcolor: bg,
        borderColor: 'rgba(15, 23, 42, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.25,
      }}
    >
      <Box>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          {label}
        </Typography>
        <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25 }}>
          {value}
        </Typography>
        {caption && (
          <Typography variant="caption" color="text.secondary">
            {caption}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 2,
          bgcolor: iconBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
    </Paper>
  );
}

export function EwbTrackerPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [companyGstin, setCompanyGstin] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [syncDate, setSyncDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [historyEwb, setHistoryEwb] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const gstinQuery = useGstins();
  const gstins = Array.isArray(gstinQuery.data?.items)
    ? gstinQuery.data.items
    : Array.isArray(gstinQuery.data)
      ? gstinQuery.data
      : [];

  const trackerQuery = useEwbTracker({
    search: search.trim() || undefined,
    status: status || undefined,
    company_gstin: companyGstin || undefined,
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
  });

  const syncSingleMut = useSyncEWaybill();
  const syncByDateMut = useSyncEwbByDate();
  const statusSyncMut = useRunEwbStatusSync();

  const summary = trackerQuery.data?.summary || {
    total: 0,
    active: 0,
    expiring_soon: 0,
    expired: 0,
    cancelled: 0,
    portal_only: 0,
    last_synced_at: null,
  };
  const items = trackerQuery.data?.items || [];
  const totalPages = Math.max(1, Math.ceil(items.length / rowsPerPage));
  const safePage = Math.min(page, totalPages - 1);
  const paged = items.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);

  const handleSyncByDate = async () => {
    setFeedback(null);
    try {
      const res = await syncByDateMut.mutateAsync({
        date: syncDate,
        ...(companyGstin ? { company_gstin: companyGstin } : {}),
      });
      setFeedback({
        type: 'success',
        title: 'Portal Date Sync Completed',
        message: `Date ${res.date}: fetched ${res.total_fetched} e-Waybill(s) from NIC (${res.matched_local} local, ${res.portal_only} portal-only).`,
      });
    } catch (e) {
      setFeedback({ type: 'error', title: e.code || 'Date Sync Failed', code: e.code, message: e.message });
    }
  };

  const handleStatusSyncAll = async () => {
    setFeedback(null);
    try {
      const res = await statusSyncMut.mutateAsync({ date: syncDate, sync_by_date: true });
      const r0 = res.results?.[0];
      setFeedback({
        type: 'success',
        title: 'Nightly / Full Status Sync Completed',
        message: `Synced ${res.total_synced} active e-Waybill(s) via GetEwayBill, fetched ${res.total_portal_fetched} by date, detected ${res.external_cancellations} portal cancellation(s).${r0?.errors?.length ? ` (${r0.errors.length} error(s))` : ''}`,
      });
    } catch (e) {
      setFeedback({ type: 'error', title: e.code || 'Status Sync Failed', code: e.code, message: e.message });
    }
  };

  const handleSingleRowSync = async (row) => {
    setFeedback(null);
    try {
      const res = await syncSingleMut.mutateAsync({
        docType: row.doc_type,
        name: row.name,
        ewaybill: row.ewaybill,
      });
      setFeedback({
        type: res.external_cancel_detected ? 'warning' : 'success',
        title: res.external_cancel_detected ? 'Portal Cancellation Detected' : 'e-Waybill Synced',
        message: `e-Waybill ${res.ewaybill}: Portal status ${res.portal_status}${res.valid_upto ? ` · Valid upto ${res.valid_upto}` : ''}.`,
      });
    } catch (e) {
      setFeedback({ type: 'error', title: e.code || 'Sync Failed', code: e.code, message: e.message });
    }
  };

  return (
    <Stack spacing={2.25}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1.5 }}>
        <Box>
          <Typography variant="h5" fontWeight={800}>
            e-Waybill Tracker &amp; History
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Monitor active, expiring, cancelled, and portal-fetched e-Waybills with live NIC GetEwayBill &amp; GetEwayBillsByDate sync.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            size="small"
            type="date"
            label="NIC Date"
            InputLabelProps={{ shrink: true }}
            value={syncDate}
            onChange={(e) => setSyncDate(e.target.value)}
            sx={{ width: 155 }}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<SyncOutlinedIcon />}
            disabled={syncByDateMut.isPending}
            onClick={handleSyncByDate}
            sx={{ height: 40 }}
          >
            {syncByDateMut.isPending ? 'Fetching...' : 'Sync by Date'}
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<CloudSyncOutlinedIcon />}
            disabled={statusSyncMut.isPending}
            onClick={handleStatusSyncAll}
            sx={{ height: 40 }}
          >
            {statusSyncMut.isPending ? 'Syncing All...' : 'Sync All Statuses'}
          </Button>
        </Box>
      </Box>

      {feedback && (
        <AlertBanner
          type={feedback.type}
          title={feedback.title}
          code={feedback.code}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            label="Total Tracked"
            value={summary.total}
            caption={summary.last_synced_at ? `Last sync ${summary.last_synced_at.slice(0, 10)}` : 'Never synced'}
            bg="#F5F3FF"
            iconBg="#EDE9FE"
            icon={<LocalShippingOutlinedIcon sx={{ color: '#5B21B6', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            label="Active"
            value={summary.active}
            bg="#ECFDF5"
            iconBg="#D1FAE5"
            icon={<CheckCircleOutlinedIcon sx={{ color: '#047857', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <KpiCard
            label="Expiring (±8h)"
            value={summary.expiring_soon}
            bg="#FFFBEB"
            iconBg="#FEF3C7"
            icon={<WarningAmberOutlinedIcon sx={{ color: '#B45309', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 6, md: 2.4 }}>
          <KpiCard
            label="Expired / Cancelled"
            value={summary.expired + summary.cancelled}
            caption={`${summary.expired} expired · ${summary.cancelled} cancelled`}
            bg="#FEF2F2"
            iconBg="#FEE2E2"
            icon={<CancelOutlinedIcon sx={{ color: '#B91C1C', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <KpiCard
            label="Portal-Only"
            value={summary.portal_only}
            caption="From GetEwayBillsByDate"
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<PublicOutlinedIcon sx={{ color: '#1D4ED8', fontSize: 20 }} />}
          />
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2.5 }}>
        <Grid container spacing={1.25} alignItems="center">
          <Grid size={{ xs: 12, sm: 4, md: 3.5 }}>
            <TextField
              fullWidth
              size="small"
              label="Search EWB, Invoice, Party, Vehicle"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(0); }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {TRACKER_STATUS_OPTIONS.map((st) => (
                <MenuItem key={st} value={st}>
                  {st}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
              value={companyGstin}
              onChange={(e) => { setCompanyGstin(e.target.value); setPage(0); }}
            >
              <MenuItem value="">All GSTINs</MenuItem>
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 6, md: 1.75 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="From Date"
              InputLabelProps={{ shrink: true }}
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(0); }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 6, md: 1.75 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="To Date"
              InputLabelProps={{ shrink: true }}
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(0); }}
            />
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5 }}>
        {trackerQuery.isLoading ? (
          <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell>e-Waybill No</TableCell>
                  <TableCell>Document</TableCell>
                  <TableCell>Company GSTIN / Party</TableCell>
                  <TableCell>Vehicle / Transporter</TableCell>
                  <TableCell align="right">Value</TableCell>
                  <TableCell>Validity &amp; Status</TableCell>
                  <TableCell>Last Synced</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No e-Waybills match the selected filters.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.map((row) => {
                    const pill = STATE_PILL[row.validity_state] || STATE_PILL.Active;
                    return (
                      <TableRow key={row.ewaybill} hover>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                              {row.ewaybill}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                              <Chip
                                size="small"
                                label={row.portal_status || 'ACT'}
                                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
                              />
                              {row.source === 'portal_only' && (
                                <Chip
                                  size="small"
                                  label="Portal Only"
                                  color="info"
                                  variant="outlined"
                                  sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
                                />
                              )}
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {row.name || row.doc_no || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.doc_date || row.posting_date || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace', display: 'block', fontWeight: 600 }}>
                            {row.company_gstin || row.gen_gstin || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.party_name || 'Counterparty / Portal'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                            {row.vehicle_no || '—'}
                          </Typography>
                          {row.transporter_id && (
                            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                              {row.transporter_id}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {fmt(row.base_grand_total)}
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Chip
                              size="small"
                              icon={row.validity_state === 'Expiring Soon' ? <ScheduleOutlinedIcon /> : undefined}
                              label={`${row.validity_state}${row.hours_remaining !== null && !row.is_cancelled ? ` (${row.hours_remaining}h)` : ''}`}
                              sx={{
                                bgcolor: pill.bg,
                                color: pill.color,
                                border: `1px solid ${pill.border}`,
                                fontWeight: 700,
                                height: 22,
                                width: 'fit-content',
                              }}
                            />
                            {row.valid_upto && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                {String(row.valid_upto).replace('T', ' ').slice(0, 16)}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace', display: 'block' }}>
                            {row.last_synced_at ? String(row.last_synced_at).replace('T', ' ').slice(0, 19) : 'Not synced'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.history_count || 0} log event(s)
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'inline-flex', gap: 0.25 }}>
                            {row.source === 'local' && row.doc_type !== 'portal_ewaybill' && (
                              <Tooltip title="Sync live status from NIC">
                                <span>
                                  <IconButton
                                    size="small"
                                    disabled={syncSingleMut.isPending}
                                    onClick={() => handleSingleRowSync(row)}
                                  >
                                    <SyncOutlinedIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            )}
                            <Tooltip title="View Timeline & History">
                              <IconButton size="small" color="primary" onClick={() => setHistoryEwb(row.ewaybill)}>
                                <HistoryOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={items.length}
              page={safePage}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
            />
          </>
        )}
      </TableContainer>

      {historyEwb && (
        <EwbHistoryDialog
          open={Boolean(historyEwb)}
          ewbNo={historyEwb}
          onClose={() => setHistoryEwb(null)}
          onSynced={() => trackerQuery.refetch()}
        />
      )}
    </Stack>
  );
}

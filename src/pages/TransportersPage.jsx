import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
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
import AddIcon from '@mui/icons-material/Add';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import { INDIAN_STATE_MAP, TRANSPORT_MODE_OPTIONS } from '../constants/gstOptions.js';
import {
  useDeleteTransporter,
  useLookupTransporter,
  useSaveTransporter,
  useTransporters,
} from '../hooks/useTransporters.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';

const STATE_NAMES = Object.keys(INDIAN_STATE_MAP);

function KpiCard({ label, value, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2.5,
        bgcolor: bg,
        borderColor: 'rgba(15, 23, 42, 0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 38,
          height: 38,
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
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600} noWrap sx={{ display: 'block' }}>
          {label}
        </Typography>
        <Typography sx={{ fontSize: '1.3rem', fontWeight: 700, lineHeight: 1.2, color: 'text.primary' }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

function TransporterDialog({ open, initial = null, onClose, onSave, isSaving }) {
  const [form, setForm] = useState(() => ({
    transporter_id: initial?.transporter_id || '',
    transporter_name: initial?.transporter_name || '',
    legal_name: initial?.legal_name || '',
    trade_name: initial?.trade_name || '',
    state: initial?.state || '',
    address: initial?.address || '',
    phone: initial?.phone || '',
    default_mode: initial?.default_mode || 'Road',
    default_vehicle_no: initial?.default_vehicle_no || '',
    is_active: initial?.is_active !== undefined ? Boolean(initial.is_active) : true,
    portal_status: initial?.portal_status || null,
    portal_synced_at: initial?.portal_synced_at || null,
  }));
  const [error, setError] = useState(null);
  const [lookupMsg, setLookupMsg] = useState(null);
  const lookupMut = useLookupTransporter();

  const isEdit = Boolean(initial?.transporter_id);
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handlePortalLookup = async () => {
    const trn = form.transporter_id.trim().toUpperCase();
    if (!trn) return;
    setError(null);
    setLookupMsg(null);
    try {
      const info = await lookupMut.mutateAsync({ trnNo: trn, save: false });
      setForm((prev) => ({
        ...prev,
        transporter_id: info.transporter_id || trn,
        transporter_name: prev.transporter_name || info.transporter_name || info.legal_name || '',
        legal_name: info.legal_name || prev.legal_name,
        trade_name: info.trade_name || prev.trade_name,
        state: info.state || prev.state,
        address: info.address || prev.address,
        portal_status: info.portal_status || 'Active',
        portal_synced_at: info.portal_synced_at || new Date().toISOString(),
      }));
      setLookupMsg(`Verified from NIC Portal: ${info.legal_name || info.transporter_name || trn}`);
    } catch (e) {
      setError(e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {isEdit ? `Edit Transporter (${initial.transporter_id})` : 'Add Transporter'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.75}>
            {error && (
              <AlertBanner
                type="error"
                title={error.code || 'Validation Error'}
                code={error.code}
                message={error.message}
                onDismiss={() => setError(null)}
              />
            )}
            {lookupMsg && (
              <AlertBanner
                type="success"
                title="NIC Portal Lookup Succeeded"
                message={lookupMsg}
                onDismiss={() => setLookupMsg(null)}
              />
            )}

            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <TextField
                fullWidth
                required
                size="small"
                label="Transporter ID (15-char GSTIN / TRN)"
                value={form.transporter_id}
                disabled={isEdit}
                onChange={(e) => set('transporter_id', e.target.value.toUpperCase())}
                placeholder="e.g. 06JKLMN0123Q1Z5"
                inputProps={{ maxLength: 15, style: { fontFamily: 'monospace' } }}
              />
              <Button
                variant="outlined"
                startIcon={<SyncOutlinedIcon />}
                disabled={!form.transporter_id.trim() || lookupMut.isPending}
                onClick={handlePortalLookup}
                sx={{ whiteSpace: 'nowrap', height: 40, flexShrink: 0 }}
              >
                {lookupMut.isPending ? 'Fetching...' : 'Fetch Portal'}
              </Button>
            </Box>

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Display Name *"
                  required
                  value={form.transporter_name}
                  onChange={(e) => set('transporter_name', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Legal Name"
                  value={form.legal_name}
                  onChange={(e) => set('legal_name', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Trade Name"
                  value={form.trade_name}
                  onChange={(e) => set('trade_name', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="State"
                  value={form.state}
                  onChange={(e) => set('state', e.target.value)}
                >
                  <MenuItem value="">Auto from ID</MenuItem>
                  {STATE_NAMES.map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Default Mode"
                  value={form.default_mode}
                  onChange={(e) => set('default_mode', e.target.value)}
                >
                  {TRANSPORT_MODE_OPTIONS.map((m) => (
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
                  label="Default Vehicle No"
                  value={form.default_vehicle_no}
                  onChange={(e) => set('default_vehicle_no', e.target.value.toUpperCase())}
                  placeholder="TN47AB1234"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Address"
                  value={form.address}
                  onChange={(e) => set('address', e.target.value)}
                />
              </Grid>
            </Grid>

            <FormControlLabel
              control={
                <Switch
                  checked={form.is_active}
                  onChange={(e) => set('is_active', e.target.checked)}
                />
              }
              label="Active transporter (shown in invoice & Part-B dropdowns)"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSaving || !form.transporter_id.trim()}>
            {isSaving ? 'Saving...' : 'Save Transporter'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export function TransportersPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const listQuery = useTransporters({
    ...(activeFilter !== '' ? { active: activeFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });
  const saveMut = useSaveTransporter();
  const deleteMut = useDeleteTransporter();
  const lookupMut = useLookupTransporter();

  const items = Array.isArray(listQuery.data) ? listQuery.data : [];
  const pagination = usePagination(items);
  const activeCount = items.filter((t) => t.is_active !== false).length;
  const verifiedCount = items.filter((t) => Boolean(t.portal_synced_at)).length;

  const handleSave = async (payload) => {
    const saved = await saveMut.mutateAsync(payload);
    setFeedback({
      type: 'success',
      title: 'Transporter Saved',
      message: `${saved.transporter_name || saved.transporter_id} (${saved.transporter_id}) saved.`,
    });
  };

  const handleRefreshPortal = async (t) => {
    setFeedback(null);
    try {
      const updated = await lookupMut.mutateAsync({ trnNo: t.transporter_id, save: true });
      setFeedback({
        type: 'success',
        title: 'Synced from NIC Portal',
        message: `Updated ${updated.transporter_name || updated.transporter_id} from GetTransporterDetails.`,
      });
    } catch (e) {
      setFeedback({
        type: 'error',
        title: e.code || 'Portal Lookup Failed',
        code: e.code,
        message: e.message,
      });
    }
  };

  const handleDelete = async (t) => {
    setFeedback(null);
    try {
      await deleteMut.mutateAsync(t.transporter_id);
      setFeedback({
        type: 'info',
        title: 'Transporter Deleted',
        message: `Removed ${t.transporter_id}.`,
      });
    } catch (e) {
      setFeedback({
        type: 'error',
        title: e.code || 'Delete Failed',
        code: e.code,
        message: e.message,
      });
    }
  };

  return (
    <Stack spacing={2.25}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          width: '100%',
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                bgcolor: 'primary.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LocalShippingOutlinedIcon sx={{ color: 'primary.main', fontSize: 19 }} />
            </Box>
            <Typography variant="h4" fontWeight={700}>
              Transporters & Vehicle Masters
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Manage reusable GST Transporter IDs, lookup details from the NIC portal (GetTransporterDetails), and auto-fill invoices & Part-B updates.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
            onClick={() => listQuery.refetch()}
            disabled={listQuery.isFetching}
            sx={{ height: 32, px: 1.4, fontSize: '0.78rem' }}
          >
            Refresh
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            sx={{ height: 32, px: 1.6, fontSize: '0.78rem', fontWeight: 600 }}
          >
            Add Transporter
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

      <Grid container spacing={1.75}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Total Transporters"
            value={items.length}
            bg="#F5F3FF"
            iconBg="#EDE9FE"
            icon={<LocalShippingOutlinedIcon sx={{ color: '#5B21B6', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Active"
            value={activeCount}
            bg="#F0FDF4"
            iconBg="#DCFCE7"
            icon={<CheckCircleOutlinedIcon sx={{ color: '#15803D', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            label="Portal Verified"
            value={verifiedCount}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<VerifiedOutlinedIcon sx={{ color: '#1D4ED8', fontSize: 20 }} />}
          />
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#FFFFFF', overflow: 'hidden' }}>
        <Box
          sx={{
            p: 1.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: '#FCFCFD',
            display: 'flex',
            gap: 1.25,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            placeholder="Search transporter ID, name, state, vehicle no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: '1 1 260px' }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            size="small"
            label="Status"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
            sx={{ width: 150 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Active Only</MenuItem>
            <MenuItem value="false">Inactive Only</MenuItem>
          </TextField>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC', '& th': { py: 1.35, fontWeight: 700, whiteSpace: 'nowrap' } }}>
                <TableCell>Transporter ID (GSTIN / TRN)</TableCell>
                <TableCell>Name & Legal Details</TableCell>
                <TableCell>State</TableCell>
                <TableCell>Default Transport</TableCell>
                <TableCell>Portal Verification</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <LocalShippingOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                      {listQuery.isLoading
                        ? 'Loading transporters...'
                        : 'No transporters saved yet. Click "Add Transporter" or verify a Transporter ID via NIC Portal.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                pagination.pagedItems.map((t) => (
                  <TableRow key={t.transporter_id} hover sx={{ '& td': { py: 1.2 } }}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {t.transporter_id}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {t.transporter_name || '—'}
                      </Typography>
                      {(t.legal_name || t.address) && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          {[t.legal_name, t.address].filter(Boolean).join(' · ')}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {t.state ? `${t.state} (${t.state_number || ''})` : t.state_number || '—'}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2">
                        {t.default_mode || 'Road'}
                        {t.default_vehicle_no ? ` · ${t.default_vehicle_no}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {t.portal_synced_at ? (
                        <Chip size="small" color="info" variant="outlined" label={t.portal_status || 'Verified'} />
                      ) : (
                        <Chip size="small" variant="outlined" label="Manual Entry" />
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Chip
                        size="small"
                        color={t.is_active !== false ? 'success' : 'default'}
                        label={t.is_active !== false ? 'Active' : 'Inactive'}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Sync from NIC Portal (GetTransporterDetails)">
                        <IconButton
                          size="small"
                          color="info"
                          disabled={lookupMut.isPending}
                          onClick={() => handleRefreshPortal(t)}
                        >
                          <SyncOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Transporter">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setEditing(t);
                            setDialogOpen(true);
                          }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Transporter">
                        <IconButton
                          size="small"
                          color="error"
                          disabled={deleteMut.isPending}
                          onClick={() => handleDelete(t)}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <SmartPagination pagination={pagination} />
      </Paper>

      {dialogOpen && (
        <TransporterDialog
          key={editing?.transporter_id || 'new-transporter'}
          open={dialogOpen}
          initial={editing}
          onClose={() => setDialogOpen(false)}
          onSave={handleSave}
          isSaving={saveMut.isPending}
        />
      )}
    </Stack>
  );
}

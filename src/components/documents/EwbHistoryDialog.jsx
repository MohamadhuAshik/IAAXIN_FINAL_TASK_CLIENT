import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { useEwbHistory, useSyncEWaybill } from '../../hooks/useDocuments.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

const STATE_CHIP = {
  Active: { bg: '#ECFDF5', color: '#047857' },
  'Expiring Soon': { bg: '#FFFBEB', color: '#B45309' },
  Expired: { bg: '#FEF2F2', color: '#B91C1C' },
  Cancelled: { bg: '#F1F5F9', color: '#475569' },
};

const EVENT_COLORS = {
  Generated: '#2563EB',
  'Generated (Direct NIC)': '#2563EB',
  'Generated (by IRN)': '#2563EB',
  'Vehicle Updated (Part-B)': '#7C3AED',
  'Transporter Updated': '#0891B2',
  'Validity Extended': '#D97706',
  Cancelled: '#DC2626',
  'Cancelled on Portal': '#DC2626',
  'Portal Synced': '#059669',
  'Date Sync': '#059669',
};

export function EwbHistoryDialog({ open, ewbNo, onClose, onSynced }) {
  const historyQuery = useEwbHistory(open ? ewbNo : null);
  const syncMut = useSyncEWaybill();

  const data = historyQuery.data;
  const val = data?.validity;
  const doc = data?.document;
  const log = data?.log;
  const timeline = data?.timeline || [];
  const pill = STATE_CHIP[val?.validity_state] || STATE_CHIP.Active;

  const handleSync = async () => {
    if (!doc?.doc_type || !doc?.name) return;
    const res = await syncMut.mutateAsync({
      docType: doc.doc_type,
      name: doc.name,
      ewaybill: ewbNo,
    });
    await historyQuery.refetch();
    onSynced?.(res);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryOutlinedIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            e-Waybill Status &amp; History
          </Typography>
          <Chip label={ewbNo || ''} size="small" sx={{ fontFamily: 'monospace', fontWeight: 700 }} />
        </Box>
        {val?.validity_state && (
          <Chip
            size="small"
            label={`${val.validity_state}${val.hours_remaining !== null ? ` (${val.hours_remaining}h)` : ''}`}
            sx={{ bgcolor: pill.bg, color: pill.color, fontWeight: 700 }}
          />
        )}
      </DialogTitle>

      <DialogContent dividers>
        {historyQuery.isLoading ? (
          <Box sx={{ py: 5, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress size={28} />
          </Box>
        ) : historyQuery.error ? (
          <AlertBanner
            type="error"
            title={historyQuery.error.code || 'History Error'}
            code={historyQuery.error.code}
            message={historyQuery.error.message}
          />
        ) : (
          <Stack spacing={2}>
            {syncMut.error && (
              <AlertBanner
                type="error"
                title={syncMut.error.code || 'Portal Sync Failed'}
                code={syncMut.error.code}
                message={syncMut.error.message}
              />
            )}

            <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, bgcolor: '#F8FAFC' }}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary">Document</Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {doc?.name || log?.doc_no || 'Portal EWB'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary">Company GSTIN</Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                    {doc?.company_gstin || log?.gen_gstin || '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary">Portal Status</Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {log?.portal_status || (val?.validity_state === 'Cancelled' ? 'CNL' : 'ACT')}
                    {Number(log?.extended_times) > 0 ? ` · Extended ${log.extended_times}x` : ''}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" color="text.secondary">Invoice Value</Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {fmt(doc?.base_grand_total ?? log?.tot_inv_val ?? 0)}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 4 }}>
                  <Typography variant="caption" color="text.secondary">Vehicle / Mode</Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {doc?.transport?.vehicle_no || log?.portal_vehicle_no || '—'}
                    {doc?.transport?.mode_of_transport ? ` (${doc.transport.mode_of_transport})` : ''}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 4 }}>
                  <Typography variant="caption" color="text.secondary">Valid Upto</Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {val?.valid_upto || log?.valid_upto || '—'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Typography variant="caption" color="text.secondary">Last Portal Sync</Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {log?.last_synced_at || 'Not synced yet'}
                  </Typography>
                </Grid>
              </Grid>
            </Paper>

            <Divider />

            <Typography variant="subtitle2" fontWeight={700}>
              Event Timeline ({timeline.length})
            </Typography>

            {timeline.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No portal or Part-B events recorded yet. Click Sync Portal Status to fetch live history from NIC.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {timeline.map((ev, idx) => {
                  const accent = EVENT_COLORS[ev.event_type] || '#475569';
                  return (
                    <Paper
                      key={`${ev.event_type}-${ev.timestamp}-${idx}`}
                      variant="outlined"
                      sx={{
                        p: 1.25,
                        borderRadius: 2,
                        borderLeft: `4px solid ${accent}`,
                        bgcolor: '#FFFFFF',
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            size="small"
                            label={ev.event_type}
                            sx={{ bgcolor: `${accent}14`, color: accent, fontWeight: 700, fontSize: '0.72rem' }}
                          />
                          <Typography variant="body2" fontWeight={600}>
                            {ev.summary}
                          </Typography>
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {ev.timestamp ? String(ev.timestamp).replace('T', ' ').slice(0, 19) : '—'}
                        </Typography>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5, justifyContent: 'space-between' }}>
        <Box>
          {doc?.doc_type && doc?.name && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<SyncOutlinedIcon fontSize="small" />}
              disabled={syncMut.isPending}
              onClick={handleSync}
            >
              {syncMut.isPending ? 'Syncing NIC...' : 'Sync Portal Status'}
            </Button>
          )}
        </Box>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReplayIcon from '@mui/icons-material/Replay';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import { DOC_TYPE_OPTIONS } from '../../constants/gstOptions.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { useBulkJob, useBulkJobs, useRetryBulkJob } from '../../hooks/useDocuments.js';

const DOC_TYPE_LABELS = Object.fromEntries(DOC_TYPE_OPTIONS.map((o) => [o.value, o.label]));

const ITEM_STATUS_STYLE = {
  Succeeded: { bgcolor: '#DCFCE7', color: '#15803D', borderColor: '#BBF7D0' },
  Generated: { bgcolor: '#DCFCE7', color: '#15803D', borderColor: '#BBF7D0' },
  Failed: { bgcolor: '#FFE4E6', color: '#BE123C', borderColor: '#FECDD3' },
  'Auto-Retry': { bgcolor: '#FEF3C7', color: '#B45309', borderColor: '#FDE68A' },
  Running: { bgcolor: '#E0F2FE', color: '#0369A1', borderColor: '#BAE6FD' },
  Pending: { bgcolor: '#F1F5F9', color: '#475569', borderColor: '#E2E8F0' },
  Queued: { bgcolor: '#F1F5F9', color: '#475569', borderColor: '#E2E8F0' },
  Skipped: { bgcolor: '#F1F5F9', color: '#64748B', borderColor: '#E2E8F0' },
};

function ItemStatusChip({ status }) {
  const s = ITEM_STATUS_STYLE[status] || ITEM_STATUS_STYLE.Pending;
  const icon =
    status === 'Succeeded' || status === 'Generated' ? (
      <CheckCircleOutlinedIcon />
    ) : status === 'Failed' ? (
      <CancelOutlinedIcon />
    ) : (
      <ScheduleOutlinedIcon />
    );

  return (
    <Chip
      size="small"
      variant="outlined"
      icon={icon}
      label={status}
      sx={{
        borderRadius: 999,
        fontWeight: 600,
        fontSize: '0.72rem',
        height: 24,
        bgcolor: s.bgcolor,
        color: s.color,
        borderColor: s.borderColor,
        '& .MuiChip-icon': { color: s.color, fontSize: 14, ml: 0.65, mr: -0.25 },
      }}
    />
  );
}

export function BulkEInvoiceDialog({ open, initialJob = null, onClose }) {
  const [selectedJobId, setSelectedJobId] = useState(() => initialJob?.job_id || null);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const jobsQuery = useBulkJobs({}, open);
  const jobsList = Array.isArray(jobsQuery.data) ? jobsQuery.data : [];

  const activeJobId = selectedJobId || initialJob?.job_id || jobsList[0]?.job_id || null;
  const detailQuery = useBulkJob(open ? activeJobId : null);
  const retryMut = useRetryBulkJob();

  const job =
    detailQuery.data ||
    (initialJob && initialJob.job_id === activeJobId ? initialJob : null) ||
    jobsList.find((j) => j.job_id === activeJobId) ||
    null;

  const total = job?.total || 0;
  const processed = job?.processed || 0;
  const succeeded = job?.succeeded || 0;
  const failed = job?.failed || 0;
  const autoRetry = job?.auto_retry || 0;
  const progressPct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
  const hasRetryable = Boolean(
    job && (failed > 0 || autoRetry > 0) && job.status !== 'Queued' && job.status !== 'Running',
  );
  const isEwb = job?.kind === 'e-Waybill';

  const handleRetry = async () => {
    if (!job?.job_id) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await retryMut.mutateAsync(job.job_id);
      setSelectedJobId(res.job_id);
      setActionSuccess(
        res.status === 'Queued' || res.status === 'Running'
          ? 'Retrying failed documents now.'
          : `Retry finished: ${res.succeeded} of ${res.total} documents succeeded.`,
      );
      await Promise.all([detailQuery.refetch(), jobsQuery.refetch()]);
    } catch (e) {
      setActionError(e);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
          pb: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: isEwb ? '#E0F2FE' : '#EEF2FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {isEwb ? (
              <LocalShippingOutlinedIcon sx={{ color: '#0369A1', fontSize: 20 }} />
            ) : (
              <VerifiedOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
            )}
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {isEwb ? 'Bulk e-Waybill Generation' : 'Bulk e-Invoice Generation'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Review per-document status and retry any failed submissions
            </Typography>
          </Box>
        </Box>

        <Button
          size="small"
          variant="outlined"
          startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
          onClick={() => {
            jobsQuery.refetch();
            if (activeJobId) detailQuery.refetch();
          }}
          disabled={jobsQuery.isFetching || detailQuery.isFetching}
          sx={{ height: 32, px: 1.4, fontSize: '0.78rem' }}
        >
          Refresh
        </Button>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          {actionError && (
            <AlertBanner
              type="error"
              title={actionError.code || 'Retry Failed'}
              code={actionError.code}
              message={actionError.message}
              onDismiss={() => setActionError(null)}
            />
          )}
          {actionSuccess && (
            <AlertBanner
              type="success"
              title="Updated"
              message={actionSuccess}
              onDismiss={() => setActionSuccess(null)}
            />
          )}

          {!job ? (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {jobsQuery.isLoading
                  ? 'Loading status...'
                  : 'No bulk generation run found yet. Select invoices in the table to start generating in bulk.'}
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {/* Clean Progress Summary */}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F8FAFC' }}>
                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1.25,
                    mb: 1.25,
                  }}
                >
                  <Typography variant="body2" fontWeight={700} color="text.primary">
                    {processed} of {total} documents processed
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={`Total: ${total}`}
                      sx={{ fontWeight: 600, bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}
                    />
                    <Chip
                      size="small"
                      label={`Succeeded: ${succeeded}`}
                      sx={{ fontWeight: 600, bgcolor: '#DCFCE7', color: '#15803D' }}
                    />
                    {autoRetry > 0 && (
                      <Chip
                        size="small"
                        label={`Auto-Retry: ${autoRetry}`}
                        sx={{ fontWeight: 600, bgcolor: '#FEF3C7', color: '#B45309' }}
                      />
                    )}
                    {failed > 0 && (
                      <Chip
                        size="small"
                        label={`Failed: ${failed}`}
                        sx={{ fontWeight: 600, bgcolor: '#FFE4E6', color: '#BE123C' }}
                      />
                    )}
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <LinearProgress
                    variant="determinate"
                    value={progressPct}
                    color={
                      failed > 0 ? 'error' : job.status === 'Completed' ? 'success' : 'primary'
                    }
                    sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: '#E2E8F0' }}
                  />
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    {progressPct}%
                  </Typography>
                </Box>
              </Paper>

              {/* Results Table */}
              <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 380, borderRadius: 2 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow sx={{ '& th': { bgcolor: '#F8FAFC', fontWeight: 700, py: 1.25 } }}>
                      <TableCell>Document</TableCell>
                      <TableCell>Company GSTIN</TableCell>
                      <TableCell>Party</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>IRN / e-Waybill</TableCell>
                      <TableCell>Details</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(job.items || []).map((it) => (
                      <TableRow
                        key={`${it.doc_type}-${it.name}-${it.fiscal_year || ''}`}
                        hover
                        sx={{ '& td': { py: 1.15 } }}
                      >
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Typography variant="body2" fontWeight={700} color="primary.main">
                            {it.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {DOC_TYPE_LABELS[it.doc_type] || it.doc_type}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                          {it.company_gstin || '—'}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500} noWrap sx={{ maxWidth: 160 }}>
                            {it.party_name || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <ItemStatusChip status={it.status} />
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          {it.irn ? (
                            <Box>IRN: {it.irn.slice(0, 12)}...</Box>
                          ) : null}
                          {it.ewaybill ? (
                            <Box sx={{ color: '#0369A1', fontWeight: 600 }}>EWB: {it.ewaybill}</Box>
                          ) : null}
                          {!it.irn && !it.ewaybill ? '—' : null}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 260 }}>
                          {it.error_message ? (
                            <Typography variant="caption" color="error.main" sx={{ lineHeight: 1.35, display: 'block' }}>
                              {it.error_message}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="success.main" fontWeight={600}>
                              {it.status === 'Succeeded' || it.status === 'Generated'
                                ? 'Generated successfully'
                                : it.status}
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Stack>
          )}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 1.5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Box>
          {hasRetryable && (
            <Button
              size="small"
              variant="contained"
              color="warning"
              startIcon={<ReplayIcon sx={{ fontSize: 16 }} />}
              disabled={retryMut.isPending}
              onClick={handleRetry}
              sx={{ height: 32, px: 1.6, fontSize: '0.78rem', fontWeight: 600 }}
            >
              {retryMut.isPending ? 'Retrying...' : `Retry Failed (${failed + autoRetry})`}
            </Button>
          )}
        </Box>
        <Button size="small" variant="outlined" onClick={onClose} sx={{ height: 32, px: 1.75 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

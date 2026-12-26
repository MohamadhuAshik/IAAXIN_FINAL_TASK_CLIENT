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
  Typography,
} from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useApproveMonthEnd, useMonthEndRuns, useRejectMonthEnd } from '../hooks/useMonthEnd.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { formatPeriodShort } from '../components/calendar/calendarUtils.js';
import { formatInr as fmt } from '../utils/currency.js';

const STATUS_FILTERS = ['', 'Pending', 'OtpRequired', 'EvcRequired', 'Completed', 'Rejected'];

function chipProps(status) {
  if (status === 'Completed') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Pending') return { bgcolor: '#FEF3C7', color: '#B45309' };
  if (status === 'OtpRequired' || status === 'EvcRequired') return { bgcolor: '#EDE9FE', color: '#6D28D9' };
  if (status === 'Rejected') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  return { bgcolor: '#E0F2FE', color: '#0369A1' };
}

export function ApprovalsPage({ onOpenWizard }) {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [decisionModal, setDecisionModal] = useState(null);
  const [approver, setApprover] = useState('Finance Approver');
  const [comment, setComment] = useState('');
  const [feedback, setFeedback] = useState(null);

  const runsQuery = useMonthEndRuns(statusFilter ? { status: statusFilter } : {});
  const approveMut = useApproveMonthEnd();
  const rejectMut = useRejectMonthEnd();

  const summary = runsQuery.data?.summary || { total: 0, pending_approval: 0, action_required: 0, completed: 0, rejected: 0 };
  const rows = (runsQuery.data?.items || []).filter((r) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      r.gstin.toLowerCase().includes(q) ||
      (r.branch_name || '').toLowerCase().includes(q) ||
      r.period.includes(q)
    );
  });

  const pagination = usePagination(rows);

  const handleConfirmDecision = async () => {
    if (!decisionModal) return;
    setFeedback(null);
    const { mode, row } = decisionModal;
    try {
      if (mode === 'approve') {
        const res = await approveMut.mutateAsync({ gstin: row.gstin, period: row.period, approver, comment });
        setFeedback({ type: 'success', message: `Approved ${row.gstin} (${formatPeriodShort(row.period)}). Status: ${res.status}.` });
      } else {
        await rejectMut.mutateAsync({ gstin: row.gstin, period: row.period, approver, comment });
        setFeedback({ type: 'info', message: `Rejected ${row.gstin} (${formatPeriodShort(row.period)}).` });
      }
      setDecisionModal(null);
      setComment('');
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Decision failed.' });
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          width: '100%',
          mb: 2.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <FactCheckOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">Month-End Approvals Queue</Typography>
        </Box>

        <Button
          size="small"
          variant="contained"
          startIcon={<PlayArrowOutlinedIcon />}
          onClick={() => onOpenWizard?.(null)}
          sx={{ ml: 'auto', flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          Open Month-End Wizard
        </Button>
      </Box>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner type={feedback.type} message={feedback.message} onDismiss={() => setFeedback(null)} />
        </Box>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <WarningAmberRoundedIcon sx={{ color: '#B45309' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Pending Approval
              </Typography>
            </Box>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {summary.pending_approval}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F5F3FF', borderColor: 'transparent' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <KeyOutlinedIcon sx={{ color: '#6D28D9' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                OTP / EVC Needed
              </Typography>
            </Box>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {summary.action_required}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F0FDF4', borderColor: 'transparent' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircleOutlinedIcon sx={{ color: '#15803D' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Completed
              </Typography>
            </Box>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {summary.completed}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ErrorOutlineOutlinedIcon sx={{ color: '#BE123C' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Rejected
              </Typography>
            </Box>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {summary.rejected}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { sm: 'center' } }}>
          <TextField
            size="small"
            label="Search GSTIN, branch, period"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1 }}
          />
          <TextField
            select
            size="small"
            label="Workflow Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 210 }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {STATUS_FILTERS.filter(Boolean).map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                <TableCell sx={{ fontWeight: 700 }}>GSTIN / Branch</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Exceptions</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Net Payable
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>ARNs / Approver</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography variant="body2" color="text.secondary">
                      No month-end close runs match the selected filter.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {pagination.pagedItems.map((row) => {
                const chip = chipProps(row.status);
                return (
                  <TableRow key={`${row.gstin}-${row.period}`} hover>
                    <TableCell>
                      <Typography component="div" variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                        {row.gstin}
                      </Typography>
                      <Typography component="div" variant="caption" color="text.secondary">
                        {row.branch_name || row.state || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography component="div" variant="body2" fontWeight={600}>
                        {formatPeriodShort(row.period)}
                      </Typography>
                      <Typography component="div" variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {row.period}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={row.status} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={`${row.exceptions?.length ?? 0} issue(s)`}
                        size="small"
                        color={(row.exceptions?.length ?? 0) > 0 ? 'warning' : 'success'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" fontWeight={700}>
                        {fmt(row.liability_summary?.net_tax_payable)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.status === 'Completed' ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                          <Typography component="div" variant="caption" sx={{ fontFamily: 'monospace' }}>
                            GSTR-1: {row.gstr1_ack_num}
                          </Typography>
                          <Typography component="div" variant="caption" sx={{ fontFamily: 'monospace' }}>
                            GSTR-3B: {row.gstr3b_ack_num}
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          {row.approver ? row.approver : `Requested by ${row.requested_by || 'User'}`}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
                        {row.status === 'Pending' && (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<ThumbUpAltOutlinedIcon />}
                              onClick={() => setDecisionModal({ mode: 'approve', row })}
                            >
                              Approve
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<ThumbDownAltOutlinedIcon />}
                              onClick={() => setDecisionModal({ mode: 'reject', row })}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => onOpenWizard?.({ gstin: row.gstin, period: row.period })}
                        >
                          Open Wizard
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        <SmartPagination pagination={pagination} />
      </Paper>

      <Dialog open={Boolean(decisionModal)} onClose={() => setDecisionModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {decisionModal?.mode === 'approve' ? 'Approve Month-End Close' : 'Reject Month-End Close'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            GSTIN: <strong>{decisionModal?.row?.gstin}</strong> ({formatPeriodShort(decisionModal?.row?.period || '')})
          </Typography>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <TextField
              size="small"
              label="Approver Name"
              value={approver}
              onChange={(e) => setApprover(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              size="small"
              label="Comment / Notes"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              multiline
              rows={2}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDecisionModal(null)}>Cancel</Button>
          <Button
            variant="contained"
            color={decisionModal?.mode === 'approve' ? 'success' : 'error'}
            disabled={approveMut.isPending || rejectMut.isPending}
            onClick={handleConfirmDecision}
          >
            {decisionModal?.mode === 'approve' ? 'Confirm Approval' : 'Confirm Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

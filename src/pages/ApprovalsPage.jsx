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
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useApproveMonthEnd, useMonthEndRuns, useRejectMonthEnd } from '../hooks/useMonthEnd.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { formatPeriodShort } from '../components/calendar/calendarUtils.js';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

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
  const [decisionModal, setDecisionModal] = useState(null); // { mode: 'approve'|'reject', row }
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
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2} sx={{ mb: 2.5 }}>
        <Box>
          <Stack direction="row" alignItems="center" gap={1.25}>
            <FactCheckOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">Month-End Approvals Queue</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Review pending month-end close workflows, check exceptions and net payable GST, and approve or inspect filing ARNs.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<PlayArrowOutlinedIcon />} onClick={() => onOpenWizard?.(null)}>
          Open Month-End Wizard
        </Button>
      </Stack>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner severity={feedback.type === 'error' ? 'error' : feedback.type === 'info' ? 'info' : 'success'}>
            {feedback.message}
          </AlertBanner>
        </Box>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <WarningAmberRoundedIcon sx={{ color: '#B45309' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Pending Approval
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.pending_approval}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F5F3FF', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              OTP / EVC Needed
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.action_required}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F0FDF4', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <CheckCircleOutlinedIcon sx={{ color: '#15803D' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Completed
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.completed}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <ErrorOutlineOutlinedIcon sx={{ color: '#BE123C' }} fontSize="small" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Rejected
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.rejected}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
          <TextField
            size="small"
            label="Search GSTIN, branch, period..."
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
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {STATUS_FILTERS.filter(Boolean).map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      <Paper variant="outlined">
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
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No month-end close runs match the selected filter.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const chip = chipProps(row.status);
                return (
                  <TableRow key={`${row.gstin}-${row.period}`} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {row.gstin}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.branch_name || row.state || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {formatPeriodShort(row.period)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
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
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700}>
                        {fmt(row.liability_summary?.net_tax_payable)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.status === 'Completed' ? (
                        <Typography variant="caption" display="block">
                          R1: {row.gstr1_ack_num} | 3B: {row.gstr3b_ack_num}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          {row.approver ? `${row.approver}` : `Requested by ${row.requested_by || 'User'}`}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" justifyContent="flex-end" gap={1}>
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
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={Boolean(decisionModal)} onClose={() => setDecisionModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {decisionModal?.mode === 'approve' ? 'Approve Month-End Close' : 'Reject Month-End Close'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            GSTIN: <strong>{decisionModal?.row?.gstin}</strong> ({formatPeriodShort(decisionModal?.row?.period || '')})
          </Typography>
          <Stack gap={2}>
            <TextField size="small" label="Approver Name" value={approver} onChange={(e) => setApprover(e.target.value)} fullWidth />
            <TextField
              size="small"
              label="Comment / Notes"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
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

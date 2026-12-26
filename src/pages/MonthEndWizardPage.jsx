import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { MONTH_END_STEPS_META } from '../constants/gstOptions.js';
import { gstApi } from '../api/gstApi.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useApproveMonthEnd,
  useMonthEndRun,
  useRejectMonthEnd,
  useStartMonthEnd,
  useSubmitMonthEndEvc,
  useSubmitMonthEndOtp,
} from '../hooks/useMonthEnd.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { formatPeriodShort } from '../components/calendar/calendarUtils.js';
import { formatInr as fmt } from '../utils/currency.js';

function currentMonthInput() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function monthInputToPeriod(val) {
  if (!val || !/^\d{4}-\d{2}$/.test(val)) return '';
  const [y, m] = val.split('-');
  return `${m}${y}`;
}

function periodToMonthInput(period) {
  if (!period || !/^\d{6}$/.test(period)) return '';
  return `${period.slice(2)}-${period.slice(0, 2)}`;
}

function statusBadgeStyle(status) {
  if (status === 'Completed') return { bgcolor: '#DCFCE7', color: '#15803D', label: 'Completed' };
  if (status === 'Pending') return { bgcolor: '#FEF3C7', color: '#B45309', label: 'Pending Approval' };
  if (status === 'OtpRequired') return { bgcolor: '#DBEAFE', color: '#1D4ED8', label: 'OTP Required' };
  if (status === 'EvcRequired') return { bgcolor: '#EDE9FE', color: '#6D28D9', label: 'EVC Required' };
  if (status === 'Rejected') return { bgcolor: '#FFE4E6', color: '#BE123C', label: 'Rejected' };
  if (status === 'Approved' || status === 'Running') return { bgcolor: '#E0F2FE', color: '#0369A1', label: status };
  return { bgcolor: '#F1F5F9', color: '#475569', label: status || 'Not Started' };
}

function resolveActiveStep(run) {
  if (!run) return 0;
  if (run.status === 'Completed') return MONTH_END_STEPS_META.length;
  const idx = MONTH_END_STEPS_META.findIndex((s) => s.key === run.step);
  return idx >= 0 ? idx : 0;
}

function portal2bBadge(status) {
  if (status === 'downloaded') return { label: 'Portal', color: '#15803D', bgcolor: '#DCFCE7' };
  if (status === 'skipped_otp_pending') return { label: 'OTP Pending', color: '#B45309', bgcolor: '#FEF3C7' };
  return { label: 'DB Cache', color: '#475569', bgcolor: '#E2E8F0' };
}

export function MonthEndWizardPage({ initialTarget = null, onNavigate, onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [selectedGstin, setSelectedGstin] = useState(initialTarget?.gstin || '');
  const [month, setMonth] = useState(
    () => (initialTarget?.period ? periodToMonthInput(initialTarget.period) : '') || currentMonthInput(),
  );
  const [explicitPeriod, setExplicitPeriod] = useState(initialTarget?.period || '');

  const [simulatePortal, setSimulatePortal] = useState(true);
  const [requireOtp, setRequireOtp] = useState(false);
  const [requireEvc, setRequireEvc] = useState(true);
  const [requestedBy, setRequestedBy] = useState('Ashik');

  const [approver, setApprover] = useState('Finance Approver');
  const [comment, setComment] = useState('');
  const [otp, setOtp] = useState('');
  const [evc, setEvc] = useState('');
  const [pan, setPan] = useState('');
  const [feedback, setFeedback] = useState(null);

  const activeGstin = selectedGstin || gstins[0]?.gstin || '';
  const activePeriod = explicitPeriod || monthInputToPeriod(month) || '';
  const calendarMonthValue = periodToMonthInput(activePeriod) || month;

  const runQuery = useMonthEndRun(activeGstin, activePeriod);
  const run = runQuery.data || null;

  const startMut = useStartMonthEnd();
  const approveMut = useApproveMonthEnd();
  const rejectMut = useRejectMonthEnd();
  const otpMut = useSubmitMonthEndOtp();
  const evcMut = useSubmitMonthEndEvc();

  const busy =
    startMut.isPending || approveMut.isPending || rejectMut.isPending || otpMut.isPending || evcMut.isPending;

  const handleStart = async (force = false) => {
    setFeedback(null);
    if (!activeGstin) {
      setFeedback({ type: 'error', message: 'Register at least one active GSTIN first.' });
      return;
    }
    if (!/^\d{6}$/.test(activePeriod)) {
      setFeedback({ type: 'error', message: 'Tax Period must be 6 digits in MMYYYY format (e.g., 122026).' });
      return;
    }
    try {
      const res = await startMut.mutateAsync({
        gstin: activeGstin,
        period: activePeriod,
        requested_by: requestedBy,
        simulate_portal: simulatePortal,
        require_otp: requireOtp,
        require_evc: requireEvc,
        force,
      });
      setFeedback({
        type: 'success',
        message: `Month-end close prepared (${res.status}). Review the summaries and approve below.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to start month-end close.' });
    }
  };

  const handleApprove = async () => {
    setFeedback(null);
    try {
      const res = await approveMut.mutateAsync({ gstin: activeGstin, period: activePeriod, approver, comment });
      setFeedback({
        type: 'success',
        message:
          res.status === 'Completed'
            ? 'Approved and filed! Compliance Calendar marked Filed.'
            : `Approved. Next checkpoint: ${res.status}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to approve month-end close.' });
    }
  };

  const handleReject = async () => {
    setFeedback(null);
    try {
      await rejectMut.mutateAsync({
        gstin: activeGstin,
        period: activePeriod,
        approver,
        comment: comment || 'Rejected during finance review',
      });
      setFeedback({ type: 'info', message: 'Month-end close rejected. Resolve issues and click Re-run.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to reject month-end close.' });
    }
  };

  const handleOtp = async () => {
    setFeedback(null);
    try {
      const res = await otpMut.mutateAsync({ gstin: activeGstin, period: activePeriod, otp });
      setOtp('');
      setFeedback({ type: 'success', message: `OTP verified. Current status: ${res.status}.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'OTP verification failed.' });
    }
  };

  const handleEvc = async () => {
    setFeedback(null);
    try {
      const res = await evcMut.mutateAsync({ gstin: activeGstin, period: activePeriod, evc, pan: pan || undefined });
      setEvc('');
      setFeedback({
        type: 'success',
        message: `Returns signed & filed! GSTR-1 ARN: ${res.gstr1_ack_num}, GSTR-3B ARN: ${res.gstr3b_ack_num}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'EVC filing failed.' });
    }
  };

  const handleDownloadAckPdf = async (returnType) => {
    try {
      const blob = await gstApi.downloadReturnAckPdf(returnType, activeGstin, activePeriod);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${returnType}_ARN_${activeGstin}_${activePeriod}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || `Failed to download ${returnType} ARN PDF.` });
    }
  };

  const badge = statusBadgeStyle(run?.status);
  const activeStep = resolveActiveStep(run);
  const recon2bBadge = portal2bBadge(run?.recon_summary?.portal_2b_status);
  const g1Vs3bStatus = run?.gstr1_vs_3b_summary?.status || 'No Data';
  const netPayable = Number(run?.liability_summary?.net_tax_payable || 0);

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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
          <RocketLaunchOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">Month-End Close</Typography>
          <Chip
            label={badge.label}
            size="small"
            sx={{ bgcolor: badge.bgcolor, color: badge.color, fontWeight: 700 }}
          />
          {activePeriod.length === 6 && (
            <Typography variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
              · {formatPeriodShort(activePeriod)}
            </Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexShrink: 0 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => onNavigate?.('approvals')}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Approvals Queue
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<PlayArrowOutlinedIcon />}
            disabled={busy || !activeGstin}
            onClick={() => handleStart(Boolean(run && run.status === 'Rejected'))}
            sx={{ whiteSpace: 'nowrap' }}
          >
            {run ? (run.status === 'Completed' ? 'Re-run Close' : 'Prepare / Re-run') : 'Start Close'}
          </Button>
        </Box>
      </Box>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner type={feedback.type} message={feedback.message} onDismiss={() => setFeedback(null)} />
        </Box>
      )}

      {!gstins.length && !gstinsQuery.isLoading && (
        <Box sx={{ mb: 2 }}>
          <Alert
            severity="warning"
            sx={{ borderRadius: 2.5 }}
            action={
              <Button size="small" color="inherit" onClick={onOpenRegistry}>
                Register GSTIN
              </Button>
            }
          >
            No GSTINs registered yet. Register at least one active company GSTIN to start month-end close.
          </Alert>
        </Box>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
              value={activeGstin}
              onChange={(e) => setSelectedGstin(e.target.value)}
            >
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} — {g.branch_name || g.legal_name || g.state}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, md: 2.75 }}>
            <TextField
              type="month"
              fullWidth
              size="small"
              label="Return Month"
              value={calendarMonthValue}
              onChange={(e) => {
                setExplicitPeriod('');
                setMonth(e.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <TextField
              fullWidth
              size="small"
              label="Tax Period"
              value={activePeriod}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                setExplicitPeriod(v);
                const mInput = periodToMonthInput(v);
                if (mInput) setMonth(mInput);
              }}
              placeholder="MMYYYY"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 2.75 }}>
            <TextField
              fullWidth
              size="small"
              label="Initiated By"
              value={requestedBy}
              onChange={(e) => setRequestedBy(e.target.value)}
            />
          </Grid>
        </Grid>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 3,
            pt: 1.5,
            mt: 1.75,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <FormControlLabel
            sx={{ m: 0 }}
            control={<Switch size="small" checked={simulatePortal} onChange={(e) => setSimulatePortal(e.target.checked)} />}
            label={
              <Typography variant="body2" sx={{ ml: 0.75 }}>
                Simulate Portal Filing (No Live GSP Key)
              </Typography>
            }
          />
          <FormControlLabel
            sx={{ m: 0 }}
            control={<Switch size="small" checked={requireOtp} onChange={(e) => setRequireOtp(e.target.checked)} />}
            label={
              <Typography variant="body2" sx={{ ml: 0.75 }}>
                Require Portal OTP
              </Typography>
            }
          />
          <FormControlLabel
            sx={{ m: 0 }}
            control={<Switch size="small" checked={requireEvc} onChange={(e) => setRequireEvc(e.target.checked)} />}
            label={
              <Typography variant="body2" sx={{ ml: 0.75 }}>
                Require EVC Sign-off
              </Typography>
            }
          />
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2.25, mb: 2.5 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            mb: 2,
          }}
        >
          <Typography variant="subtitle2" fontWeight={700}>
            Workflow Progress
          </Typography>
          {run?.workflow_id && (
            <Chip
              size="small"
              label={run.workflow_id}
              variant="outlined"
              sx={{ fontFamily: 'monospace', fontSize: '0.72rem' }}
            />
          )}
        </Box>
        <Stepper activeStep={activeStep} alternativeLabel sx={{ overflowX: 'auto' }}>
          {MONTH_END_STEPS_META.map((s) => (
            <Step key={s.key}>
              <StepLabel optional={<Typography variant="caption" color="text.secondary">{s.caption}</Typography>}>
                {s.label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      {!run && !runQuery.isLoading && (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', mb: 2.5 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            No Month-End Close Run Started Yet for {activeGstin || '—'} ({formatPeriodShort(activePeriod)})
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2 }}>
            Click &ldquo;Start Close&rdquo; to execute Books Check, 2B Purchase Reconciliation, GSTR-1 &amp; GSTR-3B drafts, and Tax Liability preview.
          </Typography>
          <Button
            variant="contained"
            startIcon={<PlayArrowOutlinedIcon />}
            disabled={busy || !activeGstin}
            onClick={() => handleStart(false)}
          >
            Start Close
          </Button>
        </Paper>
      )}

      {run && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.03em' }}>
                    1. BOOKS CHECK
                  </Typography>
                  {run.books_check_summary?.in_sync ? (
                    <CheckCircleOutlinedIcon fontSize="small" color="success" />
                  ) : (
                    <WarningAmberRoundedIcon fontSize="small" color="warning" />
                  )}
                </Box>
                <Typography variant="h6" fontWeight={700}>
                  {run.books_check_summary?.in_sync ? 'In Sync' : 'Variance Found'}
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}
                >
                  Taxable total: {fmt(run.books_check_summary?.books_totals?.taxable_value || 0)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.03em' }}>
                    2. GSTR-2B RECON
                  </Typography>
                  <Chip
                    label={recon2bBadge.label}
                    size="small"
                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, bgcolor: recon2bBadge.bgcolor, color: recon2bBadge.color }}
                  />
                </Box>
                <Typography variant="h6" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {run.recon_summary?.total_rows
                    ? `${run.recon_summary?.matched ?? 0} / ${run.recon_summary.total_rows} Matched`
                    : 'No 2B Data'}
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}
                >
                  Books: {run.recon_summary?.only_in_books ?? 0} · 2B: {run.recon_summary?.only_in_2b ?? 0} · Risk: {fmt(run.recon_summary?.itc_at_risk || 0)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.03em' }}>
                    3. GSTR-1 VS 3B
                  </Typography>
                  {g1Vs3bStatus === 'Matched' ? (
                    <CheckCircleOutlinedIcon fontSize="small" color="success" />
                  ) : g1Vs3bStatus === 'No Data' ? (
                    <InfoOutlinedIcon fontSize="small" color="action" />
                  ) : (
                    <ErrorOutlineOutlinedIcon fontSize="small" color="error" />
                  )}
                </Box>
                <Typography variant="h6" fontWeight={700}>
                  {g1Vs3bStatus}
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}
                >
                  GSTR-1: {fmt(run.gstr1_vs_3b_summary?.gstr1_total_tax)} · 3B: {fmt(run.gstr1_vs_3b_summary?.gstr3b_total_tax)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%', bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.03em' }}>
                    4. NET TAX PAYABLE
                  </Typography>
                  {netPayable > 0 && (
                    <Button
                      size="small"
                      startIcon={<ReceiptLongOutlinedIcon sx={{ fontSize: 14 }} />}
                      onClick={() => onNavigate?.('challans')}
                      sx={{ minHeight: 0, py: 0.25, px: 1, fontSize: '0.72rem' }}
                    >
                      Challan
                    </Button>
                  )}
                </Box>
                <Typography variant="h6" fontWeight={700} color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(netPayable)}
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}
                >
                  Out: {fmt(run.liability_summary?.outward?.total_tax)} · ITC: {fmt(run.liability_summary?.itc_available?.total_tax)} · RCM: {fmt(run.liability_summary?.rcm?.total_tax)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {Array.isArray(run.exceptions) && run.exceptions.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderColor: '#F59E0B', bgcolor: '#FFFBEB' }}>
              <Typography variant="subtitle2" fontWeight={700} color="#92400E" sx={{ mb: 1 }}>
                Exceptions &amp; Warnings ({run.exceptions.length})
              </Typography>
              <Stack spacing={1}>
                {run.exceptions.map((ex, i) => (
                  <Box key={`${ex.code}-${i}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Chip label={ex.code} size="small" color={ex.severity === 'critical' ? 'error' : 'warning'} variant="outlined" />
                    <Typography variant="body2">{ex.message}</Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>
          )}

          {run.status === 'Pending' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: 'primary.main' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
                Checkpoint: Finance Review &amp; Approval Required
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Verify Books Check, 2B ITC match, GSTR-1 vs GSTR-3B consistency, and Net Payable Tax before approving filing.
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Approver Name"
                    value={approver}
                    onChange={(e) => setApprover(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Review Comment / Audit Note"
                    placeholder="e.g., Reviewed all sales & ITC claims; approved for filing."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Box sx={{ display: 'flex', gap: 1.5, pt: 0.5 }}>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<ThumbUpAltOutlinedIcon />}
                      disabled={busy}
                      onClick={handleApprove}
                    >
                      Approve &amp; Proceed
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<ThumbDownAltOutlinedIcon />}
                      disabled={busy}
                      onClick={handleReject}
                    >
                      Reject
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          )}

          {run.status === 'OtpRequired' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#2563EB' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <KeyOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="subtitle1" fontWeight={700}>
                  Checkpoint: GST Portal OTP Verification
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Enter the GST portal session OTP to unlock GSTR-1 upload &amp; GSTR-3B submission.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
                <TextField
                  size="small"
                  label="Portal OTP"
                  placeholder="e.g., 123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <Button variant="contained" disabled={busy || !otp.trim()} onClick={handleOtp}>
                  Verify OTP &amp; Continue
                </Button>
              </Box>
            </Paper>
          )}

          {run.status === 'EvcRequired' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#7C3AED' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <VerifiedUserOutlinedIcon sx={{ color: '#7C3AED' }} fontSize="small" />
                <Typography variant="subtitle1" fontWeight={700}>
                  Checkpoint: EVC Signature &amp; Final Return Filing
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Provide authorised signatory PAN (optional, defaults to company PAN) and EVC OTP to electronically file both GSTR-1 and GSTR-3B.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', pt: 0.5 }}>
                <TextField
                  size="small"
                  label="Signatory PAN (optional)"
                  placeholder={activeGstin ? activeGstin.slice(2, 12) : 'AAACI1195H'}
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  size="small"
                  label="EVC OTP Code"
                  placeholder="e.g., 654321"
                  value={evc}
                  onChange={(e) => setEvc(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <Button variant="contained" color="secondary" disabled={busy || !evc.trim()} onClick={handleEvc}>
                  Sign with EVC &amp; File Returns
                </Button>
              </Box>
            </Paper>
          )}

          {run.status === 'Completed' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#16A34A', bgcolor: '#F0FDF4' }}>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { md: 'center' },
                  gap: 2,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <CheckCircleOutlinedIcon color="success" fontSize="small" />
                    <Typography variant="subtitle1" fontWeight={700} color="#166534">
                      Month-End Close Completed &amp; Compliance Calendar Updated
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    <Chip
                      size="small"
                      label={`GSTR-1 ARN: ${run.gstr1_ack_num}`}
                      sx={{ bgcolor: '#FFFFFF', fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600 }}
                    />
                    <Chip
                      size="small"
                      label={`GSTR-3B ARN: ${run.gstr3b_ack_num}`}
                      sx={{ bgcolor: '#FFFFFF', fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600 }}
                    />
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flexShrink: 0 }}>
                  {run.gstr1_ack_num && (
                    <Button size="small" variant="outlined" color="success" startIcon={<DownloadOutlinedIcon />} onClick={() => handleDownloadAckPdf('GSTR1')}>
                      GSTR-1 ARN PDF
                    </Button>
                  )}
                  {run.gstr3b_ack_num && (
                    <Button size="small" variant="outlined" color="success" startIcon={<DownloadOutlinedIcon />} onClick={() => handleDownloadAckPdf('GSTR3B')}>
                      GSTR-3B ARN PDF
                    </Button>
                  )}
                  <Button size="small" variant="outlined" onClick={() => onNavigate?.('compliance-calendar')}>
                    Calendar
                  </Button>
                  <Button size="small" variant="contained" color="success" onClick={() => onNavigate?.('return-history')}>
                    Return History
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<SyncOutlinedIcon />} disabled={busy} onClick={() => handleStart(true)}>
                    Force Re-run
                  </Button>
                </Box>
              </Box>
            </Paper>
          )}

          {run.status === 'Rejected' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#E11D48', bgcolor: '#FFF1F2' }}>
              <Typography variant="subtitle1" fontWeight={700} color="#9F1239">
                Run Rejected by {run.approver || 'Approver'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                Reason: {run.decision_comment || '—'}
              </Typography>
              <Button variant="contained" startIcon={<PlayArrowOutlinedIcon />} disabled={busy} onClick={() => handleStart(true)}>
                Re-prepare &amp; Restart Close
              </Button>
            </Paper>
          )}

          {/* <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              Workflow Execution Audit Trail
            </Typography>
            <Divider sx={{ mb: 1.25 }} />
            <Stack spacing={1}>
              {(run.history || []).map((ev, idx) => (
                <Box
                  key={`${ev.action}-${idx}`}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { sm: 'center' },
                    gap: 1,
                    py: 0.75,
                    borderBottom: '1px dashed',
                    borderColor: 'divider',
                    '&:last-child': { borderBottom: 'none', pb: 0 },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Chip label={ev.action} size="small" variant="outlined" />
                    <Typography variant="body2" fontWeight={600}>
                      {ev.note}
                    </Typography>
                    {ev.actor && (
                      <Typography variant="caption" color="text.secondary">
                        by {ev.actor}
                      </Typography>
                    )}
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {ev.at ? new Date(ev.at).toLocaleString() : ''}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper> */}
        </>
      )}
    </Box>
  );
}

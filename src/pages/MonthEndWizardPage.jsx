import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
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
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { MONTH_END_STEPS_META } from '../constants/gstOptions.js';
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
import { formatPeriodShort, getInitialMonth, syncPeriodsForMonth } from '../components/calendar/calendarUtils.js';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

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

export function MonthEndWizardPage({ initialTarget = null, onNavigate, onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [selectedGstin, setSelectedGstin] = useState(initialTarget?.gstin || '');
  const [month, setMonth] = useState(getInitialMonth());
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
  const activePeriod = explicitPeriod || syncPeriodsForMonth(month)[0] || '';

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
        message: `Month-end close prepared (${res.status}). Review summaries and approve below.`,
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
            ? 'Approved and filed! Calendar marked Filed.'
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

  const badge = statusBadgeStyle(run?.status);
  const activeStep = resolveActiveStep(run);

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'flex-start' }}
        gap={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap">
            <RocketLaunchOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">Month-End Close Wizard</Typography>
            <Chip label={badge.label} size="small" sx={{ bgcolor: badge.bgcolor, color: badge.color, fontWeight: 700 }} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            End-to-end GST close: Books Check, GSTR-2B Reconciliation, Draft Preparation, Approval, OTP/EVC Filing, and Calendar Close.
          </Typography>
        </Box>

        <Stack direction="row" gap={1.25}>
          <Button variant="outlined" onClick={() => onNavigate?.('approvals')}>
            Approvals Queue
          </Button>
          <Button
            variant="contained"
            startIcon={<PlayArrowOutlinedIcon />}
            disabled={busy || !activeGstin}
            onClick={() => handleStart(Boolean(run && run.status === 'Rejected'))}
          >
            {run ? (run.status === 'Completed' ? 'Re-run Close (Force)' : 'Prepare / Re-run') : 'Start Month-End Close'}
          </Button>
        </Stack>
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
          No GSTINs registered yet.{' '}
          <Button size="small" onClick={onOpenRegistry} sx={{ ml: 1 }}>
            Register GSTIN
          </Button>
        </AlertBanner>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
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
          <Grid size={{ xs: 6, md: 2.5 }}>
            <TextField
              type="month"
              fullWidth
              size="small"
              label="Calendar Month"
              value={month}
              onChange={(e) => {
                setExplicitPeriod('');
                setMonth(e.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 2.5 }}>
            <TextField
              fullWidth
              size="small"
              label="Tax Period (MMYYYY)"
              value={activePeriod}
              onChange={(e) => setExplicitPeriod(e.target.value)}
              helperText={activePeriod ? `Filing ${formatPeriodShort(activePeriod)}` : ''}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Initiated By"
              value={requestedBy}
              onChange={(e) => setRequestedBy(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Stack direction="row" flexWrap="wrap" gap={2} alignItems="center">
              <FormControlLabel
                control={<Switch size="small" checked={simulatePortal} onChange={(e) => setSimulatePortal(e.target.checked)} />}
                label={<Typography variant="body2">Simulate Portal Filing (No Live GSP Key Needed)</Typography>}
              />
              <FormControlLabel
                control={<Switch size="small" checked={requireOtp} onChange={(e) => setRequireOtp(e.target.checked)} />}
                label={<Typography variant="body2">Require Portal OTP Step</Typography>}
              />
              <FormControlLabel
                control={<Switch size="small" checked={requireEvc} onChange={(e) => setRequireEvc(e.target.checked)} />}
                label={<Typography variant="body2">Require EVC Sign-off</Typography>}
              />
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5 }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2 }}>
          Workflow Progress {run?.workflow_id ? `— ${run.workflow_id}` : ''}
        </Typography>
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
            Click &ldquo;Start Month-End Close&rdquo; to execute Books Check, 2B Purchase Reconciliation, GSTR-1 &amp; GSTR-3B drafts, and Tax Liability preview.
          </Typography>
          <Button
            variant="contained"
            startIcon={<PlayArrowOutlinedIcon />}
            disabled={busy || !activeGstin}
            onClick={() => handleStart(false)}
          >
            Start Month-End Close
          </Button>
        </Paper>
      )}

      {run && (
        <>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    1. BOOKS CHECK
                  </Typography>
                  {run.books_check_summary?.in_sync ? (
                    <CheckCircleOutlinedIcon fontSize="small" color="success" />
                  ) : (
                    <WarningAmberRoundedIcon fontSize="small" color="warning" />
                  )}
                </Stack>
                <Typography variant="h6" fontWeight={700}>
                  {run.books_check_summary?.in_sync ? 'In Sync' : 'Variance Detected'}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  Taxable total: {fmt(run.books_check_summary?.books_totals?.taxable_value || 0)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  2. GSTR-2B RECON
                </Typography>
                <Typography variant="h6" fontWeight={700} sx={{ mt: 0.75 }}>
                  {run.recon_summary?.matched ?? 0} / {run.recon_summary?.total_rows ?? 0} Matched
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  Only Books: {run.recon_summary?.only_in_books ?? 0} | Only 2B: {run.recon_summary?.only_in_2b ?? 0} | At Risk: {fmt(run.recon_summary?.itc_at_risk || 0)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    3. GSTR-1 VS GSTR-3B
                  </Typography>
                  {run.gstr1_vs_3b_summary?.status === 'Matched' ? (
                    <CheckCircleOutlinedIcon fontSize="small" color="success" />
                  ) : (
                    <ErrorOutlineOutlinedIcon fontSize="small" color="error" />
                  )}
                </Stack>
                <Typography variant="h6" fontWeight={700}>
                  {run.gstr1_vs_3b_summary?.status || '—'}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  GSTR-1 Tax: {fmt(run.gstr1_vs_3b_summary?.gstr1_total_tax)} | 3B: {fmt(run.gstr1_vs_3b_summary?.gstr3b_total_tax)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%', bgcolor: '#F8FAFC' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  4. NET TAX PAYABLE
                </Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main" sx={{ mt: 0.75 }}>
                  {fmt(run.liability_summary?.net_tax_payable)}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  Output: {fmt(run.liability_summary?.outward?.total_tax)} | ITC: {fmt(run.liability_summary?.itc_available?.total_tax)} | RCM: {fmt(run.liability_summary?.rcm?.total_tax)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {Array.isArray(run.exceptions) && run.exceptions.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderColor: '#F59E0B', bgcolor: '#FFFBEB' }}>
              <Typography variant="subtitle2" fontWeight={700} color="#92400E" sx={{ mb: 1 }}>
                Exceptions &amp; Warnings ({run.exceptions.length})
              </Typography>
              <Stack gap={0.75}>
                {run.exceptions.map((ex, i) => (
                  <Stack key={`${ex.code}-${i}`} direction="row" alignItems="center" gap={1}>
                    <Chip label={ex.code} size="small" color={ex.severity === 'critical' ? 'error' : 'warning'} variant="outlined" />
                    <Typography variant="body2">{ex.message}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          )}

          {run.status === 'Pending' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: 'primary.main' }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                Checkpoint: Finance Review &amp; Approval Required
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Verify Books Check, 2B ITC match, GSTR-1 vs GSTR-3B consistency, and Net Payable Tax before signalling approval to file returns.
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Approver Name"
                    value={approver}
                    onChange={(e) => setApprover(e.target.value)}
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
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Stack direction="row" gap={1.5}>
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
                  </Stack>
                </Grid>
              </Grid>
            </Paper>
          )}

          {run.status === 'OtpRequired' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#2563EB' }}>
              <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
                <KeyOutlinedIcon color="primary" />
                <Typography variant="subtitle1" fontWeight={700}>
                  Checkpoint: GST Portal OTP Verification
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Enter the GST portal session OTP to unlock GSTR-1 upload &amp; GSTR-3B submission.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
                <TextField
                  size="small"
                  label="Portal OTP"
                  placeholder="e.g., 123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
                <Button variant="contained" disabled={busy || !otp.trim()} onClick={handleOtp}>
                  Verify OTP &amp; Continue
                </Button>
              </Stack>
            </Paper>
          )}

          {run.status === 'EvcRequired' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#7C3AED' }}>
              <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
                <VerifiedUserOutlinedIcon sx={{ color: '#7C3AED' }} />
                <Typography variant="subtitle1" fontWeight={700}>
                  Checkpoint: EVC Signature &amp; Final Return Filing
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Provide authorised signatory PAN (optional, defaults to company PAN) and EVC OTP to electronically file both GSTR-1 and GSTR-3B.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} alignItems={{ sm: 'center' }}>
                <TextField
                  size="small"
                  label="Signatory PAN (optional)"
                  placeholder={activeGstin ? activeGstin.slice(2, 12) : 'AAACI1195H'}
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                />
                <TextField
                  size="small"
                  label="EVC OTP Code"
                  placeholder="e.g., 654321"
                  value={evc}
                  onChange={(e) => setEvc(e.target.value)}
                />
                <Button variant="contained" color="secondary" disabled={busy || !evc.trim()} onClick={handleEvc}>
                  Sign with EVC &amp; File Returns
                </Button>
              </Stack>
            </Paper>
          )}

          {run.status === 'Completed' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#16A34A', bgcolor: '#F0FDF4' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="#166534">
                    Month-End Close Completed &amp; Compliance Calendar Updated
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    GSTR-1 ARN: <strong>{run.gstr1_ack_num}</strong> &nbsp;|&nbsp; GSTR-3B ARN: <strong>{run.gstr3b_ack_num}</strong>
                  </Typography>
                </Box>
                <Stack direction="row" gap={1.25}>
                  <Button size="small" variant="outlined" onClick={() => onNavigate?.('compliance-calendar')}>
                    View Compliance Calendar
                  </Button>
                  <Button size="small" variant="contained" color="success" onClick={() => onNavigate?.('return-history')}>
                    View Return History
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<SyncOutlinedIcon />} disabled={busy} onClick={() => handleStart(true)}>
                    Force Re-run
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          )}

          {run.status === 'Rejected' && (
            <Paper variant="outlined" sx={{ p: 2.5, mb: 2.5, borderColor: '#E11D48', bgcolor: '#FFF1F2' }}>
              <Typography variant="subtitle1" fontWeight={700} color="#9F1239">
                Run Rejected by {run.approver || 'Approver'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
                Reason: {run.decision_comment || '—'}
              </Typography>
              <Button variant="contained" startIcon={<PlayArrowOutlinedIcon />} disabled={busy} onClick={() => handleStart(true)}>
                Re-prepare &amp; Restart Close
              </Button>
            </Paper>
          )}

          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              Workflow Execution Audit Trail
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <Stack gap={1}>
              {(run.history || []).map((ev, idx) => (
                <Stack
                  key={`${ev.action}-${idx}`}
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  sx={{ py: 0.5, borderBottom: '1px dashed #E2E8F0' }}
                >
                  <Stack direction="row" alignItems="center" gap={1}>
                    <Chip label={ev.action} size="small" variant="outlined" />
                    <Typography variant="body2" fontWeight={600}>
                      {ev.note}
                    </Typography>
                    {ev.actor && (
                      <Typography variant="caption" color="text.secondary">
                        by {ev.actor}
                      </Typography>
                    )}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {ev.at ? new Date(ev.at).toLocaleString() : ''}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </>
      )}
    </Box>
  );
}

import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  FormControlLabel,
  Grid,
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
  Typography,
} from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useDuplicateScan, useResolveDuplicate, useTriggerDuplicateScan } from '../hooks/useDuplicates.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

function matchBadgeStyle(type) {
  if (type === 'Exact Normalized') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  if (type === 'Fuzzy Match') return { bgcolor: '#FEF3C7', color: '#B45309' };
  return { bgcolor: '#EDE9FE', color: '#6D28D9' };
}

function resolutionBadgeStyle(status) {
  if (status === 'Confirmed Duplicate') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  if (status === 'Ignored') return { bgcolor: '#F1F5F9', color: '#475569' };
  return { bgcolor: '#FEF3C7', color: '#B45309' };
}

export function DuplicateInvoicesPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [gstin, setGstin] = useState('');
  const [fiscalYear, setFiscalYear] = useState('');
  const [minScore, setMinScore] = useState('90');
  const [includeIgnored, setIncludeIgnored] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const filters = {
    gstin: gstin || undefined,
    fiscal_year: fiscalYear || undefined,
    min_score: minScore || '90',
    include_ignored: includeIgnored ? 'true' : undefined,
  };

  const scanQuery = useDuplicateScan(filters);
  const triggerMut = useTriggerDuplicateScan();
  const resolveMut = useResolveDuplicate();

  const summary = scanQuery.data?.summary || {
    total_scanned: 0,
    flagged_pairs: 0,
    unique_flagged_docs: 0,
    exact_normalized: 0,
    fuzzy_match: 0,
    same_amount_date: 0,
    itc_at_risk: 0,
  };
  const rows = scanQuery.data?.items || [];

  const handleTriggerScan = async () => {
    setFeedback(null);
    try {
      const res = await triggerMut.mutateAsync({
        gstin: gstin || undefined,
        fiscal_year: fiscalYear || undefined,
        min_score: Number(minScore) || 90,
        include_ignored: includeIgnored,
        emit_alerts: true,
      });
      setFeedback({
        type: res.summary.flagged_pairs > 0 ? 'warning' : 'success',
        message:
          res.summary.flagged_pairs > 0
            ? `Scan complete: ${res.summary.flagged_pairs} potential duplicate pair(s) flagged and alerts notified.`
            : 'Scan complete: no duplicate purchase invoices detected.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Duplicate scan failed.' });
    }
  };

  const handleResolve = async (docName, fy, status) => {
    setFeedback(null);
    try {
      await resolveMut.mutateAsync({
        name: docName,
        fiscal_year: fy,
        status,
        note: status === 'Ignored' ? 'Marked as valid distinct invoice' : 'Confirmed duplicate purchase booking',
      });
      setFeedback({
        type: 'info',
        message: `${docName} marked as "${status}".`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.displayMessage || 'Failed to update duplicate status.' });
    }
  };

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
            <ContentCopyOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">Duplicate Purchase Detection</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Scan vendor bills across financial years using normalized bill numbers, fuzzy similarity, and amount/date proximity to block double ITC claims.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<SyncOutlinedIcon />}
          disabled={triggerMut.isPending}
          onClick={handleTriggerScan}
        >
          Run Scan &amp; Notify
        </Button>
      </Stack>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner severity={feedback.type === 'error' ? 'error' : feedback.type === 'warning' ? 'warning' : feedback.type === 'info' ? 'info' : 'success'}>
            {feedback.message}
          </AlertBanner>
        </Box>
      )}

      {!gstins.length && !gstinsQuery.isLoading && (
        <AlertBanner severity="warning">
          Register at least one active GSTIN to filter company purchase invoices.{' '}
          <Button size="small" onClick={onOpenRegistry} sx={{ ml: 1 }}>
            Register GSTIN
          </Button>
        </AlertBanner>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Invoices Scanned
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.total_scanned}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
              <ErrorOutlineOutlinedIcon fontSize="small" sx={{ color: '#BE123C' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Exact Normalized
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.exact_normalized}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
              <WarningAmberRoundedIcon fontSize="small" sx={{ color: '#B45309' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Fuzzy / Same Amount
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>
              {summary.fuzzy_match + summary.same_amount_date}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF2F2', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Duplicate ITC at Risk
            </Typography>
            <Typography variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5 }}>
              {fmt(summary.itc_at_risk)}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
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
              fullWidth
              size="small"
              label="Fiscal Year (optional)"
              placeholder="e.g., 2026-27"
              value={fiscalYear}
              onChange={(e) => setFiscalYear(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Min Similarity"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
            >
              <MenuItem value="100">100% (Exact only)</MenuItem>
              <MenuItem value="95">95%</MenuItem>
              <MenuItem value="90">90% (Recommended)</MenuItem>
              <MenuItem value="80">80% (Broad)</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormControlLabel
              control={<Switch size="small" checked={includeIgnored} onChange={(e) => setIncludeIgnored(e.target.checked)} />}
              label={<Typography variant="body2">Show Ignored Pairs</Typography>}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper variant="outlined">
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                <TableCell sx={{ fontWeight: 700 }}>Supplier</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Primary Invoice</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Suspect Duplicate</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Detection &amp; Score</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  ITC at Risk
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 32, mb: 0.75 }} />
                    <Typography variant="body2" color="text.secondary">
                      No duplicate purchase invoices found for the current filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const matchStyle = matchBadgeStyle(row.match_type);
                const resStyle = resolutionBadgeStyle(row.resolution_status);
                return (
                  <TableRow key={row.pair_id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {row.supplier_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.supplier_gstin || 'Unregistered'} · FY {row.fy}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.primary.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Bill: {row.primary.bill_no || '—'} ({row.primary.bill_date})
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="error.main">
                        {row.duplicate.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Bill: {row.duplicate.bill_no || '—'} ({row.duplicate.bill_date})
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={`${row.match_type} (${row.similarity_score}%)`}
                        size="small"
                        sx={{ bgcolor: matchStyle.bgcolor, color: matchStyle.color, fontWeight: 700 }}
                      />
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                        {row.days_apart}d apart · Diff {fmt(row.amount_diff)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700} color="error.main">
                        {fmt(row.itc_at_risk)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={row.resolution_status} size="small" sx={{ bgcolor: resStyle.bgcolor, color: resStyle.color, fontWeight: 700 }} />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" justifyContent="flex-end" gap={0.75}>
                        {row.resolution_status !== 'Confirmed Duplicate' && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={resolveMut.isPending}
                            onClick={() => handleResolve(row.duplicate.name, row.duplicate.fiscal_year, 'Confirmed Duplicate')}
                          >
                            Confirm
                          </Button>
                        )}
                        {row.resolution_status !== 'Ignored' && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityOffOutlinedIcon />}
                            disabled={resolveMut.isPending}
                            onClick={() => handleResolve(row.duplicate.name, row.duplicate.fiscal_year, 'Ignored')}
                          >
                            Ignore
                          </Button>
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
    </Box>
  );
}

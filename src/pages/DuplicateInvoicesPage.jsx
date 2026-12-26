import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControlLabel,
  Grid,
  LinearProgress,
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
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { formatInr as fmt } from '../utils/currency.js';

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

const TABLE_SX = {
  '& thead th': {
    bgcolor: '#F8FAFC',
    color: '#475569',
    fontSize: '0.72rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    borderBottom: '1.5px solid #E2E8F0',
    py: 1.35,
    whiteSpace: 'nowrap',
  },
  '& tbody td': {
    py: 1.5,
    borderBottomColor: '#F1F5F9',
    fontSize: '0.825rem',
    fontVariantNumeric: 'tabular-nums',
  },
  '& tbody tr:last-of-type td': {
    borderBottom: 0,
  },
};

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
  const pagination = usePagination(rows);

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
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          width: '100%',
          mb: 2.5,
        }}
      >
        <Stack direction="row" alignItems="center" gap={1.25}>
          <ContentCopyOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
          <Typography variant="h4">Duplicate Purchase Detection</Typography>
        </Stack>
        <Button
          size="small"
          variant="contained"
          startIcon={<SyncOutlinedIcon sx={{ fontSize: 16 }} />}
          disabled={triggerMut.isPending}
          onClick={handleTriggerScan}
          sx={{ ml: 'auto', flexShrink: 0, whiteSpace: 'nowrap', height: 32, px: 1.75 }}
        >
          {triggerMut.isPending ? 'Scanning...' : 'Run Scan & Notify'}
        </Button>
      </Box>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        </Box>
      )}

      {!gstins.length && !gstinsQuery.isLoading && (
        <Alert
          severity="warning"
          sx={{ mb: 2, borderRadius: 2.5 }}
          action={
            <Button size="small" color="inherit" onClick={onOpenRegistry}>
              Register GSTIN
            </Button>
          }
        >
          Register at least one active GSTIN to filter company purchase invoices.
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Invoices Scanned
            </Typography>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
              {summary.total_scanned}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
              <ErrorOutlineOutlinedIcon fontSize="small" sx={{ color: '#BE123C' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Exact Normalized
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
              {summary.exact_normalized}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
              <WarningAmberRoundedIcon fontSize="small" sx={{ color: '#B45309' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Fuzzy / Same Amount
              </Typography>
            </Stack>
            <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
              {summary.fuzzy_match + summary.same_amount_date}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: '#FEF2F2', borderColor: 'transparent' }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Duplicate ITC at Risk
            </Typography>
            <Typography variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
              {fmt(summary.itc_at_risk)}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ mb: 2, overflow: 'hidden' }}>
        {(scanQuery.isFetching || triggerMut.isPending) && <LinearProgress sx={{ height: 2 }} />}
        <Box sx={{ p: 2 }}>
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
            <Grid size={{ xs: 6, md: 2.5 }}>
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
            <Grid size={{ xs: 12, md: 2.5 }} sx={{ display: 'flex', justifyContent: { md: 'flex-end' } }}>
              <FormControlLabel
                control={<Switch size="small" checked={includeIgnored} onChange={(e) => setIncludeIgnored(e.target.checked)} />}
                label={<Typography variant="body2">Show Ignored Pairs</Typography>}
                sx={{ mr: 0 }}
              />
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small" sx={TABLE_SX}>
            <TableHead>
              <TableRow>
                <TableCell>Supplier</TableCell>
                <TableCell>Primary Invoice</TableCell>
                <TableCell>Suspect Duplicate</TableCell>
                <TableCell>Detection &amp; Score</TableCell>
                <TableCell align="right">ITC at Risk</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 32, mb: 0.75 }} />
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      No duplicate purchase invoices detected
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      All scanned vendor bills match unique supplier + bill numbers above {minScore}% threshold.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {pagination.pagedItems.map((row) => {
                const matchStyle = matchBadgeStyle(row.match_type);
                const resStyle = resolutionBadgeStyle(row.resolution_status);
                return (
                  <TableRow key={row.pair_id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {row.supplier_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        {row.supplier_gstin || 'Unregistered'} · FY {row.fy}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                        {row.primary.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Bill: {row.primary.bill_no || '—'} ({row.primary.bill_date})
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="error.main" sx={{ fontFamily: 'monospace' }}>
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
        <SmartPagination pagination={pagination} />
      </Paper>
    </Box>
  );
}

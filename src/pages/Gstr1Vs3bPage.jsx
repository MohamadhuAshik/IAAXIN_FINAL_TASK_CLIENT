import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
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
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useGstr1Vs3b } from '../hooks/useGstr1Vs3b.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { formatPeriodShort, getInitialMonth, syncPeriodsForMonth } from '../components/calendar/calendarUtils.js';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

function KpiCard({ label, value, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        bgcolor: bg,
        borderColor: 'transparent',
        display: 'flex',
        alignItems: 'center',
        gap: 1.75,
      }}
    >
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
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600} noWrap>
          {label}
        </Typography>
        <Typography sx={{ fontSize: '1.3rem', fontWeight: 700, lineHeight: 1.2, color: 'text.primary' }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

function statusChipStyle(status) {
  if (status === 'Matched') return { color: '#15803D', bgcolor: '#DCFCE7' };
  if (status === 'Mismatch') return { color: '#BE123C', bgcolor: '#FFE4E6' };
  return { color: '#475569', bgcolor: '#F1F5F9' };
}

function sourceLabel(src) {
  if (src === 'filed_log') return 'Filed Return';
  if (src === 'portal_summary') return 'Portal Summary';
  if (src === 'saved_log') return 'Saved Draft';
  if (src === 'computed_books') return 'Live Books';
  return 'None';
}

export function Gstr1Vs3bPage({ onOpenRegistry }) {
  const [prevPeriod, curPeriod] = syncPeriodsForMonth(getInitialMonth());
  const [selectedGstin, setSelectedGstin] = useState('');
  const [fromPeriod, setFromPeriod] = useState(prevPeriod);
  const [toPeriod, setToPeriod] = useState(curPeriod);
  const [source, setSource] = useState('auto');
  const [activePeriod, setActivePeriod] = useState('');

  const { data: gstins = [] } = useGstins();
  const effectiveGstin = selectedGstin || gstins[0]?.gstin || '';

  const { data, isLoading, isFetching, error, refetch } = useGstr1Vs3b({
    gstin: effectiveGstin,
    from_period: fromPeriod,
    to_period: toPeriod,
    source,
  });

  const periods = data?.periods || [];
  const summary = data?.summary || {
    periods_checked: 0,
    matched: 0,
    mismatched: 0,
    drc01b_risk_count: 0,
    gstr1_total_tax: 0,
    gstr3b_total_tax: 0,
    total_tax_diff: 0,
  };

  const inspectedPeriod = periods.find((p) => p.period === activePeriod) || periods[0] || null;

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box>
          <Typography variant="h4">GSTR-1 vs GSTR-3B Reconciliation</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Compare outward supply taxable values and tax liability across GSTR-1 and GSTR-3B to prevent DRC-01B / ASMT-10 notices.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<SyncOutlinedIcon />}
          disabled={!effectiveGstin || isFetching}
          onClick={() => refetch()}
        >
          {isFetching ? 'Reconciling...' : 'Run Comparison'}
        </Button>
      </Box>

      {error && (
        <AlertBanner
          type="error"
          title={error.title || 'Reconciliation Failed'}
          message={error.message}
          code={error.code}
        />
      )}

      {!effectiveGstin && (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <Typography fontWeight={600} sx={{ mb: 0.5 }}>
            No GSTIN Selected or Registered
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Register a company GSTIN first to compare GSTR-1 vs GSTR-3B outward supplies.
          </Typography>
          {onOpenRegistry && (
            <Button variant="contained" onClick={onOpenRegistry}>
              Open GSTIN Registry
            </Button>
          )}
        </Paper>
      )}

      {/* Filter Bar */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <TextField
              select
              fullWidth
              label="Company GSTIN"
              value={effectiveGstin}
              onChange={(e) => setSelectedGstin(e.target.value)}
              disabled={gstins.length === 0}
            >
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} {g.branch_name ? `— ${g.branch_name}` : ''}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3, md: 2.5 }}>
            <TextField
              fullWidth
              label="From Period (MMYYYY)"
              value={fromPeriod}
              onChange={(e) => setFromPeriod(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3, md: 2.5 }}>
            <TextField
              fullWidth
              label="To Period (MMYYYY)"
              value={toPeriod}
              onChange={(e) => setToPeriod(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 12, md: 3 }}>
            <TextField
              select
              fullWidth
              label="Data Source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <MenuItem value="auto">Auto (Saved Returns → Books)</MenuItem>
              <MenuItem value="saved">Saved / Filed Logs Only</MenuItem>
              <MenuItem value="books">Live Books Only</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* KPI Cards */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="GSTR-1 Outward Tax"
            value={fmt(summary.gstr1_total_tax)}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<CompareArrowsOutlinedIcon sx={{ color: '#2563EB' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="GSTR-3B Outward Tax"
            value={fmt(summary.gstr3b_total_tax)}
            bg="#F5F3FF"
            iconBg="#EDE9FE"
            icon={<CompareArrowsOutlinedIcon sx={{ color: '#7C3AED' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Net Tax Difference (1 − 3B)"
            value={fmt(summary.total_tax_diff)}
            bg={Math.abs(summary.total_tax_diff) > 1 ? '#FEF2F2' : '#ECFDF5'}
            iconBg={Math.abs(summary.total_tax_diff) > 1 ? '#FFE4E6' : '#D1FAE5'}
            icon={
              Math.abs(summary.total_tax_diff) > 1
                ? <WarningAmberRoundedIcon sx={{ color: '#E11D48' }} />
                : <CheckCircleOutlinedIcon sx={{ color: '#059669' }} />
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="DRC-01B Risk Months"
            value={`${summary.drc01b_risk_count} / ${summary.periods_checked}`}
            bg={summary.drc01b_risk_count > 0 ? '#FFFBEB' : '#ECFDF5'}
            iconBg={summary.drc01b_risk_count > 0 ? '#FEF3C7' : '#D1FAE5'}
            icon={<WarningAmberRoundedIcon sx={{ color: summary.drc01b_risk_count > 0 ? '#D97706' : '#059669' }} />}
          />
        </Grid>
      </Grid>

      {/* Period Comparison Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#F8FAFC' }}>
              <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Sources (1 / 3B)</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-1 Tax</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-3B Tax</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Diff (1 − 3B)</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">3B RCM (3.1d)</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Comparing GSTR-1 and GSTR-3B...</Typography>
                </TableCell>
              </TableRow>
            )}
            {!isLoading && periods.map((row) => {
              const tone = statusChipStyle(row.status);
              const selected = inspectedPeriod?.period === row.period;
              return (
                <TableRow
                  key={row.period}
                  hover
                  selected={selected}
                  sx={{ cursor: 'pointer' }}
                  onClick={() => setActivePeriod(row.period)}
                >
                  <TableCell>
                    <Typography fontWeight={700} fontSize="0.82rem">
                      {formatPeriodShort(row.period)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      {row.period}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ display: 'block' }}>
                      1: {sourceLabel(row.gstr1_source)} · 3B: {sourceLabel(row.gstr3b_source)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>{fmt(row.gstr1.total_tax)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>{fmt(row.gstr3b.total_tax)}</TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 700, color: Math.abs(row.diff.total_tax) > 1 ? 'error.main' : 'success.main' }}
                  >
                    {fmt(row.diff.total_tax)}
                  </TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary' }}>
                    {fmt(row.rcm_inward_3b?.total_tax)}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Chip
                        size="small"
                        label={row.status}
                        sx={{ fontWeight: 700, fontSize: '0.72rem', color: tone.color, bgcolor: tone.bgcolor }}
                      />
                      {row.drc01b_risk && (
                        <Chip
                          size="small"
                          label="DRC-01B Risk"
                          sx={{ fontWeight: 700, fontSize: '0.68rem', color: '#B45309', bgcolor: '#FEF3C7' }}
                        />
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Section Breakdown for Selected Period */}
      {inspectedPeriod && (
        <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
          <Box sx={{ px: 2.25, py: 1.5, bgcolor: '#F8FAFC', borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography fontWeight={700} fontSize="0.92rem">
              Table-Wise Breakdown — {formatPeriodShort(inspectedPeriod.period)} ({inspectedPeriod.gstin})
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Note: Inward Reverse Charge (Table 3.1d: {fmt(inspectedPeriod.rcm_inward_3b?.total_tax)}) applies only to GSTR-3B and is excluded from GSTR-1 difference.
            </Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Outward Section</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-1 Taxable</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-3B Taxable</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Taxable Diff</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-1 Tax</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">GSTR-3B Tax</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Tax Diff</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {inspectedPeriod.sections.map((sec) => (
                  <TableRow key={sec.key} hover>
                    <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{sec.label}</TableCell>
                    <TableCell align="right">{fmt(sec.gstr1.taxable_value)}</TableCell>
                    <TableCell align="right">{fmt(sec.gstr3b.taxable_value)}</TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 600, color: Math.abs(sec.diff.taxable_value) > 1 ? 'error.main' : 'text.secondary' }}
                    >
                      {fmt(sec.diff.taxable_value)}
                    </TableCell>
                    <TableCell align="right">{fmt(sec.gstr1.total_tax)}</TableCell>
                    <TableCell align="right">{fmt(sec.gstr3b.total_tax)}</TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: Math.abs(sec.diff.total_tax) > 1 ? 'error.main' : 'success.main' }}
                    >
                      {fmt(sec.diff.total_tax)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Stack>
  );
}

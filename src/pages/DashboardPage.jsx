import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useGstReport } from '../hooks/useReports.js';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { formatInr as fmt } from '../utils/currency.js';

function healthChipStyle(health) {
  if (health === 'Green') return { bgcolor: '#DCFCE7', color: '#15803D', label: 'Green · On Track' };
  if (health === 'Amber') return { bgcolor: '#FEF3C7', color: '#B45309', label: 'Amber · Action Needed' };
  return { bgcolor: '#FFE4E6', color: '#BE123C', label: 'Red · Overdue Risk' };
}

export function DashboardPage({ onNavigate, onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];
  const [gstinFilter, setGstinFilter] = useState('');

  const compQuery = useGstReport(
    'compliance-status',
    gstinFilter ? { gstin: gstinFilter } : {},
    true,
  );
  const liabQuery = useGstReport(
    'monthly-liability',
    gstinFilter ? { gstin: gstinFilter } : {},
    true,
  );

  const data = compQuery.data || {
    health: 'Green',
    summary: {
      gstins_count: 0,
      calendar: { total: 0, filed: 0, pending: 0, overdue: 0 },
      notices: { total: 0, open: 0, overdue: 0, total_demand: 0 },
      approvals: { total: 0, pending_approval: 0, action_required: 0, completed: 0 },
      challans: { total: 0, generated: 0, paid: 0, total_pending_amount: 0, total_paid_amount: 0 },
      duplicates: { flagged_pairs: 0, itc_at_risk: 0 },
      notifications: { total: 0, unread: 0, critical_unread: 0 },
      returns_filed: 0,
    },
    gstins: [],
    upcoming_deadlines: [],
  };

  const liabTotals = liabQuery.data?.totals || { gross_liability: 0, eligible_itc: 0, net_tax_payable: 0, balance_due: 0 };
  const s = data.summary || {};
  const badge = healthChipStyle(data.health);
  const gstinPagination = usePagination(data.gstins || []);
  const deadlinePagination = usePagination(data.upcoming_deadlines || []);

  const handleRefresh = () => {
    compQuery.refetch();
    liabQuery.refetch();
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
          <DashboardOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">GST Compliance Dashboard</Typography>
          <Chip
            icon={
              data.health === 'Green' ? (
                <CheckCircleOutlinedIcon fontSize="small" />
              ) : data.health === 'Amber' ? (
                <WarningAmberRoundedIcon fontSize="small" />
              ) : (
                <ErrorOutlineOutlinedIcon fontSize="small" />
              )
            }
            label={badge.label}
            size="small"
            sx={{ bgcolor: badge.bgcolor, color: badge.color, fontWeight: 700 }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, ml: 'auto', flexShrink: 0 }}>
          <TextField
            select
            size="small"
            label="Filter GSTIN"
            value={gstinFilter}
            onChange={(e) => setGstinFilter(e.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="">All Organisation GSTINs</MenuItem>
            {gstins.map((g) => (
              <MenuItem key={g.gstin} value={g.gstin}>
                {g.gstin} — {g.branch_name || g.state}
              </MenuItem>
            ))}
          </TextField>
          <Button
            size="small"
            variant="outlined"
            startIcon={<SyncOutlinedIcon />}
            onClick={handleRefresh}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Refresh
          </Button>
        </Box>
      </Box>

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
            No GSTINs registered yet. Register your first GSTIN to populate calendar deadlines and branch scorecards.
          </Alert>
        </Box>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('compliance-calendar')}
            sx={{
              p: 2,
              height: '100%',
              cursor: 'pointer',
              bgcolor: s.calendar?.overdue ? '#FFF1F2' : '#EFF6FF',
              borderColor: 'transparent',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <CalendarMonthOutlinedIcon fontSize="small" color={s.calendar?.overdue ? 'error' : 'primary'} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Return Deadlines
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {s.calendar?.overdue ?? 0} Overdue
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {s.calendar?.pending ?? 0} Pending · {s.calendar?.filed ?? 0} Filed
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('approvals')}
            sx={{ p: 2, height: '100%', cursor: 'pointer', bgcolor: '#F5F3FF', borderColor: 'transparent' }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <FactCheckOutlinedIcon fontSize="small" sx={{ color: '#6D28D9' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Month-End Queue
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {(s.approvals?.pending_approval ?? 0) + (s.approvals?.action_required ?? 0)} Pending
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {s.approvals?.completed ?? 0} Completed
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('gst-notices')}
            sx={{ p: 2, height: '100%', cursor: 'pointer', bgcolor: '#FFFBEB', borderColor: 'transparent' }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <GavelOutlinedIcon fontSize="small" sx={{ color: '#B45309' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Open Notices
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {s.notices?.open ?? 0}
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              Demand: {fmt(s.notices?.total_demand)}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('gst-challans')}
            sx={{ p: 2, height: '100%', cursor: 'pointer', bgcolor: '#F0FDF4', borderColor: 'transparent' }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <AccountBalanceOutlinedIcon fontSize="small" color="success" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Unpaid CPINs
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {s.challans?.generated ?? 0}
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              Cash Due: {fmt(s.challans?.total_pending_amount)}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('duplicate-invoices')}
            sx={{ p: 2, height: '100%', cursor: 'pointer', bgcolor: '#FEF2F2', borderColor: 'transparent' }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <ContentCopyOutlinedIcon fontSize="small" color="error" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Duplicate ITC Risk
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {s.duplicates?.flagged_pairs ?? 0} Pair(s)
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              Risk: {fmt(s.duplicates?.itc_at_risk)}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <Paper
            variant="outlined"
            onClick={() => onNavigate?.('notifications')}
            sx={{ p: 2, height: '100%', cursor: 'pointer', bgcolor: '#F8FAFC', borderColor: 'transparent' }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <NotificationsNoneOutlinedIcon fontSize="small" color="action" />
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Unread Alerts
              </Typography>
            </Box>
            <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {s.notifications?.unread ?? 0}
            </Typography>
            <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {s.notifications?.critical_unread ?? 0} Critical
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2.25, mb: 2.5, bgcolor: '#F8FAFC' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { md: 'center' },
            gap: 2.5,
          }}
        >
          <Grid container spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Typography component="div" variant="caption" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '0.03em' }}>
                GROSS TAX LIABILITY
              </Typography>
              <Typography component="div" variant="h6" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                {fmt(liabTotals.gross_liability)}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Typography component="div" variant="caption" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '0.03em' }}>
                ELIGIBLE ITC
              </Typography>
              <Typography component="div" variant="h6" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                {fmt(liabTotals.eligible_itc)}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Typography component="div" variant="caption" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '0.03em' }}>
                NET PAYABLE
              </Typography>
              <Typography component="div" variant="h6" fontWeight={700} color="primary.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                {fmt(liabTotals.net_tax_payable)}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <Typography component="div" variant="caption" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '0.03em' }}>
                UNPAID BALANCE
              </Typography>
              <Typography component="div" variant="h6" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                {fmt(liabTotals.balance_due)}
              </Typography>
            </Grid>
          </Grid>

          <Button
            variant="contained"
            size="small"
            onClick={() => onNavigate?.('reports')}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap', alignSelf: { xs: 'flex-start', md: 'center' } }}
          >
            Open Full Reports
          </Button>
        </Box>
      </Paper>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Per-GSTIN Compliance Scorecard
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>GSTIN &amp; Branch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Filed / Pend / Ovd</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Open Notices</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Month-End</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Health</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!data.gstins?.length && (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No registered GSTINs or calendar items found.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {gstinPagination.pagedItems.map((g) => {
                    const chip = healthChipStyle(g.health);
                    return (
                      <TableRow key={g.gstin} hover>
                        <TableCell>
                          <Typography component="div" variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                            {g.gstin}
                          </Typography>
                          <Typography component="div" variant="caption" color="text.secondary">
                            {g.branch_name || g.state || '—'} · {g.filing_frequency}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          <Typography variant="body2">
                            {g.calendar_filed} / {g.calendar_pending} /{' '}
                            <Box component="span" sx={{ color: g.calendar_overdue ? 'error.main' : 'inherit', fontWeight: g.calendar_overdue ? 700 : 400 }}>
                              {g.calendar_overdue}
                            </Box>
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{g.open_notices}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Typography variant="caption" fontWeight={600}>
                            {g.latest_month_end_status} {g.latest_month_end_period ? `(${g.latest_month_end_period})` : ''}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={g.health} size="small" sx={{ bgcolor: chip.bgcolor, color: chip.color, fontWeight: 700 }} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={gstinPagination} />
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                px: 2,
                py: 1.5,
                borderBottom: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Upcoming &amp; Overdue Deadlines
              </Typography>
              <Button size="small" onClick={() => onNavigate?.('compliance-calendar')}>
                Calendar &rarr;
              </Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Return &amp; GSTIN</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!data.upcoming_deadlines?.length && (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No pending or overdue return deadlines.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {deadlinePagination.pagedItems.map((d) => (
                    <TableRow key={`${d.gstin}-${d.return_type}-${d.period}`} hover>
                      <TableCell>
                        <Typography component="div" variant="body2" fontWeight={700}>
                          {d.return_type} ({d.period})
                        </Typography>
                        <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {d.gstin}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{d.due_date}</TableCell>
                      <TableCell>
                        <Chip
                          label={d.status}
                          size="small"
                          color={d.status === 'Overdue' ? 'error' : 'warning'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <SmartPagination pagination={deadlinePagination} />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

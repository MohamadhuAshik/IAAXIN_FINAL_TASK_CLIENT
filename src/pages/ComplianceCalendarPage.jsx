import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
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
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useCalendar,
  useExtendDueDate,
  useGenerateCalendar,
  useUpdateCalendarStatus,
} from '../hooks/useComplianceCalendar.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { ExtendDueDateDialog, UpdateStatusDialog } from '../components/calendar/CalendarDialogs.jsx';
import { CalendarMonthGrid } from '../components/calendar/CalendarMonthGrid.jsx';
import { UpcomingCompliancesPanel } from '../components/calendar/UpcomingCompliancesPanel.jsx';
import {
  buildWeekCells,
  formatMonthTitle,
  formatPeriodShort,
  formatShortDate,
  getComplianceTone,
  getInitialMonth,
  getTodayIso,
  monthDateBounds,
  shiftMonth,
  syncPeriodsForMonth,
} from '../components/calendar/calendarUtils.js';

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
        <Typography sx={{ fontSize: '1.35rem', fontWeight: 700, lineHeight: 1.2, color: 'text.primary' }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

function formatDueCountdown(item) {
  if (item.status === 'Filed') return item.filed_on ? `Filed ${item.filed_on}` : 'Filed';
  if (item.status === 'Not Applicable') return 'Not Applicable';
  if (item.days_remaining === 0) return 'Due today';
  if (item.days_remaining > 0) return `In ${item.days_remaining}d`;
  return `${Math.abs(item.days_remaining)}d overdue`;
}

export function ComplianceCalendarPage({ onOpenRegistry }) {
  const [viewMonth, setViewMonth] = useState(getInitialMonth);
  const [todayIso] = useState(getTodayIso);
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'list'
  const [selectedDate, setSelectedDate] = useState('');
  const [gstinFilter, setGstinFilter] = useState('');
  const [returnTypeFilter, setReturnTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [extendTarget, setExtendTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const bounds = useMemo(() => monthDateBounds(viewMonth), [viewMonth]);

  const { data: gstins = [] } = useGstins();
  const { data, isLoading, error: loadError } = useCalendar({
    from_date: bounds.from_date,
    to_date: bounds.to_date,
    gstin: gstinFilter || undefined,
    return_type: returnTypeFilter || undefined,
    status: statusFilter || undefined,
  });

  const generateMutation = useGenerateCalendar();
  const extendMutation = useExtendDueDate();
  const statusMutation = useUpdateCalendarStatus();

  const items = useMemo(() => data?.items || [], [data]);
  const listPagination = usePagination(items);
  const summary = data?.summary || { total: 0, pending: 0, overdue: 0, filed: 0 };
  const activeError =
    loadError || generateMutation.error || extendMutation.error || statusMutation.error;

  const itemsByDate = useMemo(() => {
    const map = {};
    for (const item of items) {
      if (!map[item.due_date]) map[item.due_date] = [];
      map[item.due_date].push(item);
    }
    return map;
  }, [items]);

  const weekAnchor = useMemo(() => {
    if (selectedDate && selectedDate.startsWith(bounds.from_date.slice(0, 7))) return selectedDate;
    if (todayIso.startsWith(bounds.from_date.slice(0, 7))) return todayIso;
    return bounds.from_date;
  }, [selectedDate, todayIso, bounds.from_date]);

  const weekCells = useMemo(() => buildWeekCells(weekAnchor), [weekAnchor]);

  const handleMonthStep = (delta) => {
    setViewMonth((prev) => shiftMonth(prev, delta));
    setSelectedDate('');
  };

  const handleTodayClick = () => {
    setViewMonth(getInitialMonth());
    setSelectedDate(todayIso);
  };

  const handleSync = async () => {
    setFeedback(null);
    const periods = syncPeriodsForMonth(viewMonth);
    const res = await generateMutation.mutateAsync({
      periods,
      ...(gstinFilter ? { gstin: gstinFilter } : {}),
    });
    setFeedback({
      type: res.count > 0 ? 'success' : 'info',
      title: 'Calendar Synced',
      message:
        res.count > 0
          ? `Synced ${res.count} due-date entries for ${formatMonthTitle(viewMonth)} (periods: ${res.periods.join(', ')}).`
          : 'No active registered GSTINs found. Register a GSTIN first to generate due dates.',
    });
  };

  const handleExtendSubmit = async (payload) => {
    setFeedback(null);
    const updated = await extendMutation.mutateAsync(payload);
    setExtendTarget(null);
    setFeedback({
      type: 'success',
      title: 'Due Date Extended',
      message: `${updated.gstin} ${updated.return_type} (${updated.period}) extended to ${updated.due_date}.`,
    });
  };

  const handleStatusSubmit = async (payload) => {
    setFeedback(null);
    const updated = await statusMutation.mutateAsync(payload);
    setStatusTarget(null);
    setFeedback({
      type: 'success',
      title: 'Status Updated',
      message: `${updated.gstin} ${updated.return_type} (${updated.period}) marked ${updated.status}.`,
    });
  };

  return (
    <Stack spacing={2.5} useFlexGap>
      {/* Page Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">GST Compliance Calendar</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Track and manage all GST due dates, return filings, and compliance activities.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            gap: 1.25,
            width: { xs: '100%', md: 'auto' },
            flexShrink: 0,
          }}
        >
          <TextField
            select
            label="GSTIN"
            value={gstinFilter}
            onChange={(e) => setGstinFilter(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 215 } }}
          >
            <MenuItem value="">All Registered GSTINs</MenuItem>
            {gstins.map((g) => (
              <MenuItem key={g.gstin} value={g.gstin}>
                {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            startIcon={<SyncOutlinedIcon fontSize="small" />}
            disabled={generateMutation.isPending}
            onClick={handleSync}
          >
            {generateMutation.isPending ? 'Syncing...' : 'Sync Due Dates'}
          </Button>
        </Box>
      </Box>

      {activeError && (
        <AlertBanner
          type="error"
          title="Calendar Error"
          code={activeError.code}
          message={activeError.message}
          onDismiss={() => {
            generateMutation.reset();
            extendMutation.reset();
            statusMutation.reset();
          }}
        />
      )}

      {feedback && !activeError && (
        <AlertBanner
          type={feedback.type}
          title={feedback.title}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* 4 Tinted KPI Cards */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="Total Tasks"
            value={summary.total}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<CalendarMonthOutlinedIcon sx={{ color: '#2563EB', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="Completed"
            value={summary.filed}
            bg="#ECFDF5"
            iconBg="#D1FAE5"
            icon={<CheckCircleIcon sx={{ color: '#16A34A', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="Pending"
            value={summary.pending}
            bg="#FFFBEB"
            iconBg="#FEF3C7"
            icon={<AccessTimeIcon sx={{ color: '#D97706', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="Overdue"
            value={summary.overdue}
            bg="#FEF2F2"
            iconBg="#FEE2E2"
            icon={<WarningAmberRoundedIcon sx={{ color: '#DC2626', fontSize: 20 }} />}
          />
        </Grid>
      </Grid>

      {/* Main Split: Calendar (left 8 cols) + Upcoming Compliances (right 4 cols) */}
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper variant="outlined" sx={{ p: 2.25, height: '100%' }}>
            {/* Calendar Toolbar */}
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'stretch', sm: 'center' },
                justifyContent: 'space-between',
                gap: 1.5,
                mb: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconButton
                  size="small"
                  onClick={() => handleMonthStep(-1)}
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
                >
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>
                <Typography sx={{ fontSize: '1.05rem', fontWeight: 700, minWidth: 145, textAlign: 'center' }}>
                  {formatMonthTitle(viewMonth)}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => handleMonthStep(1)}
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
                >
                  <ChevronRightIcon fontSize="small" />
                </IconButton>
                <Button size="small" variant="text" onClick={handleTodayClick}>
                  Today
                </Button>
              </Box>

              <ToggleButtonGroup
                size="small"
                exclusive
                value={viewMode}
                onChange={(_e, val) => val && setViewMode(val)}
              >
                <ToggleButton value="month" sx={{ px: 2, py: 0.5, fontSize: '0.78rem' }}>
                  Month
                </ToggleButton>
                <ToggleButton value="week" sx={{ px: 2, py: 0.5, fontSize: '0.78rem' }}>
                  Week
                </ToggleButton>
                <ToggleButton value="list" sx={{ px: 2, py: 0.5, fontSize: '0.78rem' }}>
                  List
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            {isLoading ? (
              <Box sx={{ py: 8, textAlign: 'center', color: 'text.secondary' }}>
                Loading calendar...
              </Box>
            ) : (
              <>
                {viewMode === 'month' && (
                  <CalendarMonthGrid
                    viewMonth={viewMonth}
                    todayIso={todayIso}
                    selectedDate={selectedDate}
                    itemsByDate={itemsByDate}
                    onSelectDate={setSelectedDate}
                    onSelectItem={(item) => setSelectedDate(item.due_date)}
                  />
                )}

                {viewMode === 'week' && (
                  <Stack spacing={1.25} useFlexGap>
                    {weekCells.map((cell) => {
                      const dayItems = itemsByDate[cell.iso] || [];
                      return (
                        <Box
                          key={cell.iso}
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: cell.iso === todayIso ? 'primary.main' : 'divider',
                            bgcolor: cell.iso === todayIso ? '#F8FAFF' : '#FFFFFF',
                          }}
                        >
                          <Typography
                            variant="caption"
                            fontWeight={700}
                            color={cell.isWeekend ? 'error.main' : 'text.primary'}
                          >
                            {cell.day} {cell.monthLabel} ({cell.iso})
                          </Typography>
                          {dayItems.length === 0 ? (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                              No due dates
                            </Typography>
                          ) : (
                            <Stack spacing={0.75} useFlexGap sx={{ mt: 1 }}>
                              {dayItems.map((row) => {
                                const tone = getComplianceTone(row);
                                return (
                                  <Box
                                    key={`${row.gstin}-${row.return_type}-${row.period}`}
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: 1,
                                      p: 1,
                                      borderRadius: 1.5,
                                      bgcolor: tone.bg,
                                      color: tone.text,
                                    }}
                                  >
                                    <Box>
                                      <Typography variant="body2" fontWeight={600}>
                                        {row.return_type} • {row.gstin}
                                      </Typography>
                                      <Typography variant="caption">
                                        Period {formatPeriodShort(row.period)} • {row.status}
                                      </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                                      <IconButton size="small" onClick={() => setExtendTarget(row)}>
                                        <EditCalendarOutlinedIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton size="small" onClick={() => setStatusTarget(row)}>
                                        <CheckCircleOutlinedIcon fontSize="small" />
                                      </IconButton>
                                    </Box>
                                  </Box>
                                );
                              })}
                            </Stack>
                          )}
                        </Box>
                      );
                    })}
                  </Stack>
                )}

                {viewMode === 'list' && (
                  <Stack spacing={1.5} useFlexGap>
                    <Grid container spacing={1.5}>
                      <Grid size={{ xs: 6 }}>
                        <TextField
                          select
                          fullWidth
                          label="Return Type"
                          value={returnTypeFilter}
                          onChange={(e) => setReturnTypeFilter(e.target.value)}
                        >
                          <MenuItem value="">All Returns</MenuItem>
                          {['GSTR1', 'IFF', 'GSTR3B', 'CMP08', 'GSTR6'].map((rt) => (
                            <MenuItem key={rt} value={rt}>
                              {rt}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                        <TextField
                          select
                          fullWidth
                          label="Status"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                        >
                          <MenuItem value="">All Statuses</MenuItem>
                          {['Pending', 'Overdue', 'Filed', 'Not Applicable'].map((st) => (
                            <MenuItem key={st} value={st}>
                              {st}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    </Grid>

                    {items.length === 0 ? (
                      <Box sx={{ py: 4, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                          {gstins.length === 0
                            ? 'Register a company GSTIN first, then click Sync Due Dates.'
                            : `No due dates synced for ${formatMonthTitle(viewMonth)}.`}
                        </Typography>
                        {gstins.length === 0 && onOpenRegistry && (
                          <Button variant="outlined" size="small" onClick={onOpenRegistry}>
                            Open GSTIN Registry
                          </Button>
                        )}
                      </Box>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 600 }}>GSTIN</TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>Return</TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>Due Date</TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>Timeline</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {listPagination.pagedItems.map((row) => {
                              const tone = getComplianceTone(row);
                              return (
                                <TableRow key={`${row.gstin}-${row.return_type}-${row.period}`} hover>
                                  <TableCell>
                                    <Typography sx={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 600 }}>
                                      {row.gstin}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {formatPeriodShort(row.period)}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" fontWeight={600}>
                                      {row.return_type}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {row.filing_frequency}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" fontWeight={500}>
                                      {formatShortDate(row.due_date)}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Chip
                                      size="small"
                                      label={row.status}
                                      sx={{ height: 21, fontSize: '0.7rem', fontWeight: 600, bgcolor: tone.bg, color: tone.text }}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="caption" color={row.status === 'Overdue' ? 'error.main' : 'text.secondary'}>
                                      {formatDueCountdown(row)}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Tooltip title="Extend due date">
                                      <IconButton size="small" onClick={() => setExtendTarget(row)}>
                                        <EditCalendarOutlinedIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Update filing status">
                                      <IconButton size="small" color="primary" onClick={() => setStatusTarget(row)}>
                                        <CheckCircleOutlinedIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        <SmartPagination pagination={listPagination} />
                      </TableContainer>
                    )}
                  </Stack>
                )}

                {viewMode !== 'list' && items.length === 0 && (
                  <Box
                    sx={{
                      mt: 2,
                      p: 1.5,
                      borderRadius: 1.75,
                      bgcolor: '#F8FAFC',
                      border: '1px dashed',
                      borderColor: 'divider',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {gstins.length === 0
                        ? 'Register a GSTIN first, then click "Sync Due Dates" to populate this calendar.'
                        : `No due dates synced yet for ${formatMonthTitle(viewMonth)}. Click "Sync Due Dates" to generate them.`}
                    </Typography>
                    {gstins.length === 0 && onOpenRegistry ? (
                      <Button size="small" variant="outlined" onClick={onOpenRegistry}>
                        Register GSTIN
                      </Button>
                    ) : (
                      <Button size="small" variant="outlined" onClick={handleSync}>
                        Sync Now
                      </Button>
                    )}
                  </Box>
                )}
              </>
            )}
          </Paper>
        </Grid>

        {/* Right Column: Upcoming Compliances */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <UpcomingCompliancesPanel
            items={items}
            selectedDate={selectedDate}
            onClearDate={() => setSelectedDate('')}
            onViewAll={() => setViewMode('list')}
            onExtend={setExtendTarget}
            onUpdateStatus={setStatusTarget}
          />
        </Grid>
      </Grid>

      {extendTarget && (
        <ExtendDueDateDialog
          key={`ext-${extendTarget.gstin}-${extendTarget.return_type}-${extendTarget.period}`}
          entry={extendTarget}
          isPending={extendMutation.isPending}
          onClose={() => setExtendTarget(null)}
          onSubmit={handleExtendSubmit}
        />
      )}

      {statusTarget && (
        <UpdateStatusDialog
          key={`st-${statusTarget.gstin}-${statusTarget.return_type}-${statusTarget.period}`}
          entry={statusTarget}
          isPending={statusMutation.isPending}
          onClose={() => setStatusTarget(null)}
          onSubmit={handleStatusSubmit}
        />
      )}
    </Stack>
  );
}

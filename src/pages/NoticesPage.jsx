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
  Tooltip,
  Typography,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AddIcon from '@mui/icons-material/Add';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { NOTICE_STATUSES, NOTICE_TYPES } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useCreateNotice,
  useDeleteNotice,
  useNotices,
  useUpdateNotice,
} from '../hooks/useNotices.js';
import { useRunDueReminders } from '../hooks/useNotifications.js';
import { NoticeDialog } from '../components/notices/NoticeDialog.jsx';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { INR } from '../utils/currency.js';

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

function getStatusChipProps(item) {
  if (item.is_overdue) {
    return { label: 'Overdue', color: '#BE123C', bgcolor: '#FFE4E6' };
  }
  if (item.status === 'Closed' || item.status === 'Replied') {
    return { label: item.status, color: '#15803D', bgcolor: '#DCFCE7' };
  }
  if (item.status === 'In Progress') {
    return { label: 'In Progress', color: '#B45309', bgcolor: '#FEF3C7' };
  }
  if (item.status === 'Appealed') {
    return { label: 'Appealed', color: '#6D28D9', bgcolor: '#EDE9FE' };
  }
  return { label: 'Open', color: '#1D4ED8', bgcolor: '#DBEAFE' };
}

function formatDueCountdown(item) {
  if (item.status === 'Replied' || item.status === 'Closed') {
    return item.reply_date ? `Replied ${item.reply_date}` : item.status;
  }
  if (item.days_remaining === 0) return 'Due today';
  if (item.days_remaining > 0) return `In ${item.days_remaining}d`;
  return `${Math.abs(item.days_remaining)}d overdue`;
}

export function NoticesPage({ onOpenGuide }) {
  const [gstinFilter, setGstinFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data: gstins = [] } = useGstins();
  const { data, isLoading, error: loadError } = useNotices({
    gstin: gstinFilter || undefined,
    notice_type: typeFilter || undefined,
    status: statusFilter || undefined,
  });

  const createMutation = useCreateNotice();
  const updateMutation = useUpdateNotice();
  const deleteMutation = useDeleteNotice();
  const remindersMutation = useRunDueReminders();

  const summary = data?.summary || {
    total: 0,
    open: 0,
    in_progress: 0,
    overdue: 0,
    due_soon: 0,
    open_demand: 0,
  };

  const items = useMemo(() => {
    const raw = data?.items || [];
    const q = search.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((n) =>
      [n.gstin, n.legal_name, n.notice_type, n.reference_no, n.return_type, n.act, n.section, n.summary, n.reason, n.owner]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [data, search]);

  const pagination = usePagination(items);

  const activeError =
    loadError || createMutation.error || updateMutation.error || deleteMutation.error || remindersMutation.error;

  const handleOpenCreate = () => {
    setEditTarget(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (notice) => {
    setEditTarget(notice);
    setDialogOpen(true);
  };

  const handleSaveNotice = async (payload) => {
    setFeedback(null);
    if (editTarget?.notice_id) {
      await updateMutation.mutateAsync({ noticeId: editTarget.notice_id, payload });
      setFeedback({ type: 'success', title: 'Notice Updated', message: `Updated ${payload.notice_type} for ${payload.gstin}.` });
    } else {
      await createMutation.mutateAsync(payload);
      await remindersMutation.mutateAsync({});
      setFeedback({ type: 'success', title: 'Notice Logged', message: `Logged ${payload.notice_type} for ${payload.gstin}.` });
    }
    setDialogOpen(false);
    setEditTarget(null);
  };

  const handleDelete = async (notice) => {
    setFeedback(null);
    await deleteMutation.mutateAsync(notice.notice_id);
    setFeedback({ type: 'success', title: 'Notice Deleted', message: `Removed ${notice.notice_type} (${notice.reference_no || notice.gstin}).` });
  };

  const handleRunReminders = async () => {
    setFeedback(null);
    const res = await remindersMutation.mutateAsync({});
    setFeedback({
      type: 'success',
      title: 'Due Reminders Checked',
      message: `Generated/verified ${res.notice_alerts} notice alert(s) and ${res.calendar_alerts} calendar alert(s).`,
    });
  };

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box>
          <Typography variant="h4">GST Notices Register</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Manually log GST portal notices (ASMT-10, DRC-01, SCN), track reply due dates, attachments, and demand exposure.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
          {onOpenGuide && (
            <Button
              variant="text"
              startIcon={<MenuBookOutlinedIcon />}
              onClick={onOpenGuide}
            >
              Notice Types Guide
            </Button>
          )}
          <Button
            variant="outlined"
            startIcon={<NotificationsActiveOutlinedIcon />}
            disabled={remindersMutation.isPending}
            onClick={handleRunReminders}
          >
            {remindersMutation.isPending ? 'Checking...' : 'Check Notice Alerts'}
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
            Log Notice
          </Button>
        </Stack>
      </Box>

      {activeError && (
        <AlertBanner
          type="error"
          title={activeError.title || 'Request Failed'}
          message={activeError.message}
          code={activeError.code}
        />
      )}
      {feedback && (
        <AlertBanner
          type={feedback.type}
          title={feedback.title}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* KPI Cards */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Total Notices"
            value={summary.total}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<GavelOutlinedIcon sx={{ color: '#2563EB' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Overdue Replies"
            value={summary.overdue}
            bg="#FEF2F2"
            iconBg="#FFE4E6"
            icon={<WarningAmberRoundedIcon sx={{ color: '#E11D48' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Due Within 7 Days"
            value={summary.due_soon}
            bg="#FFFBEB"
            iconBg="#FEF3C7"
            icon={<AccessTimeIcon sx={{ color: '#D97706' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Open Demand Exposure"
            value={`₹ ${INR.format(summary.open_demand)}`}
            bg="#ECFDF5"
            iconBg="#D1FAE5"
            icon={<CurrencyRupeeIcon sx={{ color: '#059669' }} />}
          />
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              placeholder="Search DIN, summary, owner..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              label="GSTIN"
              value={gstinFilter}
              onChange={(e) => setGstinFilter(e.target.value)}
            >
              <MenuItem value="">All GSTINs</MenuItem>
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              label="Notice Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              {NOTICE_TYPES.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="Overdue">Overdue Only</MenuItem>
              {NOTICE_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Notices Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#F8FAFC' }}>
              <TableCell sx={{ fontWeight: 700 }}>Notice & DIN</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>GSTIN</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Period / Section</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Reply Due Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Demand (₹)</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Loading GST notices...</Typography>
                </TableCell>
              </TableRow>
            )}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                  <Typography fontWeight={600} sx={{ mb: 0.5 }}>
                    No GST Notices Logged
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Record notices received on the GST portal to track reply due dates, attachments, and alerts.
                  </Typography>
                  <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
                    Log First Notice
                  </Button>
                </TableCell>
              </TableRow>
            )}
            {pagination.pagedItems.map((item) => {
              const chip = getStatusChipProps(item);
              return (
                <TableRow key={item.notice_id} hover>
                  <TableCell>
                    <Typography fontWeight={700} fontSize="0.82rem">
                      {item.notice_type}
                      {item.reference_no ? ` · ${item.reference_no}` : ''}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {item.summary || 'No summary added'}
                      {item.owner ? ` · Owner: ${item.owner}` : ''}
                    </Typography>
                    {item.attachments?.length > 0 && (
                      <Chip
                        size="small"
                        icon={<AttachFileIcon sx={{ fontSize: '13px !important' }} />}
                        label={`${item.attachments.length} file(s)`}
                        sx={{ mt: 0.5, height: 20, fontSize: '0.7rem' }}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 600 }}>
                      {item.gstin}
                    </Typography>
                    {item.legal_name && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {item.legal_name}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {item.tax_period || '—'}
                      {item.return_type ? ` · ${item.return_type}` : ''}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {[item.act, item.section].filter(Boolean).join(' · ') || 'General'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={600} fontSize="0.82rem">
                      {item.due_date}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 600,
                        color: item.is_overdue ? 'error.main' : item.is_due_soon ? 'warning.main' : 'text.secondary',
                      }}
                    >
                      {formatDueCountdown(item)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography fontWeight={600} fontSize="0.82rem">
                      ₹ {INR.format(item.demand_amount || 0)}
                    </Typography>
                    {(item.tax_amount > 0 || item.interest_amount > 0 || item.penalty_amount > 0) && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', whiteSpace: 'nowrap' }}>
                        T:{INR.format(item.tax_amount || 0)} · I:{INR.format(item.interest_amount || 0)} · P:{INR.format(item.penalty_amount || 0)}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={chip.label}
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        color: chip.color,
                        bgcolor: chip.bgcolor,
                      }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title="Edit / Log Reply">
                        <IconButton size="small" onClick={() => handleOpenEdit(item)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Notice">
                        <IconButton size="small" color="error" onClick={() => handleDelete(item)}>
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <SmartPagination pagination={pagination} />
      </TableContainer>

      <NoticeDialog
        open={dialogOpen}
        notice={editTarget}
        gstins={gstins}
        saving={createMutation.isPending || updateMutation.isPending}
        onClose={() => {
          setDialogOpen(false);
          setEditTarget(null);
        }}
        onSave={handleSaveNotice}
      />
    </Stack>
  );
}

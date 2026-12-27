import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  FormControlLabel,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import MarkEmailUnreadOutlinedIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { NOTIFICATION_CATEGORY_LABELS } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useRunDueReminders,
} from '../hooks/useNotifications.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';

function severityStyle(severity) {
  if (severity === 'critical') {
    return {
      color: '#BE123C',
      bgcolor: '#FFE4E6',
      border: '#E11D48',
      icon: <ErrorOutlineOutlinedIcon fontSize="small" sx={{ color: '#BE123C' }} />,
    };
  }
  if (severity === 'warning') {
    return {
      color: '#B45309',
      bgcolor: '#FEF3C7',
      border: '#D97706',
      icon: <WarningAmberRoundedIcon fontSize="small" sx={{ color: '#B45309' }} />,
    };
  }
  return {
    color: '#1D4ED8',
    bgcolor: '#DBEAFE',
    border: '#2563EB',
    icon: <InfoOutlinedIcon fontSize="small" sx={{ color: '#1D4ED8' }} />,
  };
}

export function NotificationsPage({ onNavigate }) {
  const [category, setCategory] = useState('');
  const [gstin, setGstin] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const { data: gstins = [] } = useGstins();
  const { data, isLoading, error: loadError } = useNotifications({
    category: category || undefined,
    gstin: gstin || undefined,
    unread_only: unreadOnly ? 'true' : undefined,
  });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const runRemindersMutation = useRunDueReminders();

  const items = data?.items || [];
  const pagination = usePagination(items);
  const unreadCount = data?.unread_count ?? 0;
  const totalCount = data?.total ?? 0;
  const activeError =
    loadError || markReadMutation.error || markAllMutation.error || runRemindersMutation.error;

  const handleRunReminders = async () => {
    setFeedback(null);
    const res = await runRemindersMutation.mutateAsync({});
    setFeedback({
      type: 'success',
      title: 'Due-Date Check Completed',
      message: `Found ${res.calendar_alerts} calendar alert(s) and ${res.notice_alerts} GST notice alert(s).`,
    });
  };

  const handleMarkAllRead = async () => {
    setFeedback(null);
    const res = await markAllMutation.mutateAsync({
      ...(category ? { category } : {}),
      ...(gstin ? { gstin } : {}),
    });
    setFeedback({
      type: 'success',
      title: 'Inbox Cleared',
      message: `Marked ${res.updated} notification(s) as read.`,
    });
  };

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box>
          <Typography variant="h4">Notification Centre</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Automated reminders for GST return due dates, GST notice deadlines, and books-check discrepancies.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            startIcon={<SyncOutlinedIcon />}
            disabled={runRemindersMutation.isPending}
            onClick={handleRunReminders}
          >
            {runRemindersMutation.isPending ? 'Checking...' : 'Check Due Reminders'}
          </Button>
          <Button
            variant="contained"
            startIcon={<DoneAllIcon />}
            disabled={markAllMutation.isPending || unreadCount === 0}
            onClick={handleMarkAllRead}
          >
            Mark All Read ({unreadCount})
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

      {/* Filter Bar */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={1.5} alignItems="center">
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <MenuItem value="">All Categories</MenuItem>
              {Object.entries(NOTIFICATION_CATEGORY_LABELS).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              label="GSTIN"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
            >
              <MenuItem value="">All GSTINs</MenuItem>
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5 }}>
              <FormControlLabel
                control={<Switch checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />}
                label={<Typography variant="body2" fontWeight={600}>Unread only</Typography>}
              />
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {unreadCount} unread / {totalCount} total
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Alert List */}
      {isLoading ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">Loading notifications...</Typography>
        </Paper>
      ) : items.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}>
          <NotificationsActiveOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled', mb: 1 }} />
          <Typography fontWeight={600} sx={{ mb: 0.5 }}>
            {unreadOnly ? 'No Unread Alerts' : 'No Alerts Yet'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Click &ldquo;Check Due Reminders&rdquo; to scan your Compliance Calendar and GST Notices right now.
          </Typography>
          <Button variant="outlined" startIcon={<SyncOutlinedIcon />} onClick={handleRunReminders}>
            Check Due Reminders
          </Button>
        </Paper>
      ) : (
        <Stack spacing={1.25}>
          {pagination.pagedItems.map((alert) => {
            const tone = severityStyle(alert.severity);
            const categoryLabel = NOTIFICATION_CATEGORY_LABELS[alert.category] || alert.category;
            return (
              <Paper
                key={alert.notification_id}
                variant="outlined"
                sx={{
                  p: 2,
                  borderLeft: `4px solid ${alert.is_read ? '#CBD5E1' : tone.border}`,
                  bgcolor: alert.is_read ? '#FAFAFA' : '#FFFFFF',
                  opacity: alert.is_read ? 0.85 : 1,
                }}
              >
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5} alignItems={{ sm: 'center' }}>
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', minWidth: 0 }}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: 1.75,
                        bgcolor: tone.bgcolor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        mt: 0.25,
                      }}
                    >
                      {tone.icon}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Typography fontWeight={700} fontSize="0.88rem">
                          {alert.title}
                        </Typography>
                        {!alert.is_read && (
                          <Chip size="small" label="New" color="primary" sx={{ height: 19, fontSize: '0.68rem', fontWeight: 700 }} />
                        )}
                        <Chip size="small" label={categoryLabel} variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
                        {alert.gstin && (
                          <Chip
                            size="small"
                            label={alert.gstin}
                            sx={{ height: 20, fontFamily: 'monospace', fontSize: '0.7rem' }}
                          />
                        )}
                        {alert.email_status && (
                          <Chip
                            size="small"
                            label={
                              alert.email_status === 'sent'
                                ? 'Email Sent'
                                : alert.email_status === 'failed'
                                  ? 'Email Failed'
                                  : 'Email Skipped'
                            }
                            color={alert.email_status === 'sent' ? 'success' : alert.email_status === 'failed' ? 'error' : 'default'}
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                          />
                        )}
                      </Stack>

                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {alert.message}
                      </Typography>

                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        {alert.due_date ? `Due: ${alert.due_date} · ` : ''}
                        Created: {new Date(alert.created_at).toLocaleString()}
                      </Typography>
                    </Box>
                  </Box>

                  <Stack direction="row" spacing={1} alignItems="center" flexShrink={0}>
                    {alert.entity_type === 'notice' && onNavigate && (
                      <Button size="small" variant="text" onClick={() => onNavigate('gst-notices')}>
                        Open Notices
                      </Button>
                    )}
                    {alert.entity_type === 'calendar' && onNavigate && (
                      <Button size="small" variant="text" onClick={() => onNavigate('compliance-calendar')}>
                        Open Calendar
                      </Button>
                    )}
                    {(alert.entity_type === 'ewaybill' || alert.category === 'ewb_expiring') && onNavigate && (
                      <Button size="small" variant="text" onClick={() => onNavigate('documents')}>
                        Open GST Documents
                      </Button>
                    )}
                    <Tooltip title={alert.is_read ? 'Mark as unread' : 'Mark as read'}>
                      <IconButton
                        size="small"
                        color={alert.is_read ? 'default' : 'primary'}
                        onClick={() =>
                          markReadMutation.mutate({
                            notificationId: alert.notification_id,
                            read: !alert.is_read,
                          })
                        }
                      >
                        {alert.is_read ? <MarkEmailUnreadOutlinedIcon fontSize="small" /> : <MarkEmailReadOutlinedIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                    {alert.is_read && <CheckCircleOutlinedIcon fontSize="small" sx={{ color: 'success.main' }} />}
                  </Stack>
                </Stack>
              </Paper>
            );
          })}
          {pagination.showPagination && (
            <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
              <SmartPagination pagination={pagination} borderTop={false} />
            </Paper>
          )}
        </Stack>
      )}
    </Stack>
  );
}

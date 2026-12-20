import { Box, Button, Chip, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import {
  RETURN_DESCRIPTIONS,
  formatPeriodShort,
  formatShortDate,
  getComplianceTone,
} from './calendarUtils.js';

export function UpcomingCompliancesPanel({
  items = [],
  selectedDate,
  onClearDate,
  onViewAll,
  onExtend,
  onUpdateStatus,
}) {
  const visibleItems = selectedDate
    ? items.filter((it) => it.due_date === selectedDate)
    : items;

  return (
    <Paper variant="outlined" sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1.75,
        }}
      >
        <Box>
          <Typography variant="h6">
            {selectedDate ? `Due on ${formatShortDate(selectedDate)}` : 'Upcoming Compliances'}
          </Typography>
          {selectedDate && (
            <Button
              size="small"
              onClick={onClearDate}
              sx={{ p: 0, minWidth: 0, fontSize: '0.72rem' }}
            >
              Show all in month
            </Button>
          )}
        </Box>

        <Button
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
          onClick={onViewAll}
          sx={{ fontSize: '0.76rem', px: 1 }}
        >
          View All
        </Button>
      </Box>

      {visibleItems.length === 0 ? (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4,
            textAlign: 'center',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {selectedDate
              ? 'No GST obligations due on this date.'
              : 'No compliances synced for this month yet.'}
          </Typography>
        </Box>
      ) : (
        <Stack spacing={1.25} useFlexGap sx={{ overflowY: 'auto', maxHeight: 500 }}>
          {visibleItems.map((item) => {
            const tone = getComplianceTone(item);
            const desc = RETURN_DESCRIPTIONS[item.return_type] || 'GST compliance return';

            return (
              <Box
                key={`${item.gstin}-${item.return_type}-${item.period}`}
                sx={{
                  p: 1.4,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: '#FFFFFF',
                  transition: 'border-color 120ms ease, background-color 120ms ease',
                  '&:hover': {
                    borderColor: '#CBD5E1',
                    bgcolor: '#FAFBFD',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, minWidth: 0 }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 1.5,
                        bgcolor: tone.bg,
                        color: tone.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        mt: 0.2,
                      }}
                    >
                      <DescriptionOutlinedIcon sx={{ fontSize: 17 }} />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {item.return_type} ({item.filing_frequency})
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {desc}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontFamily: 'monospace', fontSize: '0.7rem', display: 'block', mt: 0.25 }}
                      >
                        {item.gstin} • {formatPeriodShort(item.period)}
                      </Typography>
                    </Box>
                  </Box>

                  <Chip
                    size="small"
                    label={item.status}
                    sx={{
                      height: 22,
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      bgcolor: tone.bg,
                      color: tone.text,
                      flexShrink: 0,
                    }}
                  />
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mt: 1,
                    pt: 0.75,
                    borderTop: '1px dashed #EEF2F7',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: 'text.secondary' }}>
                    <CalendarTodayOutlinedIcon sx={{ fontSize: 13 }} />
                    <Typography variant="caption" fontWeight={500}>
                      {formatShortDate(item.due_date)}
                    </Typography>
                    {item.is_extended && (
                      <Chip
                        size="small"
                        label="Extended"
                        sx={{ height: 17, fontSize: '0.63rem', bgcolor: '#EDE9FE', color: '#6D28D9' }}
                      />
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 0.25 }}>
                    <Tooltip title="Extend due date">
                      <IconButton size="small" onClick={() => onExtend(item)}>
                        <EditCalendarOutlinedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Update filing status">
                      <IconButton size="small" color="primary" onClick={() => onUpdateStatus(item)}>
                        <CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}

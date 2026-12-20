import { Box, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { buildMonthCells, getComplianceTone } from './calendarUtils.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const LEGEND = [
  { label: 'Completed', color: '#16A34A' },
  { label: 'Due This Week', color: '#F59E0B' },
  { label: 'Upcoming', color: '#2563EB' },
  { label: 'Overdue', color: '#EF4444' },
  { label: 'Extended', color: '#7C3AED' },
];

export function CalendarMonthGrid({
  viewMonth,
  todayIso,
  selectedDate,
  itemsByDate,
  onSelectDate,
  onSelectItem,
}) {
  const cells = buildMonthCells(viewMonth);

  return (
    <Box>
      {/* Calendar Grid */}
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
          bgcolor: '#FFFFFF',
        }}
      >
        {/* Weekday Header */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            bgcolor: '#F8FAFC',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          {WEEKDAYS.map((day, idx) => {
            const weekend = idx === 0 || idx === 6;
            return (
              <Box
                key={day}
                sx={{
                  py: 1,
                  textAlign: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: weekend ? '#DC2626' : '#475569',
                }}
              >
                {day}
              </Box>
            );
          })}
        </Box>

        {/* Day Cells */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          }}
        >
          {cells.map((cell, index) => {
            const dayItems = itemsByDate[cell.iso] || [];
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedDate;
            const allFiled = dayItems.length > 0 && dayItems.every((it) => it.status === 'Filed');
            const isLastCol = (index + 1) % 7 === 0;
            const isLastRow = index >= cells.length - 7;

            return (
              <Box
                key={cell.iso}
                onClick={() => onSelectDate(cell.iso === selectedDate ? '' : cell.iso)}
                sx={{
                  minHeight: { xs: 68, sm: 92 },
                  p: 0.75,
                  cursor: 'pointer',
                  borderRight: isLastCol ? 0 : '1px solid #EEF2F7',
                  borderBottom: isLastRow ? 0 : '1px solid #EEF2F7',
                  bgcolor: isSelected
                    ? '#EFF6FF'
                    : isToday
                      ? '#F8FAFF'
                      : cell.isCurrentMonth
                        ? '#FFFFFF'
                        : '#FAFBFD',
                  outline: isSelected ? '1.5px solid #3B82F6' : 'none',
                  outlineOffset: '-1.5px',
                  transition: 'background-color 120ms ease',
                  '&:hover': {
                    bgcolor: isSelected ? '#EFF6FF' : '#F8FAFC',
                  },
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mb: 0.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '0.75rem',
                      fontWeight: isToday || isSelected ? 700 : 500,
                      color: !cell.isCurrentMonth
                        ? '#CBD5E1'
                        : isToday
                          ? '#2563EB'
                          : cell.isWeekend
                            ? '#DC2626'
                            : '#1E293B',
                    }}
                  >
                    {cell.day}
                  </Typography>

                  {allFiled && (
                    <CheckCircleIcon sx={{ fontSize: 14, color: '#16A34A' }} />
                  )}
                </Box>

                {/* Event Pills */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                  {dayItems.slice(0, 2).map((item) => {
                    const tone = getComplianceTone(item);
                    return (
                      <Tooltip
                        key={`${item.gstin}-${item.return_type}-${item.period}`}
                        title={`${item.return_type} • ${item.gstin} (${item.status})`}
                      >
                        <Box
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectItem(item);
                          }}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5,
                            px: 0.75,
                            py: 0.25,
                            borderRadius: 1,
                            bgcolor: tone.bg,
                            color: tone.text,
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            lineHeight: 1.3,
                            overflow: 'hidden',
                            '&:hover': { filter: 'brightness(0.96)' },
                          }}
                        >
                          <Box
                            sx={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              bgcolor: tone.dot,
                              flexShrink: 0,
                            }}
                          />
                          <Box
                            component="span"
                            sx={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.return_type}
                          </Box>
                        </Box>
                      </Tooltip>
                    );
                  })}
                  {dayItems.length > 2 && (
                    <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', pl: 0.5 }}>
                      +{dayItems.length - 2} more
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Legend */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: { xs: 1.5, sm: 2.5 },
          mt: 1.75,
          px: 0.5,
        }}
      >
        {LEGEND.map((item) => (
          <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: item.color,
              }}
            />
            <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary', fontWeight: 500 }}>
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

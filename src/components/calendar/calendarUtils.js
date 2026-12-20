const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const RETURN_DESCRIPTIONS = {
  GSTR1: 'Outward supplies return',
  IFF: 'Invoice Furnishing Facility (QRMP)',
  GSTR3B: 'Summary return and tax payment',
  CMP08: 'Quarterly statement (Composition)',
  GSTR6: 'ISD monthly return',
  GSTR9: 'Annual return',
};

export function getInitialMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 }; // 1-12
}

export function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function shiftMonth({ year, month }, delta) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export function formatMonthTitle({ year, month }) {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function monthDateBounds({ year, month }) {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return {
    from_date: `${year}-${mm}-01`,
    to_date: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

/** Return [previousMonthMMYYYY, currentMonthMMYYYY] so due dates falling in `year/month` are generated. */
export function syncPeriodsForMonth({ year, month }) {
  const prev = shiftMonth({ year, month }, -1);
  return [
    `${String(prev.month).padStart(2, '0')}${prev.year}`,
    `${String(month).padStart(2, '0')}${year}`,
  ];
}

/** Build a 35 or 42 cell Sunday-first matrix for `year/month`. */
export function buildMonthCells({ year, month }) {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=Sun
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totalCells = firstDow + daysInMonth > 35 ? 42 : 35;

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(Date.UTC(year, month - 1, 1 - firstDow + i));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({
      iso,
      day,
      isCurrentMonth: y === year && m === month,
      isWeekend: d.getUTCDay() === 0 || d.getUTCDay() === 6,
    });
  }
  return cells;
}

/** Build 7-day cells for the week containing `anchorIso`. */
export function buildWeekCells(anchorIso) {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const dow = anchor.getUTCDay();
  const cells = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(Date.UTC(y, m - 1, d - dow + i));
    const cy = cur.getUTCFullYear();
    const cm = cur.getUTCMonth() + 1;
    const cd = cur.getUTCDate();
    cells.push({
      iso: `${cy}-${String(cm).padStart(2, '0')}-${String(cd).padStart(2, '0')}`,
      day: cd,
      monthLabel: SHORT_MONTHS[cm - 1],
      isWeekend: cur.getUTCDay() === 0 || cur.getUTCDay() === 6,
    });
  }
  return cells;
}

export function formatShortDate(iso) {
  if (!iso || iso.length !== 10) return iso || '—';
  const [y, m, d] = iso.split('-');
  return `${Number(d)} ${SHORT_MONTHS[Number(m) - 1]} ${y}`;
}

export function formatPeriodShort(period) {
  if (!period || period.length !== 6) return period || '';
  const m = Number(period.slice(0, 2));
  return `${SHORT_MONTHS[m - 1] || m} ${period.slice(2)}`;
}

/** Visual tone matching the screenshot legend: Completed, Due This Week, Upcoming, Overdue, Extended. */
export function getComplianceTone(item) {
  if (item.status === 'Filed') {
    return {
      key: 'completed',
      bg: '#DCFCE7',
      text: '#15803D',
      dot: '#16A34A',
      border: '#BBF7D0',
      label: 'Filed',
    };
  }
  if (item.status === 'Overdue') {
    return {
      key: 'overdue',
      bg: '#FEE2E2',
      text: '#B91C1C',
      dot: '#EF4444',
      border: '#FECACA',
      label: 'Overdue',
    };
  }
  if (item.is_extended) {
    return {
      key: 'extended',
      bg: '#EDE9FE',
      text: '#6D28D9',
      dot: '#7C3AED',
      border: '#DDD6FE',
      label: 'Extended',
    };
  }
  if (typeof item.days_remaining === 'number' && item.days_remaining >= 0 && item.days_remaining <= 7) {
    return {
      key: 'dueWeek',
      bg: '#FEF3C7',
      text: '#B45309',
      dot: '#F59E0B',
      border: '#FDE68A',
      label: 'Pending',
    };
  }
  return {
    key: 'upcoming',
    bg: '#DBEAFE',
    text: '#1D4ED8',
    dot: '#2563EB',
    border: '#BFDBFE',
    label: 'Pending',
  };
}

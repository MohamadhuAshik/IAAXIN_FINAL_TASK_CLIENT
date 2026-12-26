import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { gstApi } from '../api/gstApi.js';
import { RETURN_HISTORY_STATUSES, RETURN_LOG_TYPES } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useGenerateReturnDraft,
  useReturnHistory,
  useReturnHistoryDetail,
} from '../hooks/useReturnHistory.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { formatPeriodShort, getInitialMonth } from '../components/calendar/calendarUtils.js';

function KpiCard({ label, value, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        height: '100%',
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
        <Typography component="div" variant="caption" color="text.secondary" fontWeight={600} noWrap>
          {label}
        </Typography>
        <Typography component="div" sx={{ fontSize: '1.3rem', fontWeight: 700, lineHeight: 1.2, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

function statusTone(status) {
  if (status === 'Filed') return { color: '#15803D', bgcolor: '#DCFCE7' };
  if (['Ready to File', 'Offset', 'Submitted', 'Saved on Portal'].includes(status)) {
    return { color: '#B45309', bgcolor: '#FEF3C7' };
  }
  if (status === 'Processed with Errors') return { color: '#BE123C', bgcolor: '#FFE4E6' };
  return { color: '#1D4ED8', bgcolor: '#DBEAFE' };
}

function exportLabel(format) {
  if (format === 'gov') return 'Gov Excel';
  if (format === 'books') return 'Books Excel';
  if (format === 'reconcile') return 'Recon Excel';
  if (format === 'gstr2b') return '2B Excel';
  if (format === 'gstr2a') return '2A Excel';
  return format;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function defaultPeriodForNow() {
  const { year, month } = getInitialMonth();
  return `${String(month).padStart(2, '0')}${year}`;
}

function ReturnDetailDialog({ target, onClose }) {
  const { data, isLoading, error } = useReturnHistoryDetail(target);

  const handleDownloadJson = () => {
    if (!data?.data) return;
    const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `${target.return_type}_${target.gstin}_${target.period}.json`);
  };

  return (
    <Dialog open={Boolean(target)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {target ? `${target.return_type} — ${target.gstin} (${formatPeriodShort(target.period)})` : 'Return Detail'}
      </DialogTitle>
      <DialogContent dividers>
        {isLoading && <Typography color="text.secondary">Loading stored return payload...</Typography>}
        {error && <AlertBanner type="error" title="Could not load return" message={error.message} code={error.code} />}
        {data && (
          <Stack spacing={1.5}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Chip size="small" label={`Status: ${data.status}`} color="primary" variant="outlined" />
              {data.ack_num && <Chip size="small" label={`ARN: ${data.ack_num}`} color="success" />}
              {data.filed_at && <Chip size="small" label={`Filed: ${new Date(data.filed_at).toLocaleString()}`} />}
              {data.generated_at && <Chip size="small" label={`Generated: ${new Date(data.generated_at).toLocaleString()}`} />}
            </Box>
            <Box
              component="pre"
              sx={{
                m: 0,
                p: 1.5,
                borderRadius: 2,
                bgcolor: '#0F172A',
                color: '#E2E8F0',
                fontSize: '0.75rem',
                maxHeight: 420,
                overflow: 'auto',
                fontFamily: 'monospace',
              }}
            >
              {JSON.stringify(data.data, null, 2)}
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">Close</Button>
        <Button
          variant="contained"
          startIcon={<DownloadOutlinedIcon />}
          disabled={!data?.data}
          onClick={handleDownloadJson}
        >
          Download JSON
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function GenerateDraftDialog({ open, gstins, saving, onClose, onGenerate }) {
  const [returnType, setReturnType] = useState('GSTR1');
  const [gstin, setGstin] = useState(gstins[0]?.gstin || '');
  const [period, setPeriod] = useState(defaultPeriodForNow);

  const selectedGstin = gstin || gstins[0]?.gstin || '';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Generate Return Draft from Books</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <TextField
            select
            fullWidth
            label="Return Type"
            value={returnType}
            onChange={(e) => setReturnType(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          >
            <MenuItem value="GSTR1">GSTR-1 (Outward Supplies)</MenuItem>
            <MenuItem value="GSTR3B">GSTR-3B (Monthly Summary)</MenuItem>
          </TextField>

          {gstins.length > 0 ? (
            <TextField
              select
              fullWidth
              label="Company GSTIN"
              value={selectedGstin}
              onChange={(e) => setGstin(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            >
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} {g.branch_name ? `— ${g.branch_name}` : ''}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              fullWidth
              label="Company GSTIN"
              placeholder="33AAACI1195H1ZT"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          )}

          <TextField
            fullWidth
            label="Period (MMYYYY)"
            placeholder="122026"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">Cancel</Button>
        <Button
          variant="contained"
          disabled={saving || !selectedGstin || !/^(0[1-9]|1[0-2])\d{4}$/.test(period)}
          onClick={() => onGenerate({ returnType, gstin: selectedGstin, period })}
        >
          {saving ? 'Generating...' : 'Generate'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ReturnHistoryPage() {
  const [gstinFilter, setGstinFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [detailTarget, setDetailTarget] = useState(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [exportError, setExportError] = useState(null);

  const { data: gstins = [] } = useGstins();
  const { data, isLoading, error: loadError } = useReturnHistory({
    gstin: gstinFilter || undefined,
    return_type: typeFilter || undefined,
    status: statusFilter || undefined,
  });
  const generateMutation = useGenerateReturnDraft();

  const summary = data?.summary || { total: 0, filed: 0, in_progress: 0, imported_2ab: 0 };

  const items = useMemo(() => {
    const raw = data?.items || [];
    const q = search.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((r) =>
      [r.gstin, r.return_type, r.period, r.ack_num, r.fiscal_year, r.status]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [data, search]);

  const pagination = usePagination(items);

  const handleDownloadExcel = async (item, format) => {
    setExportError(null);
    try {
      const blob = await gstApi.downloadReturnExcel({
        returnType: item.return_type,
        gstin: item.gstin,
        period: item.period,
        format,
      });
      triggerBlobDownload(blob, `${item.return_type}_${format}_${item.gstin}_${item.period}.xlsx`);
    } catch (err) {
      setExportError(err);
    }
  };

  const handleDownloadAckPdf = async (item) => {
    setExportError(null);
    try {
      const blob = await gstApi.downloadReturnAckPdf(item.return_type, item.gstin, item.period);
      triggerBlobDownload(blob, `${item.return_type}_ARN_${item.gstin}_${item.period}.pdf`);
    } catch (err) {
      setExportError(err);
    }
  };

  const handleGenerateDraft = async ({ returnType, gstin, period }) => {
    setFeedback(null);
    await generateMutation.mutateAsync({ returnType, gstin, period });
    setDraftOpen(false);
    setFeedback({
      type: 'success',
      title: 'Return Draft Generated',
      message: `Generated and saved ${returnType} for ${gstin} (${formatPeriodShort(period)}) into gst_return_log.`,
    });
  };

  const activeError = loadError || generateMutation.error || exportError;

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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <HistoryOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">Filed Returns History</Typography>
        </Box>

        <Button
          size="small"
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setDraftOpen(true)}
          sx={{ ml: 'auto', flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          Generate Return Draft
        </Button>
      </Box>

      {activeError && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner
            type="error"
            title={activeError.title || 'Request Failed'}
            message={activeError.message}
            code={activeError.code}
            onDismiss={() => setExportError(null)}
          />
        </Box>
      )}
      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner
            type={feedback.type}
            title={feedback.title}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        </Box>
      )}

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Total Return Logs"
            value={summary.total}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<HistoryOutlinedIcon sx={{ color: '#2563EB' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Filed Returns"
            value={summary.filed}
            bg="#ECFDF5"
            iconBg="#D1FAE5"
            icon={<CheckCircleIcon sx={{ color: '#059669' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="Drafts / In Progress"
            value={summary.in_progress}
            bg="#FFFBEB"
            iconBg="#FEF3C7"
            icon={<PendingActionsOutlinedIcon sx={{ color: '#D97706' }} />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="2A / 2B Downloads"
            value={summary.imported_2ab}
            bg="#F5F3FF"
            iconBg="#EDE9FE"
            icon={<DescriptionOutlinedIcon sx={{ color: '#7C3AED' }} />}
          />
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Search"
              placeholder="ARN, period, FY..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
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
              size="small"
              label="Return Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              {RETURN_LOG_TYPES.map((t) => (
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
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {RETURN_HISTORY_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#F8FAFC' }}>
              <TableCell sx={{ fontWeight: 700 }}>Return</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>GSTIN</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>ARN &amp; Timestamp</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Files &amp; Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Loading return history...</Typography>
                </TableCell>
              </TableRow>
            )}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography fontWeight={600} sx={{ mb: 0.5 }}>
                    No Historical Returns Found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Generate a GSTR-1 / GSTR-3B return or import GSTR-2B to see stored return records here.
                  </Typography>
                  <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setDraftOpen(true)}>
                    Generate Return Draft
                  </Button>
                </TableCell>
              </TableRow>
            )}
            {pagination.pagedItems.map((item) => {
              const tone = statusTone(item.status);
              const ts = item.filed_at || item.generated_at || item.uploaded_at || item.modified;
              return (
                <TableRow key={`${item.return_type}-${item.gstin}-${item.period}`} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Typography component="div" fontWeight={700} fontSize="0.82rem">
                      {item.return_type}
                    </Typography>
                    {item.filing_preference && (
                      <Typography component="div" variant="caption" color="text.secondary">
                        {item.filing_preference}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Typography component="div" sx={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 700 }}>
                      {item.gstin}
                    </Typography>
                    {item.fiscal_year && (
                      <Typography component="div" variant="caption" color="text.secondary">
                        FY {item.fiscal_year}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Typography component="div" fontWeight={600} fontSize="0.82rem">
                      {/^\d{6}$/.test(item.period) ? formatPeriodShort(item.period) : item.period}
                    </Typography>
                    <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums' }}>
                      {item.period}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={item.status}
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        color: tone.color,
                        bgcolor: tone.bgcolor,
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography component="div" fontWeight={600} fontSize="0.8rem" sx={{ fontFamily: 'monospace' }}>
                      {item.ack_num || item.upload_reference || '—'}
                    </Typography>
                    <Typography component="div" variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {ts ? new Date(ts).toLocaleString() : '—'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      {(item.status === 'Filed' || item.ack_num) && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="success"
                          startIcon={<DownloadOutlinedIcon fontSize="small" />}
                          onClick={() => handleDownloadAckPdf(item)}
                          sx={{ whiteSpace: 'nowrap' }}
                        >
                          ARN PDF
                        </Button>
                      )}
                      {item.export_formats?.map((fmt) => (
                        <Button
                          key={fmt}
                          size="small"
                          variant="outlined"
                          startIcon={<DownloadOutlinedIcon fontSize="small" />}
                          onClick={() => handleDownloadExcel(item, fmt)}
                          sx={{ whiteSpace: 'nowrap' }}
                        >
                          {exportLabel(fmt)}
                        </Button>
                      ))}
                      <Tooltip title="Inspect Stored JSON">
                        <IconButton size="small" color="primary" onClick={() => setDetailTarget(item)}>
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <SmartPagination pagination={pagination} />
      </TableContainer>

      <ReturnDetailDialog target={detailTarget} onClose={() => setDetailTarget(null)} />
      <GenerateDraftDialog
        open={draftOpen}
        gstins={gstins}
        saving={generateMutation.isPending}
        onClose={() => setDraftOpen(false)}
        onGenerate={handleGenerateDraft}
      />
    </Box>
  );
}

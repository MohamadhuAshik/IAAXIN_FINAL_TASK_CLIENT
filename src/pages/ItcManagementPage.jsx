import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AddIcon from '@mui/icons-material/Add';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { gstApi } from '../api/gstApi.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SmartPagination } from '../components/ui/SmartPagination.jsx';
import { usePagination } from '../hooks/usePagination.js';
import { formatPeriodShort } from '../components/calendar/calendarUtils.js';
import { formatInr as fmt } from '../utils/currency.js';

function currentMonthInput() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function monthInputToPeriod(val) {
  if (!val || !/^\d{4}-\d{2}$/.test(val)) return '';
  const [y, m] = val.split('-');
  return `${m}${y}`;
}

function periodToMonthInput(period) {
  if (!period || !/^\d{6}$/.test(period)) return '';
  return `${period.slice(2)}-${period.slice(0, 2)}`;
}

function followupChipStyle(status) {
  if (status === 'Resolved') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Promise to File') return { bgcolor: '#DBEAFE', color: '#1D4ED8' };
  if (status === 'Follow-up Sent') return { bgcolor: '#FEF3C7', color: '#B45309' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

function headText(h = {}) {
  return `IGST ${fmt(h.igst)} · CGST ${fmt(h.cgst)} · SGST ${fmt(h.sgst)} · Cess ${fmt(h.cess)}`;
}

function errMsg(err, fallback = 'Request failed') {
  return err?.response?.data?.message || err?.displayMessage || err?.message || fallback;
}

export function ItcManagementPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [tab, setTab] = useState(0);
  const [selectedGstin, setSelectedGstin] = useState('');
  const [month, setMonth] = useState(currentMonthInput);
  const [explicitPeriod, setExplicitPeriod] = useState('');
  const [priority, setPriority] = useState('cgst_first');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  // Follow-up dialog state (#43)
  const [followupModal, setFollowupModal] = useState(null);
  // Adjustment journal dialog state (#40)
  const [journalModal, setJournalModal] = useState(false);
  const [journalForm, setJournalForm] = useState(() => ({
    name: '',
    posting_date: new Date().toISOString().slice(0, 10),
    voucher_type: 'Reversal Of ITC',
    ineligibility_reason: 'As per rules 42 & 43 of CGST Rules and section 17(5)',
    igst: '0',
    cgst: '0',
    sgst: '0',
    cess: '0',
  }));

  const activeGstin = selectedGstin || gstins[0]?.gstin || '';
  const activePeriod = explicitPeriod || monthInputToPeriod(month) || '';
  const calendarMonthValue = periodToMonthInput(activePeriod) || month;

  const ledgerQuery = useQuery({
    queryKey: ['itc-ledger', activeGstin],
    enabled: Boolean(activeGstin),
    queryFn: () => gstApi.getItcLedger({ gstin: activeGstin }),
  });

  const setoffQuery = useQuery({
    queryKey: ['itc-setoff', activeGstin, activePeriod, priority],
    enabled: Boolean(activeGstin && /^\d{6}$/.test(activePeriod)),
    queryFn: () => gstApi.getItcSetOff({ gstin: activeGstin, period: activePeriod, priority }),
  });

  const vendorQuery = useQuery({
    queryKey: ['itc-vendor-summary', activeGstin],
    enabled: Boolean(activeGstin),
    queryFn: () => gstApi.getVendorItcSummary({ company_gstin: activeGstin }),
  });

  const adjustmentsQuery = useQuery({
    queryKey: ['itc-adjustments', activeGstin],
    enabled: Boolean(activeGstin),
    queryFn: async () => {
      const [jRes, isdRes] = await Promise.all([
        gstApi.listDocuments({ company_gstin: activeGstin, doc_type: 'itc_journal' }),
        gstApi.listDocuments({ company_gstin: activeGstin, doc_type: 'isd_recipient_invoice' }),
      ]);
      const jItems = jRes?.items || (Array.isArray(jRes) ? jRes : []);
      const isdItems = isdRes?.items || (Array.isArray(isdRes) ? isdRes : []);
      return [...jItems, ...isdItems].sort((a, b) => String(b.posting_date || '').localeCompare(String(a.posting_date || '')));
    },
  });

  const ledgerData = ledgerQuery.data || { summary: {}, items: [] };
  const setoff = setoffQuery.data || null;
  const vendorData = vendorQuery.data || { summary: {}, items: [] };
  const adjustmentRows = useMemo(() => adjustmentsQuery.data || [], [adjustmentsQuery.data]);

  const ledgerPagination = usePagination(ledgerData.items);
  const vendorPagination = usePagination(vendorData.items);
  const adjustmentPagination = usePagination(adjustmentRows);

  const handleRefresh = () => {
    ledgerQuery.refetch();
    setoffQuery.refetch();
    vendorQuery.refetch();
    adjustmentsQuery.refetch();
  };

  const openFollowup = (row) => {
    setFollowupModal({
      company_gstin: row.company_gstin,
      supplier_gstin: row.supplier_gstin,
      supplier_name: row.supplier_name,
      status: row.followup?.status || 'Follow-up Sent',
      email: row.followup?.email || '',
      next_followup_date: row.followup?.next_followup_date || '',
      notes: row.followup?.notes || `Follow-up for ${row.at_risk_docs} unmatched bill(s) totaling ${fmt(row.itc_at_risk)} ITC`,
      emit_alert: true,
      send_email: true,
    });
  };

  const handleSaveFollowup = async () => {
    if (!followupModal) return;
    setBusy(true);
    setFeedback(null);
    try {
      const saved = await gstApi.saveVendorFollowup(followupModal);
      setFollowupModal(null);
      await vendorQuery.refetch();
      const mailNote = saved?.email_status === 'sent'
        ? ` Email sent to ${followupModal.email}.`
        : saved?.email_status === 'skipped'
          ? ` (Email skipped: ${saved.email_error || 'SMTP not configured'})`
          : saved?.email_status === 'failed'
            ? ` (Email failed: ${saved.email_error || 'delivery error'})`
            : '';
      setFeedback({
        type: saved?.email_status === 'failed' ? 'warning' : 'success',
        message: `Saved vendor ITC follow-up for ${followupModal.supplier_name || followupModal.supplier_gstin}.${mailNote}`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Could not save vendor follow-up.') });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateJournal = async () => {
    if (!activeGstin || !journalForm.name.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await gstApi.createItcAdjustment({
        doc_type: 'itc_journal',
        name: journalForm.name.trim(),
        posting_date: journalForm.posting_date,
        company_gstin: activeGstin,
        voucher_type: journalForm.voucher_type,
        ineligibility_reason: journalForm.ineligibility_reason || null,
        igst: Number(journalForm.igst) || 0,
        cgst: Number(journalForm.cgst) || 0,
        sgst: Number(journalForm.sgst) || 0,
        cess: Number(journalForm.cess) || 0,
      });
      setJournalModal(false);
      setJournalForm((f) => ({ ...f, name: '', igst: '0', cgst: '0', sgst: '0', cess: '0' }));
      await Promise.all([adjustmentsQuery.refetch(), ledgerQuery.refetch(), setoffQuery.refetch()]);
      setFeedback({ type: 'success', message: 'Posted ITC adjustment journal and refreshed ledger.' });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Failed to save ITC adjustment.') });
    } finally {
      setBusy(false);
    }
  };

  const handleApplyPortalOffset = async () => {
    if (!activeGstin || !activePeriod || !setoff?.portal_offset) return;
    setBusy(true);
    setFeedback(null);
    try {
      await gstApi.portalGstr3bOffset({
        gstin: activeGstin,
        period: activePeriod,
        offset: setoff.portal_offset,
      });
      await Promise.all([ledgerQuery.refetch(), setoffQuery.refetch()]);
      setFeedback({ type: 'success', message: `Applied Rule 88A offset on GSTR-3B for ${formatPeriodShort(activePeriod)}.` });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Portal offset requires GSTR-3B to be Submitted first.') });
    } finally {
      setBusy(false);
    }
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <AccountBalanceWalletOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">ITC Management</Typography>
        </Box>

        <Button
          size="small"
          variant="outlined"
          startIcon={<SyncOutlinedIcon />}
          onClick={handleRefresh}
          sx={{ ml: 'auto', flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          Refresh
        </Button>
      </Box>

      {feedback && (
        <Box sx={{ mb: 2 }}>
          <AlertBanner type={feedback.type} message={feedback.message} onDismiss={() => setFeedback(null)} />
        </Box>
      )}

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
            Register at least one company GSTIN first to track ITC ledger balances, set-off, and vendor compliance.
          </Alert>
        </Box>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
              value={activeGstin}
              onChange={(e) => setSelectedGstin(e.target.value)}
            >
              {gstins.map((g) => (
                <MenuItem key={g.gstin} value={g.gstin}>
                  {g.gstin} — {g.branch_name || g.legal_name || g.state}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField
              type="month"
              fullWidth
              size="small"
              label="Return Month"
              value={calendarMonthValue}
              onChange={(e) => {
                setExplicitPeriod('');
                setMonth(e.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Tax Period (MMYYYY)"
              value={activePeriod}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                setExplicitPeriod(v);
                const mInput = periodToMonthInput(v);
                if (mInput) setMonth(mInput);
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper variant="outlined" sx={{ mb: 2.5, px: 1 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="ITC Ledger" />
          <Tab label="Rule 88A Set-Off" />
          <Tab label="Vendor ITC Follow-Up" />
          <Tab label="ITC Journals & Adjustments" />
        </Tabs>
      </Paper>

      {/* TAB 1 (#42): Running Monthly ITC Ledger */}
      {tab === 0 && (
        <Box>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Closing ITC Balance
                </Typography>
                <Typography component="div" variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(ledgerData.summary?.closing_balance?.total)}
                </Typography>
                <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {headText(ledgerData.summary?.closing_balance)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Total ITC Claimed
                </Typography>
                <Typography component="div" variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(ledgerData.summary?.claimed)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Total Reversed (17(5) / R42)
                </Typography>
                <Typography component="div" variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(ledgerData.summary?.reversed)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F5F3FF', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Total Utilised (3B Filed)
                </Typography>
                <Typography component="div" variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(ledgerData.summary?.utilised)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>3B Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Opening</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">(+) Claimed</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">(-) Reversed</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">(+) Reclaimed</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">(-) Utilised</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">(=) Closing Balance</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!ledgerData.items?.length && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No ITC ledger periods found yet for {activeGstin || '—'}.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {ledgerPagination.pagedItems.map((row) => (
                  <TableRow key={row.period} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography component="div" variant="body2" fontWeight={700}>{formatPeriodShort(row.period)}</Typography>
                      <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{row.period}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={row.gstr3b_status} color={row.gstr3b_status === 'Filed' ? 'success' : 'default'} />
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(row.opening?.total)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'success.main', fontWeight: 600 }}>{fmt(row.claimed?.total)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'error.main' }}>{fmt(row.reversed?.total)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'primary.main' }}>{fmt(row.reclaimed?.total)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(row.utilised?.total)}</TableCell>
                    <TableCell align="right">
                      <Typography component="div" variant="body2" fontWeight={700} color="success.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {fmt(row.closing?.total)}
                      </Typography>
                      <Typography component="div" variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        I:{fmt(row.closing?.igst)} C:{fmt(row.closing?.cgst)} S:{fmt(row.closing?.sgst)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <SmartPagination pagination={ledgerPagination} />
          </TableContainer>
        </Box>
      )}

      {/* TAB 2 (#41): Statutory ITC Set-Off Calculator (Rule 88A) */}
      {tab === 1 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Alert severity="info" sx={{ borderRadius: 2.5 }}>
            <strong>Rule 88A Set-Off Order:</strong> IGST credit must be exhausted completely (IGST &rarr; CGST / SGST) before using CGST or SGST credits. Reverse Charge (RCM) liability is always paid in Cash.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
              <TextField
                select
                size="small"
                label="IGST Excess Credit Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                sx={{ minWidth: 230 }}
              >
                <MenuItem value="cgst_first">CGST First, then SGST (Default)</MenuItem>
                <MenuItem value="sgst_first">SGST First, then CGST</MenuItem>
                <MenuItem value="equal_split">50% CGST / 50% SGST Split</MenuItem>
              </TextField>

              <Button
                size="small"
                variant="contained"
                startIcon={<AssignmentTurnedInOutlinedIcon />}
                disabled={busy || !setoff}
                onClick={handleApplyPortalOffset}
              >
                Apply Statutory Offset to GSTR-3B
              </Button>
            </Box>
          </Paper>

          {setoff && (
            <>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Output Tax (Offsettable)</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(setoff.forward_liability?.total)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">ITC Pool Utilised</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(setoff.utilised_itc?.total)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Net Cash Required (+RCM)</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(setoff.cash_payable?.total)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Carry-Forward Closing ITC</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(setoff.closing_itc?.total)}</Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                        <TableCell sx={{ fontWeight: 700 }}>Component</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">IGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">CGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">SGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Cess</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {[
                        ['Output Liability (Forward)', setoff.forward_liability],
                        ['RCM Cash Liability (Mandatory Cash)', setoff.rcm_cash_liability],
                        ['Available ITC Pool (Incl. Opening)', setoff.available_itc],
                        ['ITC Utilised (Rule 88A)', setoff.utilised_itc],
                        ['Net Cash Payable (Challan PMT-06)', setoff.cash_payable],
                        ['Closing ITC Balance', setoff.closing_itc],
                      ].map(([label, obj]) => (
                        <TableRow key={label} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{label}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(obj?.igst)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(obj?.cgst)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(obj?.sgst)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(obj?.cess)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt(obj?.total)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          )}
        </Box>
      )}

      {/* TAB 3 (#43): Vendor-Wise ITC Risk & Follow-Up Tracker */}
      {tab === 2 && (
        <Box>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Total Vendors</Typography>
                <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{vendorData.summary?.total_vendors ?? 0}</Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">At-Risk Vendors</Typography>
                <Typography component="div" variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{vendorData.summary?.at_risk_vendors ?? 0}</Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F0FDF4', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Matched ITC</Typography>
                <Typography component="div" variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(vendorData.summary?.total_matched_itc)}</Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">ITC at Risk</Typography>
                <Typography component="div" variant="h5" fontWeight={700} sx={{ mt: 0.5, color: '#B45309', fontVariantNumeric: 'tabular-nums' }}>{fmt(vendorData.summary?.total_itc_at_risk)}</Typography>
              </Paper>
            </Grid>
          </Grid>

          <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Supplier</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Bills (Match / Risk)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>2B Compliance</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Matched ITC</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">ITC at Risk</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Follow-up Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!vendorData.items?.length && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No purchase bills / supplier GSTR-2B rows found for {activeGstin || '—'}.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {vendorPagination.pagedItems.map((v) => {
                  const fStyle = followupChipStyle(v.followup?.status || (v.at_risk_docs === 0 ? 'Resolved' : 'Open'));
                  return (
                    <TableRow key={`${v.company_gstin}-${v.supplier_gstin}`} hover>
                      <TableCell>
                        <Typography component="div" variant="body2" fontWeight={700}>{v.supplier_name}</Typography>
                        <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{v.supplier_gstin}</Typography>
                      </TableCell>
                      <TableCell sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {v.matched_count} / {v.total_bills} matched ({v.at_risk_docs} at risk)
                      </TableCell>
                      <TableCell sx={{ minWidth: 130 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={v.compliance_pct}
                            color={v.compliance_pct === 100 ? 'success' : v.compliance_pct >= 50 ? 'warning' : 'error'}
                            sx={{ flex: 1, height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                            {v.compliance_pct}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'success.main', fontWeight: 600 }}>
                        {fmt(v.matched_itc)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: v.itc_at_risk > 0 ? 'error.main' : 'text.secondary', fontWeight: 700 }}>
                        {fmt(v.itc_at_risk)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={v.followup?.status || (v.at_risk_docs === 0 ? 'Auto-Matched' : 'Pending Follow-up')}
                          sx={{ bgcolor: fStyle.bgcolor, color: fStyle.color, fontWeight: 700 }}
                        />
                        {v.followup?.next_followup_date && (
                          <Typography component="div" variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>
                            Next: {v.followup.next_followup_date}
                          </Typography>
                        )}
                        {v.followup?.email_status && (
                          <Typography
                            component="div"
                            variant="caption"
                            sx={{
                              mt: 0.25,
                              fontWeight: 600,
                              color: v.followup.email_status === 'sent' ? 'success.main' : v.followup.email_status === 'failed' ? 'error.main' : 'text.secondary',
                            }}
                          >
                            {v.followup.email_status === 'sent'
                              ? 'Email Sent'
                              : v.followup.email_status === 'failed'
                                ? 'Email Failed'
                                : 'Email Skipped'}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Button size="small" variant="outlined" startIcon={<MarkEmailReadOutlinedIcon />} onClick={() => openFollowup(v)}>
                          Follow Up
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <SmartPagination pagination={vendorPagination} />
          </TableContainer>
        </Box>
      )}

      {/* TAB 4 (#40): ITC Reversal & Reclaim Adjustments */}
      {tab === 3 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Post Section 17(5) / Rule 42-43 ITC reversals and Rule 37 reclaims directly into GSTR-3B Table 4 &amp; ITC Ledger.
            </Typography>
            <Button size="small" variant="contained" startIcon={<AddIcon />} disabled={!activeGstin} onClick={() => setJournalModal(true)}>
              Post ITC Journal
            </Button>
          </Box>

          <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Voucher No</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Type / Reason</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">IGST</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">CGST</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">SGST</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Cess</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!adjustmentRows.length && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No ITC reversal/reclaim journals or ISD invoices posted yet for {activeGstin || '—'}.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {adjustmentPagination.pagedItems.map((j) => (
                  <TableRow key={`${j.doc_type}-${j.name}`} hover>
                    <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{j.name}</TableCell>
                    <TableCell>{j.posting_date}</TableCell>
                    <TableCell>
                      <Typography component="div" variant="body2" fontWeight={600}>
                        {j.doc_type === 'isd_recipient_invoice' ? 'ISD Recipient Invoice' : j.voucher_type}
                      </Typography>
                      {j.ineligibility_reason && (
                        <Typography component="div" variant="caption" color="text.secondary">{j.ineligibility_reason}</Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(j.igst)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(j.cgst)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(j.sgst)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(j.cess)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <SmartPagination pagination={adjustmentPagination} />
          </TableContainer>
        </Box>
      )}

      {/* Vendor Follow-up Modal */}
      <Dialog open={Boolean(followupModal)} onClose={() => setFollowupModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Vendor ITC Follow-up</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Supplier: <strong>{followupModal?.supplier_name}</strong> ({followupModal?.supplier_gstin})
            </Typography>
            <TextField
              select
              size="small"
              label="Follow-up Status"
              value={followupModal?.status || 'Follow-up Sent'}
              onChange={(e) => setFollowupModal((p) => ({ ...p, status: e.target.value }))}
              fullWidth
            >
              <MenuItem value="Open">Open</MenuItem>
              <MenuItem value="Follow-up Sent">Follow-up Sent</MenuItem>
              <MenuItem value="Promise to File">Promise to File</MenuItem>
              <MenuItem value="Resolved">Resolved</MenuItem>
            </TextField>
            <TextField
              size="small"
              label="Supplier Contact Email"
              value={followupModal?.email || ''}
              onChange={(e) => setFollowupModal((p) => ({ ...p, email: e.target.value }))}
              fullWidth
            />
            <TextField
              size="small"
              type="date"
              label="Next Reminder Date"
              value={followupModal?.next_followup_date || ''}
              onChange={(e) => setFollowupModal((p) => ({ ...p, next_followup_date: e.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              size="small"
              multiline
              rows={2}
              label="Follow-up Notes"
              value={followupModal?.notes || ''}
              onChange={(e) => setFollowupModal((p) => ({ ...p, notes: e.target.value }))}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={Boolean(followupModal?.send_email && followupModal?.email?.trim())}
                  disabled={!followupModal?.email?.trim()}
                  onChange={(e) => setFollowupModal((p) => ({ ...p, send_email: e.target.checked }))}
                />
              }
              label="Send formatted GSTR-2B follow-up email to supplier"
            />
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={Boolean(followupModal?.emit_alert)}
                  onChange={(e) => setFollowupModal((p) => ({ ...p, emit_alert: e.target.checked }))}
                />
              }
              label="Send reminder to Notification Centre"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setFollowupModal(null)} color="inherit">Cancel</Button>
          <Button variant="contained" disabled={busy} onClick={handleSaveFollowup}>
            Save Follow-up
          </Button>
        </DialogActions>
      </Dialog>

      {/* Post ITC Adjustment Journal Modal */}
      <Dialog open={journalModal} onClose={() => setJournalModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Post ITC Reversal / Reclaim Journal</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="Journal Entry No"
                  placeholder="e.g., ITC-REV-001"
                  value={journalForm.name}
                  onChange={(e) => setJournalForm((p) => ({ ...p, name: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  size="small"
                  type="date"
                  fullWidth
                  label="Posting Date"
                  value={journalForm.posting_date}
                  onChange={(e) => setJournalForm((p) => ({ ...p, posting_date: e.target.value }))}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="Journal Type"
                  value={journalForm.voucher_type}
                  onChange={(e) => setJournalForm((p) => ({ ...p, voucher_type: e.target.value }))}
                >
                  <MenuItem value="Reversal Of ITC">Reversal Of ITC</MenuItem>
                  <MenuItem value="Reclaim of ITC Reversal">Reclaim of ITC Reversal</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="Reason"
                  value={journalForm.ineligibility_reason}
                  onChange={(e) => setJournalForm((p) => ({ ...p, ineligibility_reason: e.target.value }))}
                >
                  <MenuItem value="As per rules 42 & 43 of CGST Rules and section 17(5)">Rules 42/43 &amp; Sec 17(5)</MenuItem>
                  <MenuItem value="Others">Others (Rule 37 / Reclaim)</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 3 }}>
                <TextField size="small" fullWidth type="number" label="IGST" value={journalForm.igst} onChange={(e) => setJournalForm((p) => ({ ...p, igst: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 3 }}>
                <TextField size="small" fullWidth type="number" label="CGST" value={journalForm.cgst} onChange={(e) => setJournalForm((p) => ({ ...p, cgst: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 3 }}>
                <TextField size="small" fullWidth type="number" label="SGST" value={journalForm.sgst} onChange={(e) => setJournalForm((p) => ({ ...p, sgst: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 3 }}>
                <TextField size="small" fullWidth type="number" label="Cess" value={journalForm.cess} onChange={(e) => setJournalForm((p) => ({ ...p, cess: e.target.value }))} />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setJournalModal(false)} color="inherit">Cancel</Button>
          <Button variant="contained" disabled={busy || !journalForm.name.trim()} onClick={handleCreateJournal}>
            Save Journal
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

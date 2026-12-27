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
  MenuItem,
  Paper,
  Step,
  StepLabel,
  Stepper,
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
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LinkOffOutlinedIcon from '@mui/icons-material/LinkOffOutlined';
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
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

function periodBoundsIso(period) {
  if (!/^\d{6}$/.test(period || '')) return { fromDate: '', toDate: '' };
  const m = Number(period.slice(0, 2));
  const y = Number(period.slice(2));
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return {
    fromDate: `${y}-${mm}-01`,
    toDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

function docTaxTotals(d) {
  const taxableValue = (d.items || []).reduce((s, it) => s + Number(it.base_taxable_value ?? it.taxable_value ?? 0), 0);
  const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  return {
    doc_type: d.doc_type,
    name: d.name,
    taxable_value: round2(taxableValue),
    igst: round2(d.taxes?.igst),
    cgst: round2(d.taxes?.cgst),
    sgst: round2(d.taxes?.sgst),
    cess: round2((d.taxes?.cess || 0) + (d.taxes?.cess_non_advol || 0)),
    docstatus: d.docstatus ?? 1,
  };
}

function buildSampleGstr2bJson(gstin, period, purchaseDocs) {
  const bySupplier = new Map();
  for (const d of purchaseDocs) {
    if (d.doc_type !== 'purchase_invoice' || (d.docstatus ?? 1) !== 1) continue;
    const ctin = d.billing_address?.gstin;
    if (!ctin) continue;
    const t = docTaxTotals(d);
    const inv = {
      inum: d.bill_no || d.name,
      dt: (d.bill_date || d.posting_date || '').split('-').reverse().join('-'),
      val: Math.round((t.taxable_value + t.igst + t.cgst + t.sgst + t.cess) * 100) / 100,
      pos: (d.place_of_supply || '').slice(0, 2) || gstin.slice(0, 2),
      typ: 'R',
      rev: d.is_reverse_charge ? 'Y' : 'N',
      itcavl: 'Y',
      txval: t.taxable_value,
      igst: t.igst,
      cgst: t.cgst,
      sgst: t.sgst,
      cess: t.cess,
      items: [
        {
          num: 1,
          rt: Number(d.items?.[0]?.gst_rate || 18),
          txval: t.taxable_value,
          igst: t.igst,
          cgst: t.cgst,
          sgst: t.sgst,
          cess: t.cess,
        },
      ],
    };
    if (!bySupplier.has(ctin)) {
      bySupplier.set(ctin, { ctin, trdnm: d.party_name || ctin, supprd: period, inv: [] });
    }
    bySupplier.get(ctin).inv.push(inv);
  }
  const todayParts = new Date().toISOString().slice(0, 10).split('-').reverse().join('-');
  return {
    data: {
      gstin,
      rtnprd: period,
      gendt: todayParts,
      docdata: {
        b2b: [...bySupplier.values()],
      },
    },
  };
}

function matchChipStyle(status) {
  if (status === 'Reconciled' || status === 'Match Found') return { bgcolor: '#DCFCE7', color: '#15803D' };
  if (status === 'Mismatch') return { bgcolor: '#FEF3C7', color: '#B45309' };
  if (status === 'Only in Books') return { bgcolor: '#FFE4E6', color: '#BE123C' };
  if (status === 'Only in 2A/2B') return { bgcolor: '#DBEAFE', color: '#1D4ED8' };
  return { bgcolor: '#F1F5F9', color: '#475569' };
}

function errMsg(err, fallback = 'Request failed') {
  return err?.response?.data?.message || err?.displayMessage || err?.message || fallback;
}

const GSTR3B_FILING_STEPS = ['Saved Draft', 'Uploaded / Saved on Portal', 'Submitted', 'Liability Offset', 'Filed (EVC)'];

export function GstrAutomationPage({ onNavigate, onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [tab, setTab] = useState(0);
  const [selectedGstin, setSelectedGstin] = useState('');
  const [month, setMonth] = useState(currentMonthInput);
  const [explicitPeriod, setExplicitPeriod] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  const activeGstin = selectedGstin || gstins[0]?.gstin || '';
  const activePeriod = explicitPeriod || monthInputToPeriod(month) || '';
  const calendarMonthValue = periodToMonthInput(activePeriod) || month;
  const { fromDate, toDate } = useMemo(() => periodBoundsIso(activePeriod), [activePeriod]);

  // Tab 1: GSTR-2B Retrieval & Reconciliation state
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');

  // Tab 2: GSTR-3B Computation state
  const [filterBy, setFilterBy] = useState('Posting Date');
  const [strictCheck, setStrictCheck] = useState(false);
  const [showRaw3b, setShowRaw3b] = useState(false);

  // Tab 3: Books Check state
  const [tolerance, setTolerance] = useState('1');
  const [booksResultOverride, setBooksResultOverride] = useState(null);

  // Tab 4: GSTR-3B Portal Pipeline state
  const [portalOtp, setPortalOtp] = useState('');
  const [otpModal, setOtpModal] = useState(null); // { fn, successMsg, otp: '' }
  const [evcPan, setEvcPan] = useState('');
  const [evcOtp, setEvcOtp] = useState('');
  const [gstr3bOverride, setGstr3bOverride] = useState(null);

  // Tab 5: GSTR-1A Amendment state (#28)
  const [gstr1aIncludeAll, setGstr1aIncludeAll] = useState(false);
  const [gstr1aSimulate, setGstr1aSimulate] = useState(true);
  const [gstr1aEvc, setGstr1aEvc] = useState('');
  const [showRaw1a, setShowRaw1a] = useState(false);
  const [gstr1aOverride, setGstr1aOverride] = useState(null);

  const reconQuery = useQuery({
    queryKey: ['section4-recon', activeGstin, activePeriod, fromDate, toDate],
    enabled: Boolean(activeGstin && fromDate && toDate),
    queryFn: async () => {
      const [recRes, supRes] = await Promise.all([
        gstApi.listReconciliation({
          company_gstin: activeGstin,
          from_date: fromDate,
          to_date: toDate,
          gst_return: 'GSTR 2B',
        }),
        gstApi.listInwardSupplies({ gstin: activeGstin, return_period_2b: activePeriod }),
      ]);
      return {
        reconRows: Array.isArray(recRes) ? recRes : [],
        inwardSupplies: Array.isArray(supRes) ? supRes : [],
      };
    },
  });

  const savedReturnsQuery = useQuery({
    queryKey: ['section4-returns', activeGstin, activePeriod],
    enabled: Boolean(activeGstin && /^\d{6}$/.test(activePeriod)),
    queryFn: async () => {
      const histRes = await gstApi.listReturnHistory({ gstin: activeGstin });
      const items = histRes?.items || [];
      const latest3b = items.find((r) => r.return_type === 'GSTR3B' && r.period === activePeriod) || null;
      const latest1a = items.find((r) => r.return_type === 'GSTR1A' && r.period === activePeriod) || null;
      const latestBooks = items.find((r) => r.return_type === 'BOOKS_CHECK' && r.period === activePeriod) || null;
      const [detail3b, detail1a, detailBooks] = await Promise.all([
        latest3b ? gstApi.getReturnHistoryDetail('GSTR3B', activeGstin, activePeriod).catch(() => null) : null,
        latest1a ? gstApi.getReturnHistoryDetail('GSTR1A', activeGstin, activePeriod).catch(() => null) : null,
        latestBooks ? gstApi.getReturnHistoryDetail('BOOKS_CHECK', activeGstin, activePeriod).catch(() => null) : null,
      ]);
      return {
        returnLog: latest3b,
        returnLog1a: latest1a,
        gstr3bJson: detail3b?.data || null,
        gstr1aJson: detail1a?.data || null,
        booksResult: detailBooks?.data || null,
      };
    },
  });

  const reconRows = useMemo(() => reconQuery.data?.reconRows || [], [reconQuery.data]);
  const inwardSupplies = useMemo(() => reconQuery.data?.inwardSupplies || [], [reconQuery.data]);
  const reconPagination = usePagination(reconRows);
  const returnLog = savedReturnsQuery.data?.returnLog || null;
  const returnLog1a = savedReturnsQuery.data?.returnLog1a || null;
  const gstr3bJson =
    gstr3bOverride?.key === `${activeGstin}:${activePeriod}`
      ? gstr3bOverride.data
      : savedReturnsQuery.data?.gstr3bJson || null;
  const gstr1aState =
    gstr1aOverride?.key === `${activeGstin}:${activePeriod}`
      ? gstr1aOverride.data
      : savedReturnsQuery.data?.gstr1aJson
        ? { json: savedReturnsQuery.data.gstr1aJson, included_invoices: null, scope: 'saved' }
        : null;
  const booksResult =
    booksResultOverride?.key === `${activeGstin}:${activePeriod}`
      ? booksResultOverride.data
      : savedReturnsQuery.data?.booksResult || null;

  // --- Handlers: Tab 1 (GSTR-2B) ---
  const handleDownloadAckPdf = async (returnType) => {
    try {
      const blob = await gstApi.downloadReturnAckPdf(returnType, activeGstin, activePeriod);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${returnType}_ARN_${activeGstin}_${activePeriod}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, `Failed to download ${returnType} ARN PDF.`) });
    }
  };

  const handlePrepareGstr1a = async () => {
    if (!activeGstin || !/^\d{6}$/.test(activePeriod)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await gstApi.prepareGstr1a({
        gstin: activeGstin,
        period: activePeriod,
        include_all: gstr1aIncludeAll,
      });
      setGstr1aOverride({ key: `${activeGstin}:${activePeriod}`, data: res });
      await savedReturnsQuery.refetch();
      setFeedback({
        type: 'success',
        message: `Prepared GSTR-1A (${res?.scope}) with ${res?.included_invoices?.length ?? 0} invoice(s).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Failed to prepare GSTR-1A draft.') });
    } finally {
      setBusy(false);
    }
  };

  const handleFileGstr1a = async () => {
    if (!activeGstin || !/^\d{6}$/.test(activePeriod)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await gstApi.fileGstr1a({
        gstin: activeGstin,
        period: activePeriod,
        evc_otp: gstr1aEvc || undefined,
        simulate: gstr1aSimulate,
      });
      await savedReturnsQuery.refetch();
      setFeedback({
        type: 'success',
        message: `GSTR-1A filed! ARN: ${res?.ack_num}`,
      });
    } catch (err) {
      const code = err?.code || err?.response?.data?.code;
      if (code === 'OTP_REQUIRED') {
        setOtpModal({
          fn: () => gstApi.fileGstr1a({ gstin: activeGstin, period: activePeriod, evc_otp: gstr1aEvc, simulate: false }),
          successMsg: 'GSTR-1A filed via GST Portal!',
          otp: '',
        });
      } else {
        setFeedback({ type: 'error', message: errMsg(err, 'GSTR-1A filing failed.') });
      }
    } finally {
      setBusy(false);
    }
  };
  const handleRunRecon = async () => {
    if (!activeGstin || !fromDate) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await gstApi.runReconciliation({
        company_gstin: activeGstin,
        from_date: fromDate,
        to_date: toDate,
        gst_return: 'GSTR 2B',
      });
      await reconQuery.refetch();
      setFeedback({
        type: 'success',
        message: `2B Reconciliation complete: ${res?.matched ?? 0} newly matched pair(s).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Failed to run 2B reconciliation.') });
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSample2b = async () => {
    if (!activeGstin || !fromDate) return;
    setBusy(true);
    try {
      const res = await gstApi.listDocuments({
        company_gstin: activeGstin,
        from_date: fromDate,
        to_date: toDate,
        doc_type: 'purchase_invoice',
      });
      const docs = res?.items || (Array.isArray(res) ? res : []);
      if (!docs.length) {
        setFeedback({
          type: 'warning',
          message: `No Purchase Invoices found for ${activeGstin} in ${formatPeriodShort(activePeriod)} to build sample GSTR-2B.`,
        });
      }
      setImportJsonText(JSON.stringify(buildSampleGstr2bJson(activeGstin, activePeriod, docs), null, 2));
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Could not load purchase invoices.') });
    } finally {
      setBusy(false);
    }
  };

  const handleImport2bSubmit = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const parsed = JSON.parse(importJsonText);
      const res = await gstApi.importGstr2b(parsed);
      setImportOpen(false);
      await reconQuery.refetch();
      setFeedback({
        type: 'success',
        message: `Imported ${res?.created ?? 0} GSTR-2B inward supply row(s). Click "Run 2B Reconciliation" to match.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.name === 'SyntaxError' ? 'Invalid JSON syntax.' : errMsg(err, 'Import failed.') });
    } finally {
      setBusy(false);
    }
  };

  const handleReconAction = async (row, action) => {
    setBusy(true);
    setFeedback(null);
    try {
      await gstApi.applyReconciliationAction({
        inward_supply: row.inward_supply,
        purchase_invoice: row.purchase_invoice,
        action,
      });
      await reconQuery.refetch();
      setFeedback({ type: 'success', message: `Applied "${action}" on ${row.bill_no || row.purchase_invoice || row.inward_supply}.` });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Action failed.') });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async (row) => {
    if (!row.inward_supply) return;
    setBusy(true);
    setFeedback(null);
    try {
      await gstApi.unlinkReconciliation({ inward_supply: row.inward_supply });
      await reconQuery.refetch();
      setFeedback({ type: 'info', message: `Unlinked ${row.inward_supply}.` });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Unlink failed.') });
    } finally {
      setBusy(false);
    }
  };

  const handleExportReconExcel = async () => {
    if (!activeGstin || !fromDate) return;
    try {
      const blob = await gstApi.downloadPurchaseReconExcel({
        company_gstin: activeGstin,
        from_date: fromDate,
        to_date: toDate,
        gst_return: 'GSTR 2B',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GSTR2B_Recon_${activeGstin}_${activePeriod}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Excel download failed.') });
    }
  };

  // --- Handlers: Tab 2 (GSTR-3B Computation) ---
  const handleCompute3b = async () => {
    if (!activeGstin || !/^\d{6}$/.test(activePeriod)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await gstApi.computeGstr3b({
        gstin: activeGstin,
        period: activePeriod,
        filter_by: filterBy,
        strict: strictCheck,
      });
      setGstr3bOverride({ key: `${activeGstin}:${activePeriod}`, data: res });
      await savedReturnsQuery.refetch();
      setFeedback({
        type: 'success',
        message: `GSTR-3B tax liability computed and saved for ${formatPeriodShort(activePeriod)}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'GSTR-3B computation failed.') });
    } finally {
      setBusy(false);
    }
  };

  // --- Handlers: Tab 3 (Books Check #32) ---
  const handleRunBooksCheck = async (simulateMismatch = false) => {
    if (!activeGstin || !fromDate) return;
    setBusy(true);
    setFeedback(null);
    try {
      const docRes = await gstApi.listDocuments({
        company_gstin: activeGstin,
        from_date: fromDate,
        to_date: toDate,
      });
      const docs = docRes?.items || (Array.isArray(docRes) ? docRes : []);
      const ledger = docs.filter((d) => (d.docstatus ?? 1) === 1).map(docTaxTotals);
      if (simulateMismatch && ledger.length > 0) {
        ledger[0] = { ...ledger[0], igst: Math.round((ledger[0].igst + 100) * 100) / 100 };
      } else if (simulateMismatch && ledger.length === 0) {
        ledger.push({
          doc_type: 'sales_invoice',
          name: 'SIM-GL-MISMATCH',
          taxable_value: 1000,
          igst: 180,
          cgst: 0,
          sgst: 0,
          cess: 0,
        });
      }
      const res = await gstApi.runBooksCheck({
        gstin: activeGstin,
        period: activePeriod,
        ledger,
        tolerance: Number(tolerance) || 1,
      });
      setBooksResultOverride({ key: `${activeGstin}:${activePeriod}`, data: res });
      await savedReturnsQuery.refetch();
      setFeedback({
        type: res?.status === 'OK' ? 'success' : 'warning',
        message:
          res?.status === 'OK'
            ? 'Books Check OK: GL Ledger and GST Core are 100% in sync (strict filing unlocked).'
            : 'Books Check MISMATCH detected! Strict filing mode will block GSTR-1 / GSTR-3B submission until resolved.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Books check failed.') });
    } finally {
      setBusy(false);
    }
  };

  // --- Handlers: Tab 4 (Portal Actions for #29 / #30) ---
  const handlePortalAction = async (fn, successMsg) => {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      await Promise.all([reconQuery.refetch(), savedReturnsQuery.refetch()]);
      setFeedback({ type: 'success', message: successMsg });
    } catch (err) {
      const code = err?.code || err?.response?.data?.code;
      if (code === 'OTP_REQUIRED') {
        setOtpModal({ fn, successMsg, otp: '' });
      } else {
        setFeedback({ type: 'error', message: errMsg(err, 'Portal API call failed.') });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyModalOtpAndRetry = async () => {
    if (!otpModal || !otpModal.otp.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      await gstApi.portalVerifyOtp(activeGstin, otpModal.otp.trim());
      const { fn, successMsg } = otpModal;
      setOtpModal(null);
      await fn();
      await Promise.all([reconQuery.refetch(), savedReturnsQuery.refetch()]);
      setFeedback({ type: 'success', message: successMsg });
    } catch (err) {
      setFeedback({ type: 'error', message: errMsg(err, 'Portal OTP verification failed.') });
    } finally {
      setBusy(false);
    }
  };

  const reconSummary = useMemo(() => {
    const isAccepted = (r) => ['Reconciled', 'Match Found'].includes(r.match_status) || ['Reconciled', 'Accept'].includes(r.action);
    const isResolved = (r) => ['Reconciled', 'Ignored', 'Accept', 'Ignore'].includes(r.action);
    const matched = reconRows.filter(isAccepted).length;
    const onlyBooks = reconRows.filter((r) => r.match_status === 'Only in Books' && !isResolved(r)).length;
    const only2b = reconRows.filter((r) => r.match_status === 'Only in 2A/2B' && !isResolved(r)).length;
    const mismatch = reconRows.filter((r) => r.match_status === 'Mismatch' && !isResolved(r)).length;
    const ignored = reconRows.filter((r) => r.action === 'Ignored' || r.action === 'Ignore').length;
    return { total: reconRows.length, matched, onlyBooks, only2b, mismatch, ignored };
  }, [reconRows]);

  // Derived GSTR-3B summary numbers
  const g3bSummary = useMemo(() => {
    if (!gstr3bJson) return null;
    const sup = gstr3bJson.sup_details || {};
    const rows31 = [
      { key: '3.1(a)', label: 'Outward taxable supplies (other than zero/nil/exempt)', ...(sup.osup_det || {}) },
      { key: '3.1(b)', label: 'Outward taxable supplies (zero rated)', ...(sup.osup_zero || {}) },
      { key: '3.1(c)', label: 'Other outward supplies (Nil rated, exempted)', ...(sup.osup_nil_exmp || {}) },
      { key: '3.1(d)', label: 'Inward supplies (liable to reverse charge)', ...(sup.isup_rev || {}) },
      { key: '3.1(e)', label: 'Non-GST outward supplies', ...(sup.osup_nongst || {}) },
    ];
    const sumHead = (arr, k) => arr.reduce((s, r) => s + Number(r[k] || 0), 0);
    const outTax = ['iamt', 'camt', 'samt', 'csamt'].reduce(
      (s, k) => s + Number(sup.osup_det?.[k] || 0) + Number(sup.osup_zero?.[k] || 0),
      0,
    );
    const rcmTax = ['iamt', 'camt', 'samt', 'csamt'].reduce((s, k) => s + Number(sup.isup_rev?.[k] || 0), 0);
    const itcNet = gstr3bJson.itc_elg?.itc_net || {};
    const netItc = ['iamt', 'camt', 'samt', 'csamt'].reduce((s, k) => s + Number(itcNet[k] || 0), 0);
    const netPayable = Math.max(0, outTax - netItc) + rcmTax;
    return {
      rows31,
      outwardTaxable: sumHead(rows31, 'txval'),
      outputPlusRcm: outTax + rcmTax,
      netItc,
      netPayable,
      itcAvl: gstr3bJson.itc_elg?.itc_avl || [],
      itcRev: gstr3bJson.itc_elg?.itc_rev || [],
      itcNet,
      itcInelg: gstr3bJson.itc_elg?.itc_inelg || [],
    };
  }, [gstr3bJson]);

  const gstr3bStepIndex = useMemo(() => {
    const st = returnLog?.status;
    if (st === 'Filed') return 5;
    if (st === 'Offset') return 4;
    if (st === 'Submitted') return 3;
    if (st === 'Saved on Portal') return 2;
    if (gstr3bJson || st === 'Generated') return 1;
    return 0;
  }, [returnLog, gstr3bJson]);

  return (
    <Box>
      {/* Header */}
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
          <AutoAwesomeOutlinedIcon sx={{ color: 'primary.main', fontSize: 26 }} />
          <Typography variant="h4">GST Return Automation (Section 4)</Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, ml: 'auto', flexShrink: 0 }}>
          <Button size="small" variant="outlined" onClick={() => onNavigate?.('return-history')}>
            Return History
          </Button>
          <Button size="small" variant="outlined" onClick={() => onNavigate?.('month-end')}>
            Month-End Wizard
          </Button>
        </Box>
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
            Register at least one company GSTIN first to automate GSTR-2B reconciliation, Books Check, and GSTR-3B filing.
          </Alert>
        </Box>
      )}

      {/* Shared Filter Bar */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 5 }}>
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
          <Grid size={{ xs: 6, md: 2 }}>
            <TextField
              fullWidth
              size="small"
              label="Tax Period"
              value={activePeriod}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                setExplicitPeriod(v);
                const mInput = periodToMonthInput(v);
                if (mInput) setMonth(mInput);
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <Chip
              label={`${formatPeriodShort(activePeriod)} · ${fromDate || '—'}`}
              size="small"
              variant="outlined"
              sx={{ width: '100%', justifyContent: 'center', fontWeight: 600 }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* 5 Section-4 Tabs */}
      <Paper variant="outlined" sx={{ mb: 2.5, px: 1 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="1. GSTR-2B & Purchase Recon (#29)" />
          <Tab label="2. Automated Tax & GSTR-3B (#31)" />
          <Tab label="3. Books Check Validation (#32)" />
          <Tab label="4. GSTR-3B Portal Filing (#30)" />
          <Tab label="5. GSTR-1A Amendments (#28)" />
        </Tabs>
      </Paper>

      {/* TAB 1 (#29): GSTR-2B Retrieval & Reconciliation */}
      {tab === 0 && (
        <Box>
          <Alert severity="info" sx={{ mb: 2, borderRadius: 2.5 }}>
            <strong>How #29 Works:</strong> Download from GST Portal or Import GSTR-2B JSON into <code>gst_inward_supply</code>, then run Reconciliation to match supplier bills against your Purchase Invoices in <code>gst_transactions</code> and freeze ITC claim periods.
          </Alert>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center', mb: 2.5 }}>
            <Button
              size="small"
              variant="contained"
              startIcon={<PlayArrowOutlinedIcon />}
              disabled={busy || !activeGstin}
              onClick={handleRunRecon}
            >
              Run 2B Reconciliation
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<UploadFileOutlinedIcon />}
              disabled={busy || !activeGstin}
              onClick={() => setImportOpen(true)}
            >
              Import GSTR-2B JSON
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<CloudDownloadOutlinedIcon />}
              disabled={busy || !activeGstin}
              onClick={() =>
                handlePortalAction(
                  () => gstApi.portalDownloadGstr2b({ gstin: activeGstin, period: activePeriod }),
                  `Downloaded GSTR-2B from GST Portal for ${formatPeriodShort(activePeriod)}.`,
                )
              }
            >
              Portal Download 2B
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<SyncOutlinedIcon />}
              disabled={busy || !activeGstin}
              onClick={() =>
                handlePortalAction(
                  () => gstApi.portalRegenerateGstr2b({ gstin: activeGstin, period: activePeriod }),
                  `Triggered GSTR-2B regeneration on portal for ${formatPeriodShort(activePeriod)}.`,
                )
              }
            >
              Regenerate 2B
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<DownloadOutlinedIcon />}
              disabled={!activeGstin}
              onClick={handleExportReconExcel}
              sx={{ ml: 'auto' }}
            >
              Recon Excel
            </Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  2B Inward Rows Saved
                </Typography>
                <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {inwardSupplies.length}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F0FDF4', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Matched / Reconciled
                </Typography>
                <Typography component="div" variant="h4" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {reconSummary.matched}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFF1F2', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Only in Books (ITC Risk)
                </Typography>
                <Typography component="div" variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                  {reconSummary.onlyBooks}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FFFBEB', borderColor: 'transparent' }}>
                <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">
                  Only in 2B / Mismatch
                </Typography>
                <Typography component="div" variant="h4" fontWeight={700} sx={{ mt: 0.5, color: '#B45309', fontVariantNumeric: 'tabular-nums' }}>
                  {reconSummary.only2b + reconSummary.mismatch}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <TableContainer component={Paper} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Bill / Supplier GSTIN</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Books Doc</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>2B Record</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Books Taxable</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">2B Taxable</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Match Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reconRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No reconciliation rows for {activeGstin || '—'} ({formatPeriodShort(activePeriod)}). Import GSTR-2B JSON or record Purchase Invoices, then click &ldquo;Run 2B Reconciliation&rdquo;.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
                {reconPagination.pagedItems.map((row, idx) => {
                  const style = matchChipStyle(row.match_status);
                  const isAccepted = row.action === 'Reconciled' || row.action === 'Accept';
                  const isIgnored = row.action === 'Ignored' || row.action === 'Ignore';
                  return (
                    <TableRow key={`${row.inward_supply || ''}-${row.purchase_invoice || ''}-${idx}`} hover>
                      <TableCell>
                        <Typography component="div" variant="body2" fontWeight={700}>
                          {row.bill_no || '—'} ({row.bill_date || '—'})
                        </Typography>
                        <Typography component="div" variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {row.supplier_gstin || 'Unregistered'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                        {row.purchase_invoice || '—'}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.76rem' }}>
                        {row.inward_supply || '—'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {row.books ? fmt(row.books.taxable_value) : '—'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {row.inward ? fmt(row.inward.taxable_value) : '—'}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.4 }}>
                          <Chip label={row.match_status} size="small" sx={{ bgcolor: style.bgcolor, color: style.color, fontWeight: 700 }} />
                          {row.action && !['No Action', 'Unreconciled', 'Pending'].includes(row.action) && (
                            <Chip
                              size="small"
                              variant="outlined"
                              color={isAccepted ? 'success' : isIgnored ? 'default' : 'primary'}
                              label={`Action: ${row.action}`}
                              sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.75 }}>
                          <Button size="small" variant="outlined" color="success" disabled={busy || isAccepted} onClick={() => handleReconAction(row, 'Accept')}>
                            Accept
                          </Button>
                          <Button size="small" variant="outlined" color="inherit" disabled={busy || isIgnored} onClick={() => handleReconAction(row, 'Ignore')}>
                            Ignore
                          </Button>
                          {(isAccepted || isIgnored) && (
                            <Button size="small" variant="text" color="inherit" disabled={busy} onClick={() => handleReconAction(row, 'Pending')}>
                              Reset
                            </Button>
                          )}
                          {row.inward_supply && row.purchase_invoice && (
                            <Button size="small" variant="outlined" color="warning" startIcon={<LinkOffOutlinedIcon />} disabled={busy} onClick={() => handleUnlink(row)}>
                              Unlink
                            </Button>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <SmartPagination pagination={reconPagination} />
          </TableContainer>
        </Box>
      )}

      {/* TAB 2 (#31): Automated Tax Liability & GSTR-3B Computation */}
      {tab === 1 && (
        <Box>
          <Alert severity="info" sx={{ mb: 2, borderRadius: 2.5 }}>
            <strong>How #31 Works:</strong> Computes Table 3.1 (Outward Sales + RCM), Table 4 (Eligible ITC vs Section 17(5) Reversal), and Net Cash Payable directly from <code>gst_transactions</code> and saves the draft to <code>gst_return_log</code>.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
                <TextField
                  select
                  size="small"
                  label="ITC Period Filter"
                  value={filterBy}
                  onChange={(e) => setFilterBy(e.target.value)}
                  sx={{ minWidth: 190 }}
                >
                  <MenuItem value="Posting Date">Posting Date</MenuItem>
                  <MenuItem value="ITC Claim Period">ITC Claim Period</MenuItem>
                </TextField>

                <FormControlLabel
                  sx={{ m: 0 }}
                  control={<Switch size="small" checked={strictCheck} onChange={(e) => setStrictCheck(e.target.checked)} />}
                  label={<Typography variant="body2" sx={{ ml: 0.75 }}>Strict Mode (Require Books Check OK)</Typography>}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                {gstr3bJson && (
                  <Button size="small" variant="outlined" onClick={() => setShowRaw3b((s) => !s)}>
                    {showRaw3b ? 'Hide Raw JSON' : 'Inspect JSON'}
                  </Button>
                )}
                <Button size="small" variant="contained" startIcon={<AutoAwesomeOutlinedIcon />} disabled={busy || !activeGstin} onClick={handleCompute3b}>
                  Compute &amp; Save GSTR-3B
                </Button>
              </Box>
            </Box>
          </Paper>

          {!g3bSummary ? (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
              <Typography fontWeight={700} sx={{ mb: 0.75 }}>
                No GSTR-3B Computed Yet for {activeGstin || '—'} ({formatPeriodShort(activePeriod)})
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Click &ldquo;Compute &amp; Save GSTR-3B&rdquo; to calculate Outward Tax, Eligible ITC, and Net Cash Payable.
              </Typography>
              <Button variant="contained" onClick={handleCompute3b} disabled={busy || !activeGstin}>
                Compute &amp; Save GSTR-3B
              </Button>
            </Paper>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#EFF6FF', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Outward &amp; RCM Taxable</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.outwardTaxable)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#FEF3C7', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Gross Output + RCM Tax</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.outputPlusRcm)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#DCFCE7', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Net Eligible ITC (4C)</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.netItc)}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F5F3FF', borderColor: 'transparent' }}>
                    <Typography component="div" variant="caption" fontWeight={700} color="text.secondary">Estimated Net Payable</Typography>
                    <Typography component="div" variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.netPayable)}</Typography>
                  </Paper>
                </Grid>
              </Grid>

              {showRaw3b && (
                <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F172A', color: '#E2E8F0' }}>
                  <Box component="pre" sx={{ m: 0, maxHeight: 320, overflow: 'auto', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                    {JSON.stringify(gstr3bJson, null, 2)}
                  </Box>
                </Paper>
              )}

              <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
                <Box sx={{ px: 2, py: 1.25, bgcolor: '#F8FAFC', borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Typography fontWeight={700} fontSize="0.9rem">Table 3.1 — Outward Supplies &amp; Inward Reverse Charge</Typography>
                </Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Nature of Supplies</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Taxable Value</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">IGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">CGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">SGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Cess</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {g3bSummary.rows31.map((r) => (
                        <TableRow key={r.key} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>{r.key} {r.label}</Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.txval)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.iamt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.camt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.samt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.csamt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>

              <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
                <Box sx={{ px: 2, py: 1.25, bgcolor: '#F8FAFC', borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Typography fontWeight={700} fontSize="0.9rem">Table 4 — Eligible ITC</Typography>
                </Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>ITC Section</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">IGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">CGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">SGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Cess</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {g3bSummary.itcAvl.map((r) => (
                        <TableRow key={`avl-${r.ty}`} hover>
                          <TableCell>4(A) ITC Available — <strong>{r.ty}</strong></TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.iamt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.camt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.samt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.csamt)}</TableCell>
                        </TableRow>
                      ))}
                      {g3bSummary.itcRev.map((r) => (
                        <TableRow key={`rev-${r.ty}`} hover>
                          <TableCell sx={{ color: 'error.main' }}>4(B) ITC Reversed — <strong>{r.ty}</strong></TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.iamt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.camt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.samt)}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(r.csamt)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow sx={{ bgcolor: '#F0FDF4' }}>
                        <TableCell sx={{ fontWeight: 700, color: '#15803D' }}>4(C) Net ITC Available</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.itcNet.iamt)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.itcNet.camt)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.itcNet.sgst ?? g3bSummary.itcNet.samt)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmt(g3bSummary.itcNet.csamt)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Box>
          )}
        </Box>
      )}

      {/* TAB 3 (#32): Return Validation Before Submission (Books Check Strict Mode) */}
      {tab === 2 && (
        <Box>
          <Alert severity="info" sx={{ mb: 2, borderRadius: 2.5 }}>
            <strong>How #32 Works:</strong> Before submitting GSTR-1 / GSTR-3B (<code>strict=true</code>), <code>assertBooksInSync</code> checks the latest <code>BOOKS_CHECK</code> record. Any missing invoice or tax mismatch blocks filing until re-verified.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2, mb: 2.5 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
              <TextField
                size="small"
                label="Rounding Tolerance (₹)"
                value={tolerance}
                onChange={(e) => setTolerance(e.target.value)}
                sx={{ width: 180 }}
              />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
                <Button
                  size="small"
                  variant="outlined"
                  color="warning"
                  startIcon={<WarningAmberRoundedIcon />}
                  disabled={busy || !activeGstin}
                  onClick={() => handleRunBooksCheck(true)}
                >
                  Simulate ₹100 GL Mismatch
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  startIcon={<GppGoodOutlinedIcon />}
                  disabled={busy || !activeGstin}
                  onClick={() => handleRunBooksCheck(false)}
                >
                  Run Strict Books Check (Sync)
                </Button>
              </Box>
            </Box>
          </Paper>

          {!booksResult ? (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
              <Typography fontWeight={700} sx={{ mb: 0.75 }}>
                No Books Check Run Yet for {activeGstin || '—'} ({formatPeriodShort(activePeriod)})
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Click &ldquo;Run Strict Books Check (Sync)&rdquo; to verify GL ledger vs GST Core, or simulate a mismatch to test strict filing blocking.
              </Typography>
              <Button variant="contained" onClick={() => handleRunBooksCheck(false)} disabled={busy || !activeGstin}>
                Run Books Check Now
              </Button>
            </Paper>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  bgcolor: booksResult.status === 'OK' ? '#F0FDF4' : '#FFF1F2',
                  borderColor: booksResult.status === 'OK' ? '#16A34A' : '#E11D48',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {booksResult.status === 'OK' ? <CheckCircleOutlinedIcon color="success" /> : <WarningAmberRoundedIcon color="error" />}
                  <Box>
                    <Typography fontWeight={700} color={booksResult.status === 'OK' ? '#166534' : '#9F1239'}>
                      {booksResult.status === 'OK' ? 'OK — Books & GST Core In Sync (Filing Unlocked)' : 'MISMATCH — Strict Mode Blocks Return Filing'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Missing in GST: {booksResult.missing_in_gst?.length ?? 0} · Missing in Books: {booksResult.missing_in_books?.length ?? 0} · Value Differences: {booksResult.differences?.length ?? 0}
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  size="small"
                  label={booksResult.status}
                  color={booksResult.status === 'OK' ? 'success' : 'error'}
                  sx={{ fontWeight: 700 }}
                />
              </Paper>

              <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                        <TableCell sx={{ fontWeight: 700 }}>Side</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Taxable Value</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">IGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">CGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">SGST</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Cess</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>NDE Books GL Ledger</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.books?.taxable_value)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.books?.igst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.books?.cgst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.books?.sgst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.books?.cess)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>GST Core (gst_transactions)</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.gst?.taxable_value)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.gst?.igst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.gst?.cgst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.gst?.sgst)}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(booksResult.totals?.gst?.cess)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>

              {(booksResult.differences?.length > 0 || booksResult.missing_in_gst?.length > 0 || booksResult.missing_in_books?.length > 0) && (
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" fontWeight={700} color="error.main" sx={{ mb: 1 }}>
                    Discrepancies Blocking Submission
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                    {(booksResult.differences || []).map((d) => (
                      <Typography key={`diff-${d.doc_type}-${d.name}`} variant="body2">
                        • <strong>{d.name}</strong> ({d.doc_type}) differs by {JSON.stringify(d.difference)}
                      </Typography>
                    ))}
                    {(booksResult.missing_in_gst || []).map((m) => (
                      <Typography key={`mgst-${m.doc_type}-${m.name}`} variant="body2">
                        • <strong>{m.name}</strong> ({m.doc_type}) missing in GST Core
                      </Typography>
                    ))}
                    {(booksResult.missing_in_books || []).map((m) => (
                      <Typography key={`mbooks-${m.doc_type}-${m.name}`} variant="body2">
                        • <strong>{m.name}</strong> ({m.doc_type}) missing in NDE Books GL
                      </Typography>
                    ))}
                  </Box>
                </Paper>
              )}
            </Box>
          )}
        </Box>
      )}

      {/* TAB 4 (#30): GSTR-3B Preparation & Filing (Save -> Submit -> Offset -> File EVC) */}
      {tab === 3 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Alert
            severity="info"
            sx={{ borderRadius: 2.5 }}
            action={
              <Button size="small" color="inherit" startIcon={<RocketLaunchOutlinedIcon />} onClick={() => onNavigate?.('month-end')}>
                Open Month-End Wizard
              </Button>
            }
          >
            <strong>How #30 Works:</strong> Official GST Portal sequence: <strong>Save &rarr; Submit &rarr; Offset &rarr; File (EVC)</strong>. Live portal actions require GSP Returns credentials; without a live GSP key, run the simulated filing end-to-end inside the Month-End Wizard.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                GSTR-3B Filing Lifecycle ({activeGstin || '—'} · {formatPeriodShort(activePeriod)})
              </Typography>
              <Chip
                size="small"
                label={returnLog?.status || 'Not Started'}
                color={returnLog?.status === 'Filed' ? 'success' : 'primary'}
                sx={{ fontWeight: 700 }}
              />
            </Box>
            <Stepper activeStep={gstr3bStepIndex} alternativeLabel sx={{ overflowX: 'auto' }}>
              {GSTR3B_FILING_STEPS.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
          </Paper>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                  Step 0: Portal Session (OTP) &amp; Stages 1–3
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 2 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<KeyOutlinedIcon />}
                    disabled={busy || !activeGstin}
                    onClick={async () => {
                      setBusy(true);
                      setFeedback(null);
                      try {
                        await gstApi.portalRequestOtp(activeGstin);
                        setFeedback({ type: 'success', message: `OTP sent for ${activeGstin} (Mock GSTN OTP: 575757).` });
                      } catch (err) {
                        const code = err?.code || err?.response?.data?.code;
                        if (code === 'OTP_REQUIRED') {
                          setFeedback({ type: 'info', message: `OTP sent for ${activeGstin}. Enter OTP below (Mock GSTN OTP: 575757).` });
                        } else {
                          setFeedback({ type: 'error', message: errMsg(err, 'OTP request failed.') });
                        }
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Request OTP
                  </Button>
                  <TextField
                    size="small"
                    label="Portal OTP"
                    value={portalOtp}
                    onChange={(e) => setPortalOtp(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ width: 150 }}
                  />
                  <Button
                    size="small"
                    variant="contained"
                    disabled={busy || !activeGstin || !portalOtp.trim()}
                    onClick={() => handlePortalAction(() => gstApi.portalVerifyOtp(activeGstin, portalOtp), 'GST Portal OTP verified.')}
                  >
                    Verify OTP
                  </Button>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={busy || !activeGstin}
                    onClick={() =>
                      handlePortalAction(
                        () => gstApi.portalGstr3bSave({ gstin: activeGstin, period: activePeriod, filter_by: filterBy }),
                        'GSTR-3B saved to GST Portal.',
                      )
                    }
                  >
                    1. Save to Portal
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={busy || !activeGstin}
                    onClick={() =>
                      handlePortalAction(
                        () => gstApi.portalGstr3bSubmit({ gstin: activeGstin, period: activePeriod }),
                        'GSTR-3B submitted on GST Portal.',
                      )
                    }
                  >
                    2. Submit
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AccountBalanceWalletOutlinedIcon />}
                    disabled={busy || !activeGstin}
                    onClick={() =>
                      handlePortalAction(
                        () => gstApi.portalGstr3bOffset({ gstin: activeGstin, period: activePeriod }),
                        'GSTR-3B liability offset completed.',
                      )
                    }
                  >
                    3. Offset Liability
                  </Button>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => onNavigate?.('itc-management')}
                  >
                    Open Rule 88A Set-Off
                  </Button>
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                  Stage 4: File GSTR-3B with EVC &amp; Status Override
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center', mb: 2 }}>
                  <TextField
                    size="small"
                    label="Signatory PAN"
                    placeholder={activeGstin ? activeGstin.slice(2, 12) : 'AAACI1195H'}
                    value={evcPan}
                    onChange={(e) => setEvcPan(e.target.value.toUpperCase())}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ width: 165 }}
                  />
                  <TextField
                    size="small"
                    label="EVC OTP"
                    placeholder="e.g., 654321"
                    value={evcOtp}
                    onChange={(e) => setEvcOtp(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ width: 145 }}
                  />
                  <Button
                    size="small"
                    variant="contained"
                    color="secondary"
                    startIcon={<VerifiedUserOutlinedIcon />}
                    disabled={busy || !activeGstin || !evcOtp.trim()}
                    onClick={() =>
                      handlePortalAction(
                        () =>
                          gstApi.portalGstr3bFile({
                            gstin: activeGstin,
                            period: activePeriod,
                            pan: evcPan || activeGstin.slice(2, 12),
                            evc_otp: evcOtp,
                          }),
                        'GSTR-3B signed with EVC and filed!',
                      )
                    }
                  >
                    4. File with EVC
                  </Button>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" color="text.secondary">
                    Local Filing Status (for ITC Claim Period):
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    disabled={busy || !activeGstin}
                    onClick={() =>
                      handlePortalAction(
                        () => gstApi.setGstr3bFilingStatus({ gstin: activeGstin, period: activePeriod, status: 'Filed' }),
                        'Marked GSTR-3B filing status as Filed.',
                      )
                    }
                  >
                    Mark Filed
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    disabled={busy || !activeGstin}
                    onClick={() =>
                      handlePortalAction(
                        () => gstApi.setGstr3bFilingStatus({ gstin: activeGstin, period: activePeriod, status: 'Not Filed' }),
                        'Marked GSTR-3B filing status as Not Filed.',
                      )
                    }
                  >
                    Mark Not Filed
                  </Button>
                  {(returnLog?.ack_num || returnLog?.status === 'Filed') && (
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      startIcon={<DownloadOutlinedIcon />}
                      onClick={() => handleDownloadAckPdf('GSTR3B')}
                    >
                      Download 3B ARN PDF
                    </Button>
                  )}
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* TAB 5 (#28): GSTR-1A Amendment Return */}
      {tab === 4 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Alert severity="info" sx={{ borderRadius: 2.5 }}>
            <strong>How #28 Works:</strong> Form <strong>GSTR-1A</strong> lets you add or amend outward supplies for the same tax period <em>after GSTR-1</em> and <em>before GSTR-3B filing</em>, updating your return history and generating a downloadable ARN PDF.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
              <FormControlLabel
                sx={{ m: 0 }}
                control={<Switch size="small" checked={gstr1aIncludeAll} onChange={(e) => setGstr1aIncludeAll(e.target.checked)} />}
                label={<Typography variant="body2" sx={{ ml: 0.75 }}>Include All Outward Sales (instead of delta since GSTR-1)</Typography>}
              />

              <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                {gstr1aState?.json && (
                  <Button size="small" variant="outlined" onClick={() => setShowRaw1a((s) => !s)}>
                    {showRaw1a ? 'Hide JSON' : 'Inspect JSON'}
                  </Button>
                )}
                <Button size="small" variant="contained" startIcon={<AutoAwesomeOutlinedIcon />} disabled={busy || !activeGstin} onClick={handlePrepareGstr1a}>
                  Prepare &amp; Save GSTR-1A Draft
                </Button>
              </Box>
            </Box>
          </Paper>

          {!gstr1aState ? (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
              <Typography fontWeight={700} sx={{ mb: 0.75 }}>
                No GSTR-1A Prepared Yet for {activeGstin || '—'} ({formatPeriodShort(activePeriod)})
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Click &ldquo;Prepare &amp; Save GSTR-1A Draft&rdquo; to detect invoices added or modified since GSTR-1 (or include all outward sales).
              </Typography>
              <Button variant="contained" onClick={handlePrepareGstr1a} disabled={busy || !activeGstin}>
                Prepare &amp; Save GSTR-1A Draft
              </Button>
            </Paper>
          ) : (
            <>
              <Paper variant="outlined" sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>
                      GSTR-1A Draft Ready ({formatPeriodShort(activePeriod)})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Status: <strong>{returnLog1a?.status || 'Generated'}</strong>
                      {returnLog1a?.ack_num ? ` · ARN: ${returnLog1a.ack_num}` : ''}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    color={returnLog1a?.status === 'Filed' ? 'success' : 'primary'}
                    label={returnLog1a?.status || 'Generated'}
                    sx={{ fontWeight: 700 }}
                  />
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                  <FormControlLabel
                    sx={{ m: 0 }}
                    control={<Switch size="small" checked={gstr1aSimulate} onChange={(e) => setGstr1aSimulate(e.target.checked)} />}
                    label={<Typography variant="body2" sx={{ ml: 0.75 }}>Simulate Filing</Typography>}
                  />
                  {!gstr1aSimulate && (
                    <TextField
                      size="small"
                      label="EVC OTP"
                      placeholder="e.g., 654321"
                      value={gstr1aEvc}
                      onChange={(e) => setGstr1aEvc(e.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                      sx={{ width: 140 }}
                    />
                  )}
                  <Button
                    size="small"
                    variant="contained"
                    color="secondary"
                    startIcon={<VerifiedUserOutlinedIcon />}
                    disabled={busy || !activeGstin}
                    onClick={handleFileGstr1a}
                  >
                    {returnLog1a?.status === 'Filed' ? 'Re-file GSTR-1A' : 'File GSTR-1A'}
                  </Button>
                  {(returnLog1a?.ack_num || returnLog1a?.status === 'Filed') && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="success"
                      startIcon={<DownloadOutlinedIcon />}
                      onClick={() => handleDownloadAckPdf('GSTR1A')}
                    >
                      Download 1A ARN PDF
                    </Button>
                  )}
                </Box>
              </Paper>

              {Array.isArray(gstr1aState.included_invoices) && (
                <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
                  <Box sx={{ px: 2, py: 1.25, bgcolor: '#F8FAFC', borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Typography fontWeight={700} fontSize="0.9rem">
                      Included Invoices ({gstr1aState.included_invoices.length} · {gstr1aState.scope})
                    </Typography>
                  </Box>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Invoice No</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Party Name</TableCell>
                          <TableCell sx={{ fontWeight: 700 }} align="right">Invoice Value</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {!gstr1aState.included_invoices.length && (
                          <TableRow>
                            <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                              <Typography variant="body2" color="text.secondary">
                                No new or modified invoices found since GSTR-1. Toggle &ldquo;Include All Outward Sales&rdquo; to include existing invoices for testing.
                              </Typography>
                            </TableCell>
                          </TableRow>
                        )}
                        {gstr1aState.included_invoices.map((inv) => (
                          <TableRow key={inv.name} hover>
                            <TableCell sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{inv.name}</TableCell>
                            <TableCell>{inv.posting_date}</TableCell>
                            <TableCell>{inv.party_name}</TableCell>
                            <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(inv.grand_total)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              )}

              {showRaw1a && (
                <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F172A', color: '#E2E8F0' }}>
                  <Box component="pre" sx={{ m: 0, maxHeight: 320, overflow: 'auto', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                    {JSON.stringify(gstr1aState.json, null, 2)}
                  </Box>
                </Paper>
              )}
            </>
          )}
        </Box>
      )}

      {/* Import GSTR-2B Dialog */}
      <Dialog open={importOpen} onClose={() => setImportOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Import GSTR-2B JSON ({activeGstin} · {formatPeriodShort(activePeriod)})
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Paste GST Portal GSTR-2B JSON below, or load a sample generated from your posted Purchase Invoices to test matching.
            </Typography>
            <Button size="small" variant="outlined" startIcon={<FactCheckOutlinedIcon />} disabled={busy || !activeGstin} onClick={handleLoadSample2b}>
              Load Sample from Purchases
            </Button>
          </Box>
          <TextField
            multiline
            rows={12}
            fullWidth
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder='{ "data": { "gstin": "...", "rtnprd": "122026", "docdata": { "b2b": [] } } }'
            slotProps={{ input: { sx: { fontFamily: 'monospace', fontSize: '0.78rem' } } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setImportOpen(false)} color="inherit">Cancel</Button>
          <Button variant="contained" disabled={busy || !importJsonText.trim()} onClick={handleImport2bSubmit}>
            Import GSTR-2B
          </Button>
        </DialogActions>
      </Dialog>

      {/* Portal OTP Session Dialog (opened automatically on 428 OTP_REQUIRED) */}
      <Dialog open={Boolean(otpModal)} onClose={() => setOtpModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>GST Portal OTP Required</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Verify an OTP session for <strong>{activeGstin}</strong> to connect to GST Returns API. (Dev Mock GSTN OTP: <strong>575757</strong>)
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TextField
              size="small"
              fullWidth
              label="Portal OTP"
              placeholder="e.g., 575757"
              value={otpModal?.otp || ''}
              onChange={(e) => setOtpModal((prev) => (prev ? { ...prev, otp: e.target.value } : prev))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button
              size="small"
              variant="outlined"
              disabled={busy || !activeGstin}
              onClick={async () => {
                try {
                  await gstApi.portalRequestOtp(activeGstin);
                  setFeedback({ type: 'info', message: `OTP sent for ${activeGstin} (Mock GSTN OTP: 575757).` });
                } catch (err) {
                  const code = err?.code || err?.response?.data?.code;
                  if (code === 'OTP_REQUIRED') {
                    setFeedback({ type: 'info', message: `OTP sent for ${activeGstin}. Enter 575757 in Mock mode.` });
                  } else {
                    setFeedback({ type: 'error', message: errMsg(err, 'OTP request failed.') });
                  }
                }
              }}
              sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              Send OTP
            </Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setOtpModal(null)} color="inherit">Cancel</Button>
          <Button
            variant="contained"
            disabled={busy || !otpModal?.otp?.trim()}
            onClick={handleVerifyModalOtpAndRetry}
          >
            Verify &amp; Continue
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

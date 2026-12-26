import { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { gstApi } from '../api/gstApi.js';
import { DOC_TYPE_OPTIONS } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import { useGstSettings } from '../hooks/useGstSettings.js';
import {
  useBulkJobs,
  useCalculateDocument,
  useCancelDocument,
  useCancelEInvoice,
  useCancelEWaybill,
  useDocuments,
  useEInvoicePayload,
  useEwbValidity,
  useExtendEWaybill,
  useGenerateEInvoice,
  useGenerateEWaybill,
  useSaveDocument,
  useStartBulkGeneration,
  useUpdateEWaybillTransporter,
  useUpdateEWaybillVehicle,
} from '../hooks/useDocuments.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { BulkEInvoiceDialog } from '../components/documents/BulkEInvoiceDialog.jsx';
import { EwbHistoryDialog } from '../components/documents/EwbHistoryDialog.jsx';
import { DocumentFormDialog } from '../components/documents/DocumentFormDialog.jsx';
import {
  CancelDocumentDialog,
  CancelReasonDialog,
  DocumentDetailDialog,
  EINV_CANCEL_REASONS,
  EWB_CANCEL_REASONS,
  ExtendValidityDialog,
  UpdateTransporterDialog,
  UpdateVehicleDialog,
} from '../components/documents/DocumentActionsDialogs.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;

const DOC_TYPE_LABELS = Object.fromEntries(DOC_TYPE_OPTIONS.map((o) => [o.value, o.label]));

const DOC_TYPE_STYLE = {
  sales_invoice: { bgcolor: '#DBEAFE', color: '#1D4ED8' },
  purchase_invoice: { bgcolor: '#FEF3C7', color: '#B45309' },
  delivery_note: { bgcolor: '#CCFBF1', color: '#0F766E' },
  purchase_receipt: { bgcolor: '#EDE9FE', color: '#6D28D9' },
  bill_of_entry: { bgcolor: '#E2E8F0', color: '#334155' },
};

function formatDateShort(iso) {
  if (!iso || typeof iso !== 'string') return '—';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso;
}

function StatusPill({ tone, icon, label, tooltip, onClick }) {
  const styles = {
    success: { bgcolor: '#DCFCE7', color: '#15803D', borderColor: '#BBF7D0' },
    error: { bgcolor: '#FFE4E6', color: '#BE123C', borderColor: '#FECDD3' },
    warning: { bgcolor: '#FEF3C7', color: '#B45309', borderColor: '#FDE68A' },
    info: { bgcolor: '#E0F2FE', color: '#0369A1', borderColor: '#BAE6FD' },
    neutral: { bgcolor: '#F1F5F9', color: '#64748B', borderColor: '#E2E8F0' },
  }[tone || 'neutral'];

  const chip = (
    <Chip
      size="small"
      variant="outlined"
      icon={icon}
      label={label}
      onClick={onClick}
      clickable={Boolean(onClick)}
      sx={{
        borderRadius: 999,
        fontWeight: 600,
        fontSize: '0.72rem',
        height: 24,
        borderColor: styles.borderColor,
        bgcolor: styles.bgcolor,
        color: styles.color,
        maxWidth: '100%',
        '& .MuiChip-icon': { color: styles.color, fontSize: 14, ml: 0.65, mr: -0.25 },
        '& .MuiChip-label': { px: 1 },
      }}
    />
  );

  return tooltip ? <Tooltip title={tooltip}>{chip}</Tooltip> : chip;
}

function SummaryKpiCard({ label, value, pct, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2.5,
        bgcolor: bg,
        borderColor: 'rgba(15, 23, 42, 0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        height: '100%',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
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
          <Typography variant="caption" color="text.secondary" fontWeight={600} noWrap sx={{ display: 'block' }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: '1.3rem', fontWeight: 700, lineHeight: 1.2, color: 'text.primary' }}>
            {value}
          </Typography>
        </Box>
      </Box>
      {typeof pct === 'number' && (
        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ alignSelf: 'flex-end' }}>
          {pct}%
        </Typography>
      )}
    </Paper>
  );
}

export function DocumentsPage({ onOpenRegistry, onOpenSettings }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];
  const orgSettingsQuery = useGstSettings();
  const orgSettings = orgSettingsQuery.data || {};

  const [activeTab, setActiveTab] = useState('all');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [gstinFilter, setGstinFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [feedback, setFeedback] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [creditNoteDraft, setCreditNoteDraft] = useState(null);
  const [cancelDocTarget, setCancelDocTarget] = useState(null);
  const [detailDoc, setDetailDoc] = useState(null);
  const [cancelEinvDoc, setCancelEinvDoc] = useState(null);
  const [cancelEwbDoc, setCancelEwbDoc] = useState(null);
  const [vehicleDoc, setVehicleDoc] = useState(null);
  const [transporterDoc, setTransporterDoc] = useState(null);
  const [extendDoc, setExtendDoc] = useState(null);
  const [ewbHistoryNo, setEwbHistoryNo] = useState(null);
  const [rowMenuAnchor, setRowMenuAnchor] = useState(null);
  const [rowMenuDoc, setRowMenuDoc] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [activeBulkJob, setActiveBulkJob] = useState(null);
  const [settingsAlert, setSettingsAlert] = useState(null);

  const effectiveDocType =
    docTypeFilter ||
    (activeTab === 'sales_invoice' || activeTab === 'purchase_invoice' ? activeTab : '');
  const effectiveStatus =
    statusFilter ||
    (activeTab === 'einvoices'
      ? 'irn_generated'
      : activeTab === 'ewaybills'
        ? 'ewb_generated'
        : '');

  const overallQuery = useDocuments({});
  const docsQuery = useDocuments({
    doc_type: effectiveDocType || undefined,
    company_gstin: gstinFilter || undefined,
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
    status: effectiveStatus || undefined,
    search: search || undefined,
  });
  const bulkJobsQuery = useBulkJobs({}, true);
  const recentJobsCount = Array.isArray(bulkJobsQuery.data) ? bulkJobsQuery.data.length : 0;
  const ewbValidityQuery = useEwbValidity({});
  const validityItems = ewbValidityQuery.data?.items || [];
  const validityByDoc = new Map(validityItems.map((v) => [`${v.doc_type}|${v.name}`, v]));
  const openExtendDialog = (doc) => {
    const val = validityByDoc.get(`${doc.doc_type}|${doc.name}`);
    setExtendDoc(
      val?.valid_upto ? { ...doc, ewaybill_valid_upto: val.valid_upto } : doc,
    );
  };
  const expiringAlerts = validityItems.filter(
    (v) => v.validity_state === 'Expiring Soon' || (v.validity_state === 'Expired' && v.within_extend_window),
  );

  const calcMut = useCalculateDocument();
  const saveMut = useSaveDocument();
  const cancelDocMut = useCancelDocument();
  const irpPayloadMut = useEInvoicePayload();
  const genEinvMut = useGenerateEInvoice();
  const cancelEinvMut = useCancelEInvoice();
  const genEwbMut = useGenerateEWaybill();
  const cancelEwbMut = useCancelEWaybill();
  const updateVehMut = useUpdateEWaybillVehicle();
  const updateTransMut = useUpdateEWaybillTransporter();
  const extendMut = useExtendEWaybill();
  const startBulkMut = useStartBulkGeneration();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const overallSummary = overallQuery.data?.summary || {
    total: 0,
    sales_invoices: 0,
    purchase_invoices: 0,
    einvoice_generated: 0,
    ewaybill_generated: 0,
    cancelled: 0,
  };
  const overallItems = overallQuery.data?.items || [];
  const irnPct =
    overallSummary.sales_invoices > 0
      ? Math.round((overallSummary.einvoice_generated / overallSummary.sales_invoices) * 100)
      : 0;
  const ewbEligibleCount = overallItems.filter(
    (d) => d.doc_type !== 'bill_of_entry' && d.docstatus !== 2,
  ).length;
  const ewbPct =
    ewbEligibleCount > 0
      ? Math.round((overallSummary.ewaybill_generated / ewbEligibleCount) * 100)
      : 0;

  const items = docsQuery.data?.items || [];
  const totalPages = Math.max(1, Math.ceil(items.length / rowsPerPage));
  const safePage = Math.min(page, totalPages - 1);
  const pagedItems = items.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);

  const docKey = (doc) => `${doc.doc_type}:${doc.name}:${doc.fiscal_year || ''}`;
  const isSelectableDoc = (doc) => doc.docstatus !== 2;
  const isIrnBulkEligible = (doc) =>
    doc.docstatus !== 2 &&
    doc.doc_type === 'sales_invoice' &&
    !doc.irn &&
    doc.einvoice_status !== 'Cancelled';
  const isEwbBulkEligible = (doc) =>
    doc.docstatus !== 2 && doc.doc_type !== 'bill_of_entry' && !doc.ewaybill;

  const selectableOnPage = pagedItems.filter(isSelectableDoc);
  const selectedDocs = items.filter((d) => isSelectableDoc(d) && selectedKeys.includes(docKey(d)));
  const selectedIrnDocs = selectedDocs.filter(isIrnBulkEligible);
  const selectedEwbDocs = selectedDocs.filter(isEwbBulkEligible);

  const pageSelectedCount = selectableOnPage.filter((d) => selectedKeys.includes(docKey(d))).length;
  const allPageSelected =
    selectableOnPage.length > 0 && pageSelectedCount === selectableOnPage.length;
  const somePageSelected = pageSelectedCount > 0 && pageSelectedCount < selectableOnPage.length;

  const togglePageSelection = () => {
    const pageKeys = selectableOnPage.map(docKey);
    if (allPageSelected) {
      setSelectedKeys((prev) => prev.filter((k) => !pageKeys.includes(k)));
    } else {
      setSelectedKeys((prev) => Array.from(new Set([...prev, ...pageKeys])));
    }
  };

  const toggleOneDoc = (doc) => {
    const k = docKey(doc);
    setSelectedKeys((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
  };

  const handleDownloadPdf = async (doc) => {
    setFeedback(null);
    setDownloadingPdf(true);
    try {
      const blob = await gstApi.downloadDocumentPdf(doc.doc_type, doc.name);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.name}${doc.irn ? '_einvoice' : ''}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setFeedback({
        type: 'error',
        title: e.code || 'PDF Download Failed',
        code: e.code,
        message: e.message,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleBulkPdfDownload = async () => {
    if (selectedDocs.length === 0) return;
    setFeedback(null);
    setDownloadingPdf(true);
    try {
      for (const d of selectedDocs) {
        const blob = await gstApi.downloadDocumentPdf(d.doc_type, d.name);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${d.name}${d.irn ? '_einvoice' : ''}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
      setFeedback({
        type: 'success',
        title: 'PDF Export Complete',
        message: `Downloaded ${selectedDocs.length} invoice PDF file(s).`,
      });
    } catch (e) {
      setFeedback({
        type: 'error',
        title: e.code || 'PDF Download Failed',
        code: e.code,
        message: e.message,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getEffectiveSettings = (companyGstin) => {
    const reg = gstins.find((g) => g.gstin === companyGstin);
    if (reg?.effective_settings) return reg.effective_settings;
    return orgSettings;
  };

  const openDisabledSettingsPopup = (feature, affectedGstins, customMessage = null) => {
    const uniqueGstins = Array.from(new Set((affectedGstins || []).filter(Boolean)));
    const isEinv = feature === 'e-Invoice';
    setSettingsAlert({
      feature,
      gstins: uniqueGstins,
      title: isEinv ? 'e-Invoice Disabled in Settings' : 'e-Waybill Disabled in Settings',
      message:
        customMessage ||
        (isEinv
          ? 'Please enable e-Invoice in GST Settings (or turn on e-Invoice Applicable in GSTIN Registry for the affected GSTIN) before generating IRNs.'
          : 'Please enable e-Waybill in GST Settings before generating e-Waybills.'),
    });
  };

  const checkDocSettingsBeforeGenerate = (doc, feature) => {
    const eff = getEffectiveSettings(doc.company_gstin);
    if (feature === 'e-Invoice') {
      if (!eff.enable_e_invoice) {
        openDisabledSettingsPopup('e-Invoice', [doc.company_gstin]);
        return false;
      }
      if (!eff.e_invoice_applicable_from) {
        openDisabledSettingsPopup(
          'e-Invoice',
          [doc.company_gstin],
          `e-Invoice Applicable From date is missing in GST Settings for ${doc.company_gstin || 'your organization'}.`,
        );
        return false;
      }
    }
    if (feature === 'e-Waybill' && !eff.enable_e_waybill) {
      openDisabledSettingsPopup('e-Waybill', [doc.company_gstin]);
      return false;
    }
    return true;
  };

  const handleSingleGenerateEInvoice = async (doc) => {
    if (doc.docstatus === 2) return;
    if (!checkDocSettingsBeforeGenerate(doc, 'e-Invoice')) return;
    setFeedback(null);
    try {
      const res = await genEinvMut.mutateAsync({ docType: doc.doc_type, name: doc.name });
      setFeedback({ type: 'success', title: 'Done', message: `e-Invoice IRN generated: ${res.irn}` });
    } catch (e) {
      if (['EINV_DISABLED', 'EINV_NOT_APPLICABLE_COMPANY', 'EINV_BEFORE_APPLICABLE_DATE'].includes(e.code)) {
        openDisabledSettingsPopup('e-Invoice', [doc.company_gstin], e.message);
        return;
      }
      setFeedback({ type: 'error', title: e.code || 'Action Failed', code: e.code, message: e.message });
    }
  };

  const handleSingleGenerateEWaybill = async (doc) => {
    if (doc.docstatus === 2) return;
    if (!checkDocSettingsBeforeGenerate(doc, 'e-Waybill')) return;
    setFeedback(null);
    try {
      const res = await genEwbMut.mutateAsync({ docType: doc.doc_type, name: doc.name });
      setFeedback({ type: 'success', title: 'Done', message: `e-Waybill generated: ${res.ewaybill}` });
    } catch (e) {
      if (e.code === 'EWB_DISABLED') {
        openDisabledSettingsPopup('e-Waybill', [doc.company_gstin], e.message);
        return;
      }
      setFeedback({ type: 'error', title: e.code || 'Action Failed', code: e.code, message: e.message });
    }
  };

  const runBulkKind = async (kind, explicitDocs = null) => {
    let candidates =
      explicitDocs ||
      (kind === 'e-Invoice'
        ? selectedIrnDocs.length > 0
          ? selectedIrnDocs
          : items.filter(isIrnBulkEligible)
        : selectedEwbDocs.length > 0
          ? selectedEwbDocs
          : items.filter(isEwbBulkEligible));

    if (candidates.length === 0) {
      setFeedback({
        type: 'info',
        title: `No Pending ${kind} Documents`,
        message:
          kind === 'e-Invoice'
            ? 'All active Sales Invoices in the current view already have an IRN or are not eligible.'
            : 'All eligible documents in the current view already have an active e-Waybill.',
      });
      return;
    }

    const flag = kind === 'e-Invoice' ? 'enable_e_invoice' : 'enable_e_waybill';
    const disabledDocs = candidates.filter((d) => !getEffectiveSettings(d.company_gstin)[flag]);
    if (disabledDocs.length > 0 && (explicitDocs || disabledDocs.length === candidates.length)) {
      openDisabledSettingsPopup(
        kind,
        disabledDocs.map((d) => d.company_gstin),
      );
      return;
    }
    if (disabledDocs.length > 0) {
      candidates = candidates.filter((d) => Boolean(getEffectiveSettings(d.company_gstin)[flag]));
    }

    setFeedback(null);
    try {
      const job = await startBulkMut.mutateAsync({
        kind,
        documents: candidates.map((d) => ({
          doc_type: d.doc_type,
          name: d.name,
          fiscal_year: d.fiscal_year,
        })),
      });
      setSelectedKeys([]);
      setActiveBulkJob(job);
      setBulkDialogOpen(true);
    } catch (e) {
      if (['EINV_DISABLED', 'EWB_DISABLED', 'EINV_NOT_APPLICABLE_COMPANY'].includes(e.code)) {
        openDisabledSettingsPopup(kind, candidates.map((d) => d.company_gstin), e.message);
        return;
      }
      setFeedback({
        type: 'error',
        title: e.code || `Bulk ${kind} Failed`,
        code: e.code,
        message: e.message,
      });
    }
  };

  const runAction = async (fn, successMsg) => {
    setFeedback(null);
    try {
      const res = await fn();
      setFeedback({ type: 'success', title: 'Done', message: successMsg(res) });
      return res;
    } catch (e) {
      setFeedback({
        type: 'error',
        title: e.code || 'Action Failed',
        code: e.code,
        message: e.message,
      });
      return null;
    }
  };

  const clearAllFilters = () => {
    setActiveTab('all');
    setSearch('');
    setDocTypeFilter('');
    setGstinFilter('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    activeTab !== 'all' || search || docTypeFilter || gstinFilter || statusFilter || fromDate || toDate,
  );

  const renderEInvoiceStatus = (doc) => {
    if (doc.doc_type !== 'sales_invoice') {
      return <StatusPill tone="neutral" label="N/A" />;
    }
    if (doc.irn) {
      return (
        <StatusPill
          tone="success"
          icon={<CheckCircleOutlinedIcon />}
          label={`${doc.irn.slice(0, 9)}...`}
          tooltip={`IRN: ${doc.irn}`}
          onClick={() => setDetailDoc(doc)}
        />
      );
    }
    if (doc.einvoice_status === 'Cancelled') {
      return <StatusPill tone="error" icon={<CancelOutlinedIcon />} label="Cancelled" />;
    }
    if (doc.einvoice_status === 'Failed') {
      return (
        <StatusPill
          tone="error"
          icon={<CancelOutlinedIcon />}
          label="Failed"
          tooltip={doc.einvoice_status_error || 'e-Invoice generation failed — click to retry'}
          onClick={() => handleSingleGenerateEInvoice(doc)}
        />
      );
    }
    return (
      <StatusPill
        tone="warning"
        icon={<ScheduleOutlinedIcon />}
        label={doc.einvoice_status || 'Pending'}
        tooltip={doc.docstatus === 2 ? 'Document cancelled' : 'Click to generate e-Invoice IRN'}
        onClick={doc.docstatus !== 2 ? () => handleSingleGenerateEInvoice(doc) : undefined}
      />
    );
  };

  const renderEWaybillStatus = (doc) => {
    if (doc.doc_type === 'bill_of_entry') {
      return <StatusPill tone="neutral" label="N/A" />;
    }
    if (doc.ewaybill) {
      const val = validityByDoc.get(`${doc.doc_type}|${doc.name}`);
      const isExpiring = val?.validity_state === 'Expiring Soon';
      const isExpired = val?.validity_state === 'Expired';
      const tone = isExpired ? 'error' : isExpiring ? 'warning' : 'info';
      const suffix = isExpired
        ? ' (Expired)'
        : isExpiring && val?.hours_remaining !== null
          ? ` (${val.hours_remaining}h)`
          : '';
      const tip = val?.valid_upto
        ? `e-Waybill: ${doc.ewaybill} · Valid upto ${val.valid_upto}${val.hours_remaining !== null ? ` (${val.hours_remaining}h)` : ''}`
        : `e-Waybill: ${doc.ewaybill}`;
      return (
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
          <StatusPill
            tone={tone}
            icon={<CheckCircleOutlinedIcon />}
            label={`${doc.ewaybill}${suffix}`}
            tooltip={tip}
            onClick={() => setDetailDoc(doc)}
          />
          {val?.can_extend_now && (
            <Chip
              size="small"
              label="Extend"
              clickable
              color="warning"
              variant="outlined"
              onClick={() => openExtendDialog(doc)}
              sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }}
            />
          )}
        </Box>
      );
    }
    if (doc.e_waybill_status === 'Failed') {
      return (
        <StatusPill
          tone="error"
          icon={<CancelOutlinedIcon />}
          label="Failed"
          tooltip={doc.e_waybill_status_error || 'e-Waybill generation failed — click to retry'}
          onClick={() => handleSingleGenerateEWaybill(doc)}
        />
      );
    }
    return (
      <StatusPill
        tone="warning"
        icon={<ScheduleOutlinedIcon />}
        label={doc.e_waybill_status || 'Pending'}
        tooltip={doc.docstatus === 2 ? 'Document cancelled' : 'Click to generate e-Waybill'}
        onClick={doc.docstatus !== 2 ? () => handleSingleGenerateEWaybill(doc) : undefined}
      />
    );
  };

  const startIdx = items.length === 0 ? 0 : safePage * rowsPerPage + 1;
  const endIdx = Math.min(items.length, (safePage + 1) * rowsPerPage);

  return (
    <Stack spacing={2.25}>
      {/* Clean Aligned Header */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          width: '100%',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                bgcolor: 'primary.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ReceiptLongOutlinedIcon sx={{ color: 'primary.main', fontSize: 19 }} />
            </Box>
            <Typography variant="h4" fontWeight={700}>
              GST Invoices & Documents
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Manage sales & purchase invoices, generate IRN (e-Invoice) and e-Waybill, individually or in bulk.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            ml: 'auto',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={<PlaylistAddCheckOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setActiveBulkJob(null);
              setBulkDialogOpen(true);
            }}
            sx={{ whiteSpace: 'nowrap', height: 32, px: 1.4, fontSize: '0.78rem' }}
          >
            Bulk Jobs ({recentJobsCount})
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              overallQuery.refetch();
              docsQuery.refetch();
              bulkJobsQuery.refetch();
              ewbValidityQuery.refetch();
            }}
            disabled={docsQuery.isFetching}
            sx={{ whiteSpace: 'nowrap', height: 32, px: 1.4, fontSize: '0.78rem' }}
          >
            Refresh
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={() => setCreateOpen(true)}
            sx={{
              whiteSpace: 'nowrap',
              height: 32,
              px: 1.6,
              fontSize: '0.78rem',
              fontWeight: 600,
              boxShadow: '0 2px 6px rgba(79, 70, 229, 0.24)',
            }}
          >
            New Document
          </Button>
        </Box>
      </Box>

      {gstinsQuery.isSuccess && gstins.length === 0 && onOpenRegistry && (
        <AlertBanner
          type="info"
          title="No Company GSTIN Registered"
          message="Register at least one company GSTIN in the GSTIN Registry so company details pre-fill automatically."
          onDismiss={undefined}
        />
      )}

      {feedback && (
        <AlertBanner
          type={feedback.type}
          title={feedback.title}
          code={feedback.code}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {expiringAlerts.length > 0 && (
        <Paper
          variant="outlined"
          sx={{
            px: 2,
            py: 1.4,
            borderRadius: 2.5,
            bgcolor: '#FFFBEB',
            borderColor: '#FCD34D',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            <ScheduleOutlinedIcon sx={{ color: '#B45309', fontSize: 20, flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" fontWeight={700} color="#92400E">
                {expiringAlerts.length} active e-Waybill(s) in ±8h Expiry / Extend Window
              </Typography>
              <Typography variant="caption" color="#B45309">
                {expiringAlerts
                  .slice(0, 3)
                  .map((v) =>
                    v.validity_state === 'Expired'
                      ? `EWB ${v.ewaybill} (${v.name}) expired ${Math.abs(v.hours_remaining)}h ago`
                      : `EWB ${v.ewaybill} (${v.name}) expires in ${v.hours_remaining}h`,
                  )
                  .join(' · ')}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', ml: 'auto' }}>
            {expiringAlerts
              .filter((v) => v.can_extend_now)
              .slice(0, 2)
              .map((v) => {
                const matchDoc = overallItems.find((d) => d.doc_type === v.doc_type && d.name === v.name);
                if (!matchDoc) return null;
                return (
                  <Button
                    key={`${v.doc_type}-${v.name}`}
                    size="small"
                    variant="contained"
                    color="warning"
                    onClick={() => openExtendDialog(matchDoc)}
                    sx={{ height: 30, fontSize: '0.76rem', fontWeight: 700 }}
                  >
                    Extend {v.name}
                  </Button>
                );
              })}
          </Box>
        </Paper>
      )}

      {/* 4 Pastel KPI Cards */}
      <Grid container spacing={1.75}>
        <Grid size={{ xs: 6, md: 3 }}>
          <SummaryKpiCard
            label="Total Documents"
            value={overallSummary.total}
            bg="#F5F3FF"
            iconBg="#EDE9FE"
            icon={<ReceiptLongOutlinedIcon sx={{ color: '#5B21B6', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <SummaryKpiCard
            label="Sales Invoices"
            value={overallSummary.sales_invoices}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<DescriptionOutlinedIcon sx={{ color: '#1D4ED8', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <SummaryKpiCard
            label="e-Invoices (IRN)"
            value={overallSummary.einvoice_generated}
            pct={irnPct}
            bg="#F0FDF4"
            iconBg="#DCFCE7"
            icon={<VerifiedOutlinedIcon sx={{ color: '#15803D', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <SummaryKpiCard
            label="e-Waybills (EWB)"
            value={overallSummary.ewaybill_generated}
            pct={ewbPct}
            bg="#FFFBEB"
            iconBg="#FEF3C7"
            icon={<LocalShippingOutlinedIcon sx={{ color: '#B45309', fontSize: 20 }} />}
          />
        </Grid>
      </Grid>

      {/* Main Full-Width Documents Workspace Card */}
      <Paper variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#FFFFFF', overflow: 'hidden' }}>
        {/* View Switch Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => {
              setActiveTab(val);
              setDocTypeFilter('');
              setStatusFilter('');
              setPage(0);
            }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              minHeight: 44,
              '& .MuiTab-root': {
                minHeight: 44,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.84rem',
                px: 1.75,
              },
            }}
          >
            <Tab value="all" label={`All Documents (${overallSummary.total})`} />
            <Tab value="sales_invoice" label={`Sales Invoices (${overallSummary.sales_invoices})`} />
            <Tab value="purchase_invoice" label={`Purchase Invoices (${overallSummary.purchase_invoices})`} />
            <Tab value="einvoices" label={`e-Invoices (${overallSummary.einvoice_generated})`} />
            <Tab value="ewaybills" label={`e-Waybills (${overallSummary.ewaybill_generated})`} />
          </Tabs>
        </Box>

        {/* Well-Spaced Filter Bar */}
        <Box
          sx={{
            p: 1.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: '#FCFCFD',
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'minmax(200px, 1.8fr) minmax(135px, 1fr) minmax(135px, 1fr) minmax(130px, 1fr) minmax(145px, 1.1fr) minmax(130px, 1fr)',
            },
            gap: 1.25,
            alignItems: 'center',
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search doc, party, IRN, EWB..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            fullWidth
            size="small"
            type="date"
            label="From Date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(0);
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <TextField
            fullWidth
            size="small"
            type="date"
            label="To Date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(0);
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <TextField
            select
            fullWidth
            size="small"
            label="Doc Type"
            value={effectiveDocType}
            onChange={(e) => {
              setDocTypeFilter(e.target.value);
              if (activeTab === 'sales_invoice' || activeTab === 'purchase_invoice') {
                setActiveTab('all');
              }
              setPage(0);
            }}
          >
            <MenuItem value="">All Types</MenuItem>
            {DOC_TYPE_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            size="small"
            label="Company GSTIN"
            value={gstinFilter}
            onChange={(e) => {
              setGstinFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">All GSTINs</MenuItem>
            {gstins.map((g) => (
              <MenuItem key={g.gstin} value={g.gstin}>
                {g.gstin}
              </MenuItem>
            ))}
          </TextField>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              value={effectiveStatus}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                if (activeTab === 'einvoices' || activeTab === 'ewaybills') {
                  setActiveTab('all');
                }
                setPage(0);
              }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="irn_pending">IRN Pending</MenuItem>
              <MenuItem value="irn_generated">IRN Generated</MenuItem>
              <MenuItem value="ewb_pending">EWB Pending</MenuItem>
              <MenuItem value="ewb_generated">EWB Generated</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </TextField>
            {hasActiveFilters && (
              <Button size="small" color="inherit" onClick={clearAllFilters} sx={{ minWidth: 'auto', px: 1 }}>
                Clear
              </Button>
            )}
          </Box>
        </Box>

        {/* Contextual Selection Bulk Action Bar */}
        {selectedDocs.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1.25,
              px: 2,
              py: 1.15,
              bgcolor: '#F5F3FF',
              borderBottom: '1px solid #DDD6FE',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Checkbox
                size="small"
                checked
                onChange={() => setSelectedKeys([])}
                sx={{ p: 0.25, color: 'primary.main' }}
              />
              <Typography variant="body2" fontWeight={700} color="primary.dark" sx={{ mr: 0.5 }}>
                {selectedDocs.length} selected
              </Typography>

              <Button
                size="small"
                variant="outlined"
                startIcon={<VerifiedOutlinedIcon />}
                disabled={selectedIrnDocs.length === 0 || startBulkMut.isPending}
                onClick={() => runBulkKind('e-Invoice', selectedIrnDocs)}
                sx={{ bgcolor: '#FFFFFF' }}
              >
                Generate e-Invoice ({selectedIrnDocs.length})
              </Button>

              <Button
                size="small"
                variant="outlined"
                startIcon={<LocalShippingOutlinedIcon />}
                disabled={selectedEwbDocs.length === 0 || startBulkMut.isPending}
                onClick={() => runBulkKind('e-Waybill', selectedEwbDocs)}
                sx={{ bgcolor: '#FFFFFF' }}
              >
                Generate e-Waybill ({selectedEwbDocs.length})
              </Button>

              <Button
                size="small"
                variant="outlined"
                startIcon={<FileDownloadOutlinedIcon />}
                disabled={downloadingPdf}
                onClick={handleBulkPdfDownload}
                sx={{ bgcolor: '#FFFFFF' }}
              >
                Download PDF
              </Button>
            </Box>

            <Button
              size="small"
              color="error"
              onClick={() => setSelectedKeys([])}
              sx={{ fontWeight: 600, ml: 'auto' }}
            >
              Clear Selection
            </Button>
          </Box>
        )}

        {/* Full-Width Uncramped Table */}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC', '& th': { py: 1.35, px: 1.25, whiteSpace: 'nowrap', fontWeight: 700 } }}>
                <TableCell padding="checkbox" sx={{ px: 1 }}>
                  <Checkbox
                    size="small"
                    checked={allPageSelected}
                    indeterminate={somePageSelected}
                    disabled={selectableOnPage.length === 0}
                    onChange={togglePageSelection}
                    inputProps={{ 'aria-label': 'Select all documents on page' }}
                  />
                </TableCell>
                <TableCell>Document</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Company GSTIN</TableCell>
                <TableCell>Party & Supply</TableCell>
                <TableCell align="right">Taxable</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>e-Invoice (IRN)</TableCell>
                <TableCell>e-Waybill (EWB)</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pagedItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <ReceiptLongOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                      {docsQuery.isLoading
                        ? 'Loading documents...'
                        : 'No GST documents match the current filters. Click "New Document" to create an invoice.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                pagedItems.map((doc) => {
                  const isCancelled = doc.docstatus === 2;
                  const selectable = isSelectableDoc(doc);
                  const checked = selectable && selectedKeys.includes(docKey(doc));
                  const supportsEInvoice = doc.doc_type === 'sales_invoice';
                  const supportsEWaybill = doc.doc_type !== 'bill_of_entry';
                  const badgeStyle = DOC_TYPE_STYLE[doc.doc_type] || {
                    bgcolor: '#F1F5F9',
                    color: '#334155',
                  };
                  const hasMoreMenu =
                    (supportsEInvoice && (Boolean(doc.irn) || (!isCancelled && doc.einvoice_status !== 'Cancelled'))) ||
                    (supportsEWaybill && (Boolean(doc.ewaybill) || !isCancelled)) ||
                    !isCancelled;

                  return (
                    <TableRow
                      key={`${doc.doc_type}-${doc.name}-${doc.fiscal_year}`}
                      hover
                      selected={checked}
                      sx={{
                        ...(checked ? { bgcolor: 'rgba(79, 70, 229, 0.04)' } : undefined),
                        '& td': { py: 1.2, px: 1.25 },
                      }}
                    >
                      <TableCell padding="checkbox" sx={{ px: 1 }}>
                        <Checkbox
                          size="small"
                          checked={checked}
                          disabled={!selectable}
                          onChange={() => toggleOneDoc(doc)}
                          inputProps={{ 'aria-label': `Select ${doc.name}` }}
                        />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          onClick={() => setDetailDoc(doc)}
                          sx={{
                            color: 'primary.main',
                            cursor: 'pointer',
                            '&:hover': { textDecoration: 'underline' },
                          }}
                        >
                          {doc.name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.4 }}>
                          <Chip
                            size="small"
                            label={DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}
                            sx={{ height: 20, fontSize: '0.67rem', fontWeight: 600, ...badgeStyle }}
                          />
                          {isCancelled && (
                            <Chip size="small" color="error" label="Cancelled" sx={{ height: 20, fontSize: '0.67rem' }} />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.79rem', whiteSpace: 'nowrap', color: 'text.secondary' }}>
                        {formatDateShort(doc.posting_date)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.77rem', whiteSpace: 'nowrap' }}>
                        {doc.company_gstin}
                      </TableCell>
                      <TableCell sx={{ minWidth: 165 }}>
                        <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 210 }}>
                          {doc.party_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 210 }}>
                          {doc.gst_category} · {doc.place_of_supply || 'N/A'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {fmt(doc.base_net_total)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                      >
                        {fmt(doc.base_rounded_total ?? doc.base_grand_total)}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{renderEInvoiceStatus(doc)}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{renderEWaybillStatus(doc)}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.25 }}>
                          <Tooltip title="Inspect Document">
                            <IconButton size="small" onClick={() => setDetailDoc(doc)}>
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title={doc.irn ? 'Download e-Invoice PDF' : 'Download Invoice PDF'}>
                            <IconButton
                              size="small"
                              color="primary"
                              disabled={downloadingPdf}
                              onClick={() => handleDownloadPdf(doc)}
                            >
                              <PictureAsPdfOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          {hasMoreMenu && (
                            <Tooltip title="More Actions">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  setRowMenuAnchor(e.currentTarget);
                                  setRowMenuDoc(doc);
                                }}
                              >
                                <MoreVertIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination Footer */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
            px: 2,
            py: 1.25,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: '#FCFCFD',
            width: '100%',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Showing <strong>{startIdx}</strong>–<strong>{endIdx}</strong> of <strong>{items.length}</strong> documents
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 'auto' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                Rows per page
              </Typography>
              <TextField
                select
                size="small"
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(0);
                }}
                sx={{ width: 68, '& .MuiInputBase-input': { py: 0.4, fontSize: '0.78rem' } }}
              >
                {[10, 25, 50].map((n) => (
                  <MenuItem key={n} value={n}>
                    {n}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <IconButton
                size="small"
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <KeyboardArrowLeftIcon fontSize="small" />
              </IconButton>
              <Chip
                size="small"
                color="primary"
                label={`${safePage + 1} / ${totalPages}`}
                sx={{ fontWeight: 700, borderRadius: 1.5, height: 24, fontSize: '0.75rem' }}
              />
              <IconButton
                size="small"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                <KeyboardArrowRightIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Bulk Generation Bar */}
      <Paper
        variant="outlined"
        sx={{
          px: 2.25,
          py: 1.75,
          borderRadius: 2.5,
          bgcolor: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Bulk Generation
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Generate IRN or e-Waybill for selected rows or all pending eligible invoices at once.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', ml: 'auto' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<VerifiedOutlinedIcon sx={{ fontSize: 16 }} />}
            disabled={startBulkMut.isPending}
            onClick={() => runBulkKind('e-Invoice')}
            sx={{ height: 32, px: 1.5, fontSize: '0.78rem' }}
          >
            Bulk e-Invoice Generation
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="info"
            startIcon={<LocalShippingOutlinedIcon sx={{ fontSize: 16 }} />}
            disabled={startBulkMut.isPending}
            onClick={() => runBulkKind('e-Waybill')}
            sx={{ height: 32, px: 1.5, fontSize: '0.78rem' }}
          >
            Bulk e-Waybill Generation
          </Button>
          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={<PlaylistAddCheckOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setActiveBulkJob(null);
              setBulkDialogOpen(true);
            }}
            sx={{ height: 32, px: 1.25, fontSize: '0.78rem', color: 'text.secondary' }}
          >
            Bulk Job History ({recentJobsCount})
          </Button>
        </Box>
      </Paper>

      {/* Row More Actions Menu */}
      <Menu
        anchorEl={rowMenuAnchor}
        open={Boolean(rowMenuAnchor)}
        onClose={() => setRowMenuAnchor(null)}
      >
        {rowMenuDoc &&
          rowMenuDoc.docstatus !== 2 &&
          rowMenuDoc.doc_type === 'sales_invoice' &&
          !rowMenuDoc.irn &&
          rowMenuDoc.einvoice_status !== 'Cancelled' && (
            <MenuItem
              onClick={() => {
                const target = rowMenuDoc;
                setRowMenuAnchor(null);
                handleSingleGenerateEInvoice(target);
              }}
            >
              Generate e-Invoice IRN
            </MenuItem>
          )}
        {rowMenuDoc &&
          rowMenuDoc.docstatus !== 2 &&
          rowMenuDoc.doc_type !== 'bill_of_entry' &&
          !rowMenuDoc.ewaybill && (
            <MenuItem
              onClick={() => {
                const target = rowMenuDoc;
                setRowMenuAnchor(null);
                handleSingleGenerateEWaybill(target);
              }}
            >
              Generate e-Waybill
            </MenuItem>
          )}
        {rowMenuDoc?.doc_type !== 'bill_of_entry' && rowMenuDoc?.ewaybill && (
          <MenuItem
            onClick={() => {
              setEwbHistoryNo(String(rowMenuDoc.ewaybill));
              setRowMenuAnchor(null);
            }}
          >
            e-Waybill Status &amp; History
          </MenuItem>
        )}
        {rowMenuDoc?.doc_type !== 'bill_of_entry' && rowMenuDoc?.ewaybill && (
          <MenuItem
            onClick={() => {
              setVehicleDoc(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Update Vehicle (Part-B)
          </MenuItem>
        )}
        {rowMenuDoc?.doc_type !== 'bill_of_entry' && rowMenuDoc?.ewaybill && (
          <MenuItem
            onClick={() => {
              setTransporterDoc(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Update Transporter
          </MenuItem>
        )}
        {rowMenuDoc?.doc_type !== 'bill_of_entry' && rowMenuDoc?.ewaybill && (
          <MenuItem
            onClick={() => {
              openExtendDialog(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Extend e-Waybill Validity
          </MenuItem>
        )}
        {rowMenuDoc?.doc_type !== 'bill_of_entry' && rowMenuDoc?.ewaybill && (
          <MenuItem
            sx={{ color: 'error.main' }}
            onClick={() => {
              setCancelEwbDoc(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Cancel e-Waybill
          </MenuItem>
        )}
        {rowMenuDoc?.doc_type === 'sales_invoice' && rowMenuDoc?.irn && (
          <MenuItem
            sx={{ color: 'error.main' }}
            onClick={() => {
              setCancelEinvDoc(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Cancel e-Invoice IRN
          </MenuItem>
        )}
        {rowMenuDoc && rowMenuDoc.docstatus !== 2 && <Divider />}
        {rowMenuDoc && rowMenuDoc.docstatus !== 2 && (
          <MenuItem
            sx={{ color: 'error.main' }}
            onClick={() => {
              setCancelDocTarget(rowMenuDoc);
              setRowMenuAnchor(null);
            }}
          >
            Cancel Document
          </MenuItem>
        )}
      </Menu>

      {/* Dialogs */}
      {(createOpen || Boolean(creditNoteDraft)) && (
        <DocumentFormDialog
          key={creditNoteDraft ? `crn-${creditNoteDraft.return_against?.name}` : 'new-doc'}
          open={createOpen || Boolean(creditNoteDraft)}
          gstins={gstins}
          initialDoc={creditNoteDraft}
          onClose={() => {
            setCreateOpen(false);
            setCreditNoteDraft(null);
          }}
          onCalculate={(payload) => calcMut.mutateAsync(payload)}
          onSave={async (payload, opts) => {
            const saved = await saveMut.mutateAsync({ payload, autoGenerate: opts?.autoGenerate });
            const auto = saved.auto_generation;
            let extra = '';
            if (auto?.mode === 'temporal') {
              extra = ` Auto-generation queued (Workflow ${auto.workflow_id}).`;
            } else if (auto?.mode === 'in_process') {
              const irnTxt = auto.einvoice?.irn ? `IRN ${auto.einvoice.irn}` : auto.einvoice?.error?.message;
              const ewbTxt = auto.ewaybill?.ewaybill ? `EWB ${auto.ewaybill.ewaybill}` : null;
              extra = [irnTxt, ewbTxt].filter(Boolean).length
                ? ` Auto-gen: ${[irnTxt, ewbTxt].filter(Boolean).join(' · ')}.`
                : '';
            }
            setFeedback({
              type: 'success',
              title: 'Document Saved',
              message: `${DOC_TYPE_LABELS[saved.doc_type] || saved.doc_type} ${saved.name} saved (Grand Total ${fmt(saved.base_rounded_total ?? saved.base_grand_total)}).${extra}`,
            });
          }}
          isCalculating={calcMut.isPending}
          isSaving={saveMut.isPending}
        />
      )}

      {cancelDocTarget && (
        <CancelDocumentDialog
          open={Boolean(cancelDocTarget)}
          doc={cancelDocTarget}
          isPending={cancelDocMut.isPending}
          onClose={() => setCancelDocTarget(null)}
          onSubmit={async (args) => {
            const res = await cancelDocMut.mutateAsync(args);
            setFeedback({
              type: 'success',
              title: res.irn_cancelled ? 'IRN & Document Cancelled' : 'Document Cancelled',
              message: res.irn_cancelled
                ? `IRN ${res.cancelled_irn} auto-cancelled and ${res.name} marked cancelled.`
                : `Document ${res.name} marked cancelled.`,
            });
          }}
          onIssueCreditNote={(origDoc) => {
            setCreditNoteDraft({
              ...origDoc,
              name: `${origDoc.name.slice(0, 11)}-CRN`,
              is_return: true,
              return_against: { name: origDoc.name, posting_date: origDoc.posting_date },
            });
          }}
        />
      )}

      <DocumentDetailDialog
        key={detailDoc ? `${detailDoc.doc_type}-${detailDoc.name}` : 'closed'}
        doc={detailDoc}
        onClose={() => setDetailDoc(null)}
        onFetchIrpPayload={(args) => irpPayloadMut.mutateAsync(args)}
        onDownloadPdf={handleDownloadPdf}
        isDownloadingPdf={downloadingPdf}
        isLoadingPayload={irpPayloadMut.isPending}
      />

      {cancelEinvDoc && (
        <CancelReasonDialog
          open={Boolean(cancelEinvDoc)}
          title={`Cancel e-Invoice IRN (${cancelEinvDoc.name})`}
          reasons={EINV_CANCEL_REASONS}
          activeEwaybill={cancelEinvDoc.ewaybill || ''}
          isPending={cancelEinvMut.isPending}
          onClose={() => setCancelEinvDoc(null)}
          onSubmit={async (body) => {
            const target = cancelEinvDoc;
            setCancelEinvDoc(null);
            await runAction(
              () => cancelEinvMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              (res) =>
                res.ewaybill_cancelled
                  ? `e-Waybill ${res.cancelled_ewaybill} and IRN ${res.irn} cancelled.`
                  : `IRN ${res.irn} cancelled.`,
            );
          }}
        />
      )}

      {cancelEwbDoc && (
        <CancelReasonDialog
          open={Boolean(cancelEwbDoc)}
          title={`Cancel e-Waybill (${cancelEwbDoc.ewaybill})`}
          reasons={EWB_CANCEL_REASONS}
          showCreatedOn
          defaultCreatedOn={cancelEwbDoc.ewaybill_date || ''}
          isPending={cancelEwbMut.isPending}
          onClose={() => setCancelEwbDoc(null)}
          onSubmit={async (body) => {
            const target = cancelEwbDoc;
            setCancelEwbDoc(null);
            await runAction(
              () => cancelEwbMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              () => `e-Waybill ${target.ewaybill} cancelled.`,
            );
          }}
        />
      )}

      {vehicleDoc && (
        <UpdateVehicleDialog
          key={`veh-${vehicleDoc.doc_type}-${vehicleDoc.name}`}
          open={Boolean(vehicleDoc)}
          doc={vehicleDoc}
          isPending={updateVehMut.isPending}
          onClose={() => setVehicleDoc(null)}
          onSubmit={async (body) => {
            const target = vehicleDoc;
            setVehicleDoc(null);
            await runAction(
              () => updateVehMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              () => `Vehicle Part-B updated for e-Waybill ${target.ewaybill}.`,
            );
          }}
        />
      )}

      {transporterDoc && (
        <UpdateTransporterDialog
          key={`trn-${transporterDoc.doc_type}-${transporterDoc.name}`}
          open={Boolean(transporterDoc)}
          doc={transporterDoc}
          isPending={updateTransMut.isPending}
          onClose={() => setTransporterDoc(null)}
          onSubmit={async (body) => {
            const target = transporterDoc;
            setTransporterDoc(null);
            await runAction(
              () => updateTransMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              () => `Transporter updated for e-Waybill ${target.ewaybill}.`,
            );
          }}
        />
      )}

      {extendDoc && (
        <ExtendValidityDialog
          key={`ext-${extendDoc.doc_type}-${extendDoc.name}`}
          open={Boolean(extendDoc)}
          doc={extendDoc}
          isPending={extendMut.isPending}
          onClose={() => setExtendDoc(null)}
          onSubmit={async (body) => {
            const target = extendDoc;
            setExtendDoc(null);
            await runAction(
              () => extendMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              (res) =>
                res?.result?.validUpto
                  ? `Validity extended for e-Waybill ${target.ewaybill}. New Valid Upto: ${res.result.validUpto}`
                  : `Validity extended for e-Waybill ${target.ewaybill}.`,
            );
          }}
        />
      )}

      {bulkDialogOpen && (
        <BulkEInvoiceDialog
          key={activeBulkJob?.job_id || 'bulk-jobs'}
          open={bulkDialogOpen}
          initialJob={activeBulkJob}
          onClose={() => setBulkDialogOpen(false)}
        />
      )}

      {ewbHistoryNo && (
        <EwbHistoryDialog
          open={Boolean(ewbHistoryNo)}
          ewbNo={ewbHistoryNo}
          onClose={() => setEwbHistoryNo(null)}
        />
      )}

      <Dialog open={Boolean(settingsAlert)} onClose={() => setSettingsAlert(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmberOutlinedIcon color="warning" />
          <Typography variant="h6" fontWeight={700}>
            {settingsAlert?.title || 'Settings Required'}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Typography variant="body2" color="text.primary">
              {settingsAlert?.message}
            </Typography>
            {settingsAlert?.gstins?.length > 0 && (
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                {settingsAlert.gstins.map((g) => (
                  <Chip
                    key={g}
                    size="small"
                    label={g}
                    sx={{ fontFamily: 'monospace', fontWeight: 600, bgcolor: '#FEF3C7', color: '#92400E' }}
                  />
                ))}
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5, display: 'flex', justifyContent: 'space-between' }}>
          <Button size="small" color="inherit" onClick={() => setSettingsAlert(null)}>
            Close
          </Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {settingsAlert?.feature === 'e-Invoice' && onOpenRegistry && (
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setSettingsAlert(null);
                  onOpenRegistry();
                }}
              >
                GSTIN Registry
              </Button>
            )}
            {onOpenSettings && (
              <Button
                size="small"
                variant="contained"
                onClick={() => {
                  setSettingsAlert(null);
                  onOpenSettings();
                }}
              >
                Open GST Settings
              </Button>
            )}
          </Box>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

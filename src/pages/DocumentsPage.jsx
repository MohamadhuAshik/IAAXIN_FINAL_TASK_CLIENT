import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Menu,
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
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { gstApi } from '../api/gstApi.js';
import { DOC_TYPE_OPTIONS } from '../constants/gstOptions.js';
import { useGstins } from '../hooks/useGstinRegistry.js';
import {
  useCalculateDocument,
  useCancelDocument,
  useCancelEInvoice,
  useCancelEWaybill,
  useDocuments,
  useEInvoicePayload,
  useExtendEWaybill,
  useGenerateEInvoice,
  useGenerateEWaybill,
  useSaveDocument,
  useUpdateEWaybillTransporter,
  useUpdateEWaybillVehicle,
} from '../hooks/useDocuments.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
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

function SummaryKpiCard({ label, value, bg, iconBg, icon }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2.5,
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

export function DocumentsPage({ onOpenRegistry }) {
  const gstinsQuery = useGstins();
  const gstins = Array.isArray(gstinsQuery.data) ? gstinsQuery.data : [];

  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [gstinFilter, setGstinFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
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
  const [rowMenuAnchor, setRowMenuAnchor] = useState(null);
  const [rowMenuDoc, setRowMenuDoc] = useState(null);

  const docsQuery = useDocuments({
    doc_type: docTypeFilter || undefined,
    company_gstin: gstinFilter || undefined,
    status: statusFilter || undefined,
    search: search || undefined,
  });

  const calcMut = useCalculateDocument();
  const saveMut = useSaveDocument();
  const cancelDocMut = useCancelDocument();
  const irpPayloadMut = useEInvoicePayload();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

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
  const genEinvMut = useGenerateEInvoice();
  const cancelEinvMut = useCancelEInvoice();
  const genEwbMut = useGenerateEWaybill();
  const cancelEwbMut = useCancelEWaybill();
  const updateVehMut = useUpdateEWaybillVehicle();
  const updateTransMut = useUpdateEWaybillTransporter();
  const extendMut = useExtendEWaybill();

  const summary = docsQuery.data?.summary || {
    total: 0,
    sales_invoices: 0,
    purchase_invoices: 0,
    einvoice_generated: 0,
    ewaybill_generated: 0,
    cancelled: 0,
  };
  const items = docsQuery.data?.items || [];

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

  const hasActiveFilters = Boolean(search || docTypeFilter || gstinFilter || statusFilter);

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        gap={2}
      >
        <Box>
          <Stack direction="row" alignItems="center" gap={1.25}>
            <ReceiptLongOutlinedIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4">GST Invoices & Documents</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Manage sales, purchase, and import documents, generate IRN & e-Waybills, and download invoice PDFs.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => docsQuery.refetch()}
            disabled={docsQuery.isFetching}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            New Document
          </Button>
        </Stack>
      </Stack>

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

      {/* KPI Strip */}
      <Grid container spacing={1.75}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <SummaryKpiCard
            label="Total Documents"
            value={summary.total}
            bg="#F8FAFC"
            iconBg="#E2E8F0"
            icon={<ReceiptLongOutlinedIcon sx={{ color: '#334155', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <SummaryKpiCard
            label="Sales Invoices"
            value={summary.sales_invoices}
            bg="#EFF6FF"
            iconBg="#DBEAFE"
            icon={<DescriptionOutlinedIcon sx={{ color: '#1D4ED8', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <SummaryKpiCard
            label="e-Invoices (IRN)"
            value={summary.einvoice_generated}
            bg="#F0FDF4"
            iconBg="#DCFCE7"
            icon={<VerifiedOutlinedIcon sx={{ color: '#15803D', fontSize: 20 }} />}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <SummaryKpiCard
            label="Active e-Waybills"
            value={summary.ewaybill_generated}
            bg="#F0F9FF"
            iconBg="#E0F2FE"
            icon={<LocalShippingOutlinedIcon sx={{ color: '#0369A1', fontSize: 20 }} />}
          />
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, bgcolor: '#FFFFFF' }}>
        <Grid container spacing={1.5} alignItems="center">
          <Grid size={{ xs: 12, sm: 4, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search doc, party, IRN, or EWB..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Document Type"
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Document Types</MenuItem>
              {DOC_TYPE_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 4, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Company GSTIN"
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
          <Grid size={{ xs: 12, sm: 12, md: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                select
                fullWidth
                size="small"
                label="Compliance Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="irn_pending">IRN Pending (Sales)</MenuItem>
                <MenuItem value="irn_generated">IRN Generated</MenuItem>
                <MenuItem value="ewb_generated">e-Waybill Generated</MenuItem>
                <MenuItem value="cancelled">Cancelled Documents</MenuItem>
              </TextField>
              {hasActiveFilters && (
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => {
                    setSearch('');
                    setDocTypeFilter('');
                    setGstinFilter('');
                    setStatusFilter('');
                  }}
                >
                  Clear
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Documents Table */}
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#FFFFFF' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#F8FAFC' }}>
              <TableCell sx={{ fontWeight: 700, py: 1.4 }}>Document</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Company GSTIN</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Party & Supply</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Taxable</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Grand Total</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>e-Invoice</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>e-Waybill</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <ReceiptLongOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    {docsQuery.isLoading
                      ? 'Loading documents...'
                      : 'No GST documents found yet. Click "New Document" to create your first invoice.'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              items.map((doc) => {
                const isCancelled = doc.docstatus === 2;
                const supportsEInvoice = doc.doc_type === 'sales_invoice';
                const supportsEWaybill = doc.doc_type !== 'bill_of_entry';
                const badgeStyle = DOC_TYPE_STYLE[doc.doc_type] || { bgcolor: '#F1F5F9', color: '#334155' };
                const hasMoreMenu =
                  (supportsEInvoice && Boolean(doc.irn))
                  || (supportsEWaybill && Boolean(doc.ewaybill))
                  || !isCancelled;
                return (
                  <TableRow key={`${doc.doc_type}-${doc.name}-${doc.fiscal_year}`} hover>
                    <TableCell sx={{ py: 1.25 }}>
                      <Typography variant="body2" fontWeight={700}>
                        {doc.name}
                      </Typography>
                      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.4 }}>
                        <Chip
                          size="small"
                          label={DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}
                          sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600, ...badgeStyle }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {doc.posting_date}
                        </Typography>
                        {isCancelled && (
                          <Chip size="small" color="error" label="Cancelled" sx={{ height: 20, fontSize: '0.68rem' }} />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                      {doc.company_gstin}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {doc.party_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {doc.gst_category} · {doc.place_of_supply || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {fmt(doc.base_net_total)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {fmt(doc.base_rounded_total ?? doc.base_grand_total)}
                    </TableCell>
                    <TableCell>
                      {!supportsEInvoice ? (
                        <Chip size="small" variant="outlined" label="N/A" sx={{ color: 'text.disabled' }} />
                      ) : doc.irn ? (
                        <Chip
                          size="small"
                          color="success"
                          label={`${doc.irn.slice(0, 10)}...`}
                          title={doc.irn}
                          sx={{ fontFamily: 'monospace' }}
                        />
                      ) : (
                        <Chip
                          size="small"
                          variant="outlined"
                          color={
                            doc.einvoice_status === 'Cancelled'
                              ? 'error'
                              : doc.einvoice_status === 'Auto-Retry'
                                ? 'warning'
                                : 'default'
                          }
                          label={doc.einvoice_status === 'Cancelled' ? 'IRN Cancelled' : doc.einvoice_status || 'Pending'}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {!supportsEWaybill ? (
                        <Chip size="small" variant="outlined" label="N/A" sx={{ color: 'text.disabled' }} />
                      ) : doc.ewaybill ? (
                        <Chip size="small" color="info" label={doc.ewaybill} sx={{ fontFamily: 'monospace' }} />
                      ) : (
                        <Chip
                          size="small"
                          variant="outlined"
                          color={doc.e_waybill_status === 'Auto-Retry' ? 'warning' : 'default'}
                          label={doc.e_waybill_status || 'Pending'}
                        />
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                        {!isCancelled && supportsEInvoice && !doc.irn && doc.einvoice_status !== 'Cancelled' && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<VerifiedOutlinedIcon />}
                            disabled={genEinvMut.isPending}
                            onClick={() =>
                              runAction(
                                () => genEinvMut.mutateAsync({ docType: doc.doc_type, name: doc.name }),
                                (res) => `e-Invoice IRN generated: ${res.irn}`,
                              )
                            }
                          >
                            IRN
                          </Button>
                        )}

                        {!isCancelled && supportsEWaybill && !doc.ewaybill && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="info"
                            startIcon={<LocalShippingOutlinedIcon />}
                            disabled={genEwbMut.isPending}
                            onClick={() =>
                              runAction(
                                () => genEwbMut.mutateAsync({ docType: doc.doc_type, name: doc.name }),
                                (res) => `e-Waybill generated: ${res.ewaybill}`,
                              )
                            }
                          >
                            EWB
                          </Button>
                        )}

                        <Tooltip title="Inspect Details">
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
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Row More Actions Menu */}
      <Menu
        anchorEl={rowMenuAnchor}
        open={Boolean(rowMenuAnchor)}
        onClose={() => setRowMenuAnchor(null)}
      >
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
              setExtendDoc(rowMenuDoc);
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
        {rowMenuDoc && rowMenuDoc.docstatus !== 2 && (
          <Divider />
        )}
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
          onSave={async (payload) => {
            const saved = await saveMut.mutateAsync(payload);
            setFeedback({
              type: 'success',
              title: 'Document Saved',
              message: `${DOC_TYPE_LABELS[saved.doc_type] || saved.doc_type} ${saved.name} saved (Grand Total ${fmt(saved.base_rounded_total ?? saved.base_grand_total)}).`,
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
          open={Boolean(extendDoc)}
          doc={extendDoc}
          isPending={extendMut.isPending}
          onClose={() => setExtendDoc(null)}
          onSubmit={async (body) => {
            const target = extendDoc;
            setExtendDoc(null);
            await runAction(
              () => extendMut.mutateAsync({ docType: target.doc_type, name: target.name, ...body }),
              () => `Validity extended for e-Waybill ${target.ewaybill}.`,
            );
          }}
        />
      )}
    </Stack>
  );
}

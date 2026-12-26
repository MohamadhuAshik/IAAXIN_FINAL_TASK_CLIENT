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
  FormControlLabel,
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
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { gstApi } from '../../api/gstApi.js';
import { useEInvoiceLog, useEInvoiceQrSvg, useSyncEInvoice } from '../../hooks/useDocuments.js';
import { useLookupTransporter, useTransporters } from '../../hooks/useTransporters.js';
import {
  EINV_CANCEL_REASONS,
  EWB_CANCEL_REASONS,
  EWB_CONSIGNMENT_STATUSES,
  EWB_EXTEND_REASONS,
  EWB_TRANSIT_TYPES,
  EWB_VEHICLE_REASONS,
  INDIAN_STATE_MAP,
  TRANSPORT_MODE_OPTIONS,
  VEHICLE_TYPE_OPTIONS,
} from '../../constants/gstOptions.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;
const STATE_NAMES = Object.keys(INDIAN_STATE_MAP);

function KeyValueRow({ label, value, mono = false, copyValue }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!copyValue || !navigator.clipboard) return;
    await navigator.clipboard.writeText(copyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Stack direction="row" spacing={0.5} alignItems="center" sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          fontWeight={600}
          sx={{
            textAlign: 'right',
            wordBreak: 'break-all',
            ...(mono ? { fontFamily: 'monospace' } : {}),
          }}
        >
          {value}
        </Typography>
        {copyValue && (
          <Tooltip title={copied ? 'Copied!' : 'Copy'}>
            <IconButton size="small" onClick={handleCopy} sx={{ p: 0.25 }}>
              <ContentCopyOutlinedIcon sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}

function formatAddrBlock(addr) {
  if (!addr) return 'No address recorded';
  return [
    addr.address_line1,
    addr.address_line2,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
    addr.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export function DocumentDetailDialog({
  doc,
  onClose,
  onFetchIrpPayload,
  onDownloadPdf,
  isDownloadingPdf,
  isLoadingPayload,
}) {
  const [irpPayload, setIrpPayload] = useState(null);
  const [err, setErr] = useState(null);
  const [syncNotice, setSyncNotice] = useState(null);
  const einvLogQuery = useEInvoiceLog(doc);
  const qrSvgQuery = useEInvoiceQrSvg(doc);
  const syncMut = useSyncEInvoice();
  const savedEinv = einvLogQuery.data || null;

  if (!doc) return null;

  const isSalesInvoice = doc.doc_type === 'sales_invoice';

  const handleLoadPayload = async () => {
    setErr(null);
    try {
      const data = await onFetchIrpPayload({ docType: doc.doc_type, name: doc.name });
      setIrpPayload(data);
    } catch (e) {
      setErr(e);
    }
  };

  const handleSyncIrp = async () => {
    setErr(null);
    setSyncNotice(null);
    try {
      const synced = await syncMut.mutateAsync({ docType: doc.doc_type, name: doc.name });
      setSyncNotice(`Synced signed e-Invoice from IRP (archived at ${synced.archived_at || 'now'}).`);
    } catch (e) {
      setErr(e);
    }
  };

  const handleDownloadJson = async () => {
    setErr(null);
    try {
      if (isSalesInvoice && doc.irn) {
        const blob = await gstApi.downloadEInvoiceArchive(doc.doc_type, doc.name, 'json');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.name}_einvoice.json`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
      const blob = new Blob([JSON.stringify({ document: doc }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.name}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e);
    }
  };

  return (
    <Dialog open={Boolean(doc)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="h6" fontWeight={700}>
                {doc.name}
              </Typography>
              <Chip size="small" label={doc.doc_type} variant="outlined" />
              {doc.irn && <Chip size="small" color="success" label="IRN Generated" />}
              {doc.ewaybill && <Chip size="small" color="info" label={`EWB: ${doc.ewaybill}`} />}
              {doc.docstatus === 2 && <Chip size="small" color="error" label="Cancelled" />}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.4 }}>
              Posting Date: {doc.posting_date} · Company GSTIN: <span style={{ fontFamily: 'monospace' }}>{doc.company_gstin}</span>
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: '#F8FAFC' }}>
        <Stack spacing={2}>
          {err && (
            <AlertBanner
              type="error"
              title="Cannot Build IRP Payload"
              code={err.code}
              message={err.message}
              onDismiss={() => setErr(null)}
            />
          )}

          {einvLogQuery.error && (
            <AlertBanner
              type="error"
              title="Could Not Load Saved e-Invoice Details"
              code={einvLogQuery.error.code}
              message={einvLogQuery.error.message}
            />
          )}

          {syncNotice && (
            <AlertBanner
              type="success"
              title="IRP Sync Complete"
              message={syncNotice}
              onDismiss={() => setSyncNotice(null)}
            />
          )}

          {/* Auto-loaded e-Invoice Compliance Card with Scannable QR when IRN is generated */}
          {isSalesInvoice && doc.irn && (
            <Paper
              variant="outlined"
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                bgcolor: '#F0FDF4',
                borderColor: '#86EFAC',
              }}
            >
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle2" fontWeight={700} color="#166534">
                      e-Invoice (IRP) Details
                    </Typography>
                    <Chip
                      size="small"
                      color="success"
                      label={savedEinv?.is_cancelled ? 'Cancelled' : doc.einvoice_status || 'Generated'}
                    />
                  </Stack>
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    startIcon={<SyncOutlinedIcon />}
                    onClick={handleSyncIrp}
                    disabled={syncMut.isPending}
                  >
                    {syncMut.isPending ? 'Syncing...' : 'Sync from IRP'}
                  </Button>
                </Stack>
                <Divider />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                  {qrSvgQuery.data && (
                    <Box
                      sx={{
                        width: 164,
                        height: 164,
                        flexShrink: 0,
                        bgcolor: '#FFFFFF',
                        p: 0.5,
                        borderRadius: 1.5,
                        border: '1px solid #CBD5E1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvgQuery.data)}`}
                        alt="e-Invoice Signed QR"
                        style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }}
                      />
                    </Box>
                  )}
                  <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
                    <KeyValueRow label="IRN" value={doc.irn} mono copyValue={doc.irn} />
                    <KeyValueRow
                      label="Ack No"
                      value={
                        einvLogQuery.isLoading
                          ? 'Loading...'
                          : savedEinv?.acknowledgement_number || 'N/A'
                      }
                      mono
                      copyValue={savedEinv?.acknowledgement_number ? String(savedEinv.acknowledgement_number) : undefined}
                    />
                    <KeyValueRow
                      label="Acknowledged On"
                      value={einvLogQuery.isLoading ? 'Loading...' : savedEinv?.acknowledged_on || 'N/A'}
                    />
                    {savedEinv?.archived_at && (
                      <KeyValueRow label="Archived At" value={savedEinv.archived_at} />
                    )}
                    {savedEinv?.signed_qr_code && (
                      <KeyValueRow
                        label="Signed QR Token"
                        value={`${savedEinv.signed_qr_code.slice(0, 64)}${savedEinv.signed_qr_code.length > 64 ? '...' : ''}`}
                        mono
                        copyValue={savedEinv.signed_qr_code}
                      />
                    )}
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
          )}

          {/* e-Waybill Card when EWB is generated */}
          {doc.ewaybill && (
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                borderRadius: 2.5,
                bgcolor: '#EFF6FF',
                borderColor: '#93C5FD',
              }}
            >
              <Stack spacing={0.6}>
                <Typography variant="subtitle2" fontWeight={700} color="#1E40AF">
                  e-Waybill Details
                </Typography>
                <KeyValueRow label="e-Waybill No" value={doc.ewaybill} mono copyValue={String(doc.ewaybill)} />
                {doc.ewaybill_date && <KeyValueRow label="Generated On" value={doc.ewaybill_date} />}
                {doc.ewaybill_valid_upto && <KeyValueRow label="Valid Upto" value={doc.ewaybill_valid_upto} />}
                {doc.transport?.mode_of_transport && (
                  <KeyValueRow
                    label="Transport Mode"
                    value={`${doc.transport.mode_of_transport}${doc.transport.gst_vehicle_type ? ` (${doc.transport.gst_vehicle_type})` : ''}`}
                  />
                )}
                {doc.transport?.vehicle_no && <KeyValueRow label="Vehicle No" value={doc.transport.vehicle_no} mono />}
                {doc.transport?.gst_transporter_id && (
                  <KeyValueRow
                    label="Transporter"
                    value={`${doc.transport.transporter_name ? `${doc.transport.transporter_name} · ` : ''}${doc.transport.gst_transporter_id}`}
                    mono
                  />
                )}
                {doc.transport?.lr_no && (
                  <KeyValueRow
                    label="L/R No / Date"
                    value={`${doc.transport.lr_no}${doc.transport.lr_date ? ` (${doc.transport.lr_date})` : ''}`}
                  />
                )}
              </Stack>
            </Paper>
          )}

          {/* Supplier, Party & Tax Summary Cards */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, bgcolor: '#FFFFFF', height: '100%' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  PARTY & SUPPLY DETAILS
                </Typography>
                <Stack spacing={0.75}>
                  <KeyValueRow label="Party Name" value={doc.party_name} />
                  <KeyValueRow label="GST Category" value={doc.gst_category} />
                  <KeyValueRow label="Party GSTIN" value={doc.billing_address?.gstin || 'Unregistered / N/A'} mono />
                  <KeyValueRow label="Place of Supply" value={doc.place_of_supply || 'N/A'} />
                  <Divider sx={{ my: 0.5 }} />
                  <Typography variant="caption" color="text.secondary">
                    {formatAddrBlock(doc.billing_address)}
                  </Typography>
                </Stack>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, bgcolor: '#FFFFFF', height: '100%' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  TAX & AMOUNT SUMMARY
                </Typography>
                <Stack spacing={0.75}>
                  <KeyValueRow label="Taxable Value" value={fmt(doc.base_net_total)} />
                  <KeyValueRow label="IGST" value={fmt(doc.taxes?.igst)} />
                  <KeyValueRow label="CGST" value={fmt(doc.taxes?.cgst)} />
                  <KeyValueRow label="SGST" value={fmt(doc.taxes?.sgst)} />
                  <KeyValueRow
                    label="Cess"
                    value={fmt((Number(doc.taxes?.cess) || 0) + (Number(doc.taxes?.cess_non_advol) || 0))}
                  />
                  <Divider sx={{ my: 0.25 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" fontWeight={700}>
                      Grand Total
                    </Typography>
                    <Typography variant="body1" fontWeight={700} color="primary.main">
                      {fmt(doc.base_rounded_total ?? doc.base_grand_total)}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </Grid>
          </Grid>

          {/* Line Items */}
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5, bgcolor: '#FFFFFF' }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F1F5F9' }}>
                  <TableCell>Item</TableCell>
                  <TableCell>HSN/SAC</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Rate</TableCell>
                  <TableCell align="right">Taxable</TableCell>
                  <TableCell align="right">IGST</TableCell>
                  <TableCell align="right">CGST</TableCell>
                  <TableCell align="right">SGST</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(doc.items || []).map((it, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {it.item_name || it.item_code}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{it.gst_hsn_code}</TableCell>
                    <TableCell align="right">{it.qty}</TableCell>
                    <TableCell align="right">{fmt(it.rate)}</TableCell>
                    <TableCell align="right">{fmt(it.taxable_value)}</TableCell>
                    <TableCell align="right">{fmt(it.igst_amount)}</TableCell>
                    <TableCell align="right">{fmt(it.cgst_amount)}</TableCell>
                    <TableCell align="right">{fmt(it.sgst_amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {isSalesInvoice && !doc.irn && (
            <Box>
              <Button
                size="small"
                variant="outlined"
                startIcon={<CodeOutlinedIcon />}
                onClick={handleLoadPayload}
                disabled={isLoadingPayload}
              >
                {isLoadingPayload ? 'Building Payload...' : 'Preview Pre-IRN IRP JSON'}
              </Button>
            </Box>
          )}

          {irpPayload && (
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: '#0F172A',
                color: '#E2E8F0',
                maxHeight: 280,
                overflow: 'auto',
              }}
            >
              <pre style={{ margin: 0, fontSize: '0.75rem' }}>{JSON.stringify(irpPayload, null, 2)}</pre>
            </Paper>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.75, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            startIcon={<PictureAsPdfOutlinedIcon />}
            disabled={isDownloadingPdf}
            onClick={() => onDownloadPdf(doc)}
          >
            {isDownloadingPdf
              ? 'Generating PDF...'
              : doc.irn
                ? 'Download e-Invoice PDF'
                : 'Download Invoice PDF'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<DownloadOutlinedIcon />}
            onClick={handleDownloadJson}
          >
            {isSalesInvoice && doc.irn ? 'Download Signed JSON' : 'Download JSON'}
          </Button>
        </Stack>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function CancelDocumentDialog({
  open,
  doc,
  onClose,
  onSubmit,
  onIssueCreditNote,
  isPending,
}) {
  const [reason, setReason] = useState(EINV_CANCEL_REASONS[1] || 'Order Cancelled');
  const [remark, setRemark] = useState('');
  const [err, setErr] = useState(null);
  const [nowMs] = useState(() => Date.now());
  const einvLogQuery = useEInvoiceLog(open ? doc : null);

  if (!doc) return null;

  const ackStr = einvLogQuery.data?.acknowledged_on;
  let windowExpired = false;
  if (doc.irn && ackStr) {
    const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(ackStr) ? `${ackStr.replace(' ', 'T')}Z` : ackStr;
    const ackMs = Date.parse(normalized);
    if (Number.isFinite(ackMs) && nowMs - ackMs > 24 * 3600 * 1000) {
      windowExpired = true;
    }
  }
  const showCreditNoteOption = windowExpired || err?.code === 'EINV_CANCEL_WINDOW_EXPIRED';

  const handleConfirm = async () => {
    setErr(null);
    try {
      await onSubmit(
        doc.irn
          ? { docType: doc.doc_type, name: doc.name, auto_cancel_irn: true, reason, remark: remark || reason }
          : { docType: doc.doc_type, name: doc.name },
      );
      onClose();
    } catch (e) {
      setErr(e);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Cancel Document ({doc.name})</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5} sx={{ mt: 0.5 }}>
          {err && (
            <AlertBanner
              type="error"
              title={err.code || 'Cancel Failed'}
              code={err.code}
              message={err.message}
              onDismiss={() => setErr(null)}
            />
          )}

          {doc.irn ? (
            showCreditNoteOption ? (
              <AlertBanner
                type="info"
                title="24-Hour IRN Cancel Window Expired"
                message="This e-Invoice was generated more than 24 hours ago. Portal rules do not allow cancelling the IRN directly — please issue a Credit Note instead."
              />
            ) : (
              <>
                <Typography variant="body2" color="text.secondary">
                  {doc.ewaybill
                    ? `This Sales Invoice has an active IRN and e-Waybill (${doc.ewaybill}). Cancelling will cancel the e-Waybill first, then cancel the IRN (if within 24 hours).`
                    : 'This Sales Invoice has an active IRN. Cancelling will automatically cancel the IRN on IRP (if within 24 hours) and mark the invoice cancelled.'}
                </Typography>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="IRN Cancel Reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                >
                  {EINV_CANCEL_REASONS.map((r) => (
                    <MenuItem key={r} value={r}>
                      {r}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  fullWidth
                  size="small"
                  label="Remark"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
              </>
            )
          ) : (
            <Typography variant="body2" color="text.secondary">
              Mark {doc.doc_type} <strong>{doc.name}</strong> as Cancelled (`docstatus = 2`)?
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        {showCreditNoteOption ? (
          <Button
            variant="contained"
            color="primary"
            onClick={() => {
              onClose();
              onIssueCreditNote(doc);
            }}
          >
            Issue Credit Note
          </Button>
        ) : (
          <Button variant="contained" color="error" disabled={isPending} onClick={handleConfirm}>
            {isPending ? 'Cancelling...' : doc.irn ? 'Auto-Cancel IRN & Document' : 'Confirm Cancel'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export function CancelReasonDialog({
  open,
  title,
  reasons,
  activeEwaybill = '',
  showCreatedOn = false,
  defaultCreatedOn = '',
  onClose,
  onSubmit,
  isPending,
}) {
  const [reason, setReason] = useState(reasons[0] || 'Data Entry Mistake');
  const [remark, setRemark] = useState('');
  const [createdOn, setCreatedOn] = useState(defaultCreatedOn || '');
  const [autoCancelEwb, setAutoCancelEwb] = useState(false);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.75} sx={{ mt: 0.5 }}>
          {activeEwaybill && (
            <AlertBanner
              type="info"
              title="Active e-Waybill Exists"
              message={`e-Waybill ${activeEwaybill} is active. Govt NIC rules require cancelling the e-Waybill before cancelling the IRN.`}
            />
          )}
          <TextField
            select
            fullWidth
            size="small"
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            {reasons.map((r) => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            size="small"
            label="Remark"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
          {activeEwaybill && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={autoCancelEwb}
                  onChange={(e) => setAutoCancelEwb(e.target.checked)}
                />
              }
              label={<Typography variant="body2">Auto-cancel e-Waybill ({activeEwaybill}) first</Typography>}
            />
          )}
          {showCreatedOn && (
            <TextField
              fullWidth
              size="small"
              label="Created On (ISO optional, 24h window check)"
              placeholder="2026-12-24T10:00:00Z"
              value={createdOn}
              onChange={(e) => setCreatedOn(e.target.value)}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="error"
          disabled={isPending}
          onClick={() =>
            onSubmit({
              reason,
              remark: remark || reason,
              ...(activeEwaybill ? { auto_cancel_ewb: autoCancelEwb } : {}),
              ...(showCreatedOn && createdOn ? { created_on: createdOn } : {}),
            })
          }
        >
          {isPending ? 'Submitting...' : 'Confirm Cancel'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function UpdateVehicleDialog({ open, doc, onClose, onSubmit, isPending }) {
  const tr = doc?.transport || {};
  const [vehicleNo, setVehicleNo] = useState(tr.vehicle_no || '');
  const [modeOfTransport, setModeOfTransport] = useState(tr.mode_of_transport || 'Road');
  const [vehicleType, setVehicleType] = useState(tr.gst_vehicle_type || 'Regular');
  const [lrNo, setLrNo] = useState(tr.lr_no || '');
  const [lrDate, setLrDate] = useState(tr.lr_date || '');
  const [placeOfChange, setPlaceOfChange] = useState(
    tr.place_of_change || doc?.dispatch_address?.city || doc?.company_address?.city || 'Chennai',
  );
  const [state, setState] = useState(
    tr.part_b_state || doc?.dispatch_address?.state || doc?.company_address?.state || 'Tamil Nadu',
  );
  const [reason, setReason] = useState(EWB_VEHICLE_REASONS[0]);
  const [remark, setRemark] = useState('');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Update Vehicle (e-Waybill Part-B)</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5} sx={{ mt: 0.5 }}>
          <Paper variant="outlined" sx={{ p: 1.25, borderRadius: 2, bgcolor: '#F8FAFC' }}>
            <Stack spacing={0.25}>
              <Typography variant="caption" color="text.secondary">
                e-Waybill <strong>{doc?.ewaybill}</strong>
                {doc?.ewaybill_valid_upto ? ` · Valid Upto ${doc.ewaybill_valid_upto}` : ''}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Part-B updates vehicle/transport details only (use Extend e-Waybill Validity to extend expiry).
              </Typography>
            </Stack>
          </Paper>
          <Grid container spacing={1.25}>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Mode *"
                value={modeOfTransport}
                onChange={(e) => setModeOfTransport(e.target.value)}
              >
                {TRANSPORT_MODE_OPTIONS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Vehicle Type"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
              >
                {VEHICLE_TYPE_OPTIONS.map((v) => (
                  <MenuItem key={v} value={v}>
                    {v}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
          <TextField
            fullWidth
            size="small"
            label="Vehicle No *"
            value={vehicleNo}
            onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
            placeholder="TN47AB1234"
          />
          <Grid container spacing={1.25}>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="L/R No (Trans Doc No)"
                value={lrNo}
                onChange={(e) => setLrNo(e.target.value)}
                placeholder="LR-2026-001"
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="L/R Date"
                InputLabelProps={{ shrink: true }}
                value={lrDate}
                onChange={(e) => setLrDate(e.target.value)}
              />
            </Grid>
          </Grid>
          <TextField
            fullWidth
            size="small"
            label="Place of Change *"
            value={placeOfChange}
            onChange={(e) => setPlaceOfChange(e.target.value)}
          />
          <TextField
            select
            fullWidth
            size="small"
            label="State *"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            {STATE_NAMES.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            size="small"
            label="Reason *"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            {EWB_VEHICLE_REASONS.map((r) => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            size="small"
            label="Remark"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={isPending}
          onClick={() =>
            onSubmit({
              ...(vehicleNo.trim() ? { vehicle_no: vehicleNo.trim() } : {}),
              mode_of_transport: modeOfTransport,
              gst_vehicle_type: vehicleType,
              lr_no: lrNo.trim(),
              lr_date: lrDate || '',
              place_of_change: placeOfChange,
              state,
              reason,
              remark: remark || reason,
            })
          }
        >
          {isPending ? 'Updating...' : 'Update Vehicle'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function UpdateTransporterDialog({ open, doc, onClose, onSubmit, isPending }) {
  const [transporterId, setTransporterId] = useState(doc?.transport?.gst_transporter_id || '');
  const [transporterName, setTransporterName] = useState(doc?.transport?.transporter_name || '');
  const [lookupErr, setLookupErr] = useState(null);

  const transportersQuery = useTransporters({ active: 'true' });
  const savedTransporters = Array.isArray(transportersQuery.data) ? transportersQuery.data : [];
  const lookupMut = useLookupTransporter();

  const handleFetchPortal = async () => {
    const id = transporterId.trim().toUpperCase();
    if (!id) return;
    setLookupErr(null);
    try {
      const info = await lookupMut.mutateAsync({ trnNo: id, save: true });
      setTransporterId(info.transporter_id || id);
      setTransporterName(info.transporter_name || info.legal_name || '');
    } catch (e) {
      setLookupErr(e);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Update Transporter (e-Waybill)</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5} sx={{ mt: 0.5 }}>
          {lookupErr && (
            <AlertBanner
              type="error"
              title={lookupErr.code || 'Lookup Failed'}
              code={lookupErr.code}
              message={lookupErr.message}
              onDismiss={() => setLookupErr(null)}
            />
          )}
          {savedTransporters.length > 0 && (
            <TextField
              select
              fullWidth
              size="small"
              label="Select Saved Transporter"
              value={
                savedTransporters.some((t) => t.transporter_id === transporterId) ? transporterId : ''
              }
              onChange={(e) => {
                const t = savedTransporters.find((x) => x.transporter_id === e.target.value);
                if (!t) return;
                setTransporterId(t.transporter_id);
                setTransporterName(t.transporter_name || t.legal_name || '');
              }}
            >
              <MenuItem value="">Pick from Transporter Master...</MenuItem>
              {savedTransporters.map((t) => (
                <MenuItem key={t.transporter_id} value={t.transporter_id}>
                  {t.transporter_name || t.transporter_id} ({t.transporter_id})
                </MenuItem>
              ))}
            </TextField>
          )}
          <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
            <TextField
              fullWidth
              size="small"
              label="GST Transporter ID (15 chars) *"
              value={transporterId}
              onChange={(e) => setTransporterId(e.target.value.toUpperCase())}
              inputProps={{ maxLength: 15, style: { fontFamily: 'monospace' } }}
            />
            <Button
              size="small"
              variant="outlined"
              startIcon={<SyncOutlinedIcon sx={{ fontSize: 15 }} />}
              disabled={!transporterId.trim() || lookupMut.isPending}
              onClick={handleFetchPortal}
              sx={{ whiteSpace: 'nowrap', height: 40, flexShrink: 0 }}
            >
              {lookupMut.isPending ? '...' : 'Fetch'}
            </Button>
          </Box>
          <TextField
            fullWidth
            size="small"
            label="Transporter Name"
            value={transporterName}
            onChange={(e) => setTransporterName(e.target.value)}
          />
          {doc?.ewaybill_valid_upto && (
            <Typography variant="caption" color="text.secondary">
              Current EWB Valid Upto: <strong>{doc.ewaybill_valid_upto}</strong>
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={isPending || !transporterId.trim()}
          onClick={() =>
            onSubmit({
              gst_transporter_id: transporterId.trim(),
              ...(transporterName.trim() ? { transporter_name: transporterName.trim() } : {}),
            })
          }
        >
          {isPending ? 'Updating...' : 'Update Transporter'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ExtendValidityDialog({ open, doc, onClose, onSubmit, isPending }) {
  const hasAssignedTransporter = Boolean(
    doc?.transport?.gst_transporter_id && doc.transport.gst_transporter_id !== doc?.company_gstin,
  );
  const [currentPlace, setCurrentPlace] = useState(doc?.company_address?.city || '');
  const [currentState, setCurrentState] = useState(doc?.company_address?.state || 'Tamil Nadu');
  const [currentPincode, setCurrentPincode] = useState(doc?.company_address?.pincode || '');
  const [remainingDistance, setRemainingDistance] = useState(doc?.transport?.distance || 50);
  const [consignmentStatus, setConsignmentStatus] = useState(EWB_CONSIGNMENT_STATUSES[0]);
  const [transitType, setTransitType] = useState(EWB_TRANSIT_TYPES[0]);
  const [reason, setReason] = useState(EWB_EXTEND_REASONS[0]);
  const [remark, setRemark] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [addressLine3, setAddressLine3] = useState('');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Extend e-Waybill Validity</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5} sx={{ mt: 0.25 }}>
          {hasAssignedTransporter && (
            <AlertBanner
              type="warning"
              title="Transporter Assigned"
              message={`GST Transporter ID (${doc.transport.gst_transporter_id}) is assigned on this e-Waybill. Under GST rules, only the transporter can extend its validity.`}
            />
          )}
          <Paper variant="outlined" sx={{ p: 1.25, borderRadius: 2, bgcolor: '#F8FAFC' }}>
            <Typography variant="caption" color="text.secondary">
              e-Waybill <strong>{doc?.ewaybill}</strong> · Current Valid Upto:{' '}
              <strong>{doc?.ewaybill_valid_upto || 'Not set'}</strong> (portal extends +2 days when within ±8h window)
            </Typography>
          </Paper>
        </Stack>
        <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Current Place *"
              value={currentPlace}
              onChange={(e) => setCurrentPlace(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Current State *"
              value={currentState}
              onChange={(e) => setCurrentState(e.target.value)}
            >
              {STATE_NAMES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Current Pincode *"
              value={currentPincode}
              onChange={(e) => setCurrentPincode(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Remaining Distance (km) *"
              value={remainingDistance}
              onChange={(e) => setRemainingDistance(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Consignment Status *"
              value={consignmentStatus}
              onChange={(e) => setConsignmentStatus(e.target.value)}
            >
              {EWB_CONSIGNMENT_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {consignmentStatus === 'In Transit' && (
            <>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Transit Type *"
                  value={transitType}
                  onChange={(e) => setTransitType(e.target.value)}
                >
                  {EWB_TRANSIT_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>
                      {t}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Transit Address Line 1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Transit Address Line 2"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Transit Address Line 3"
                  value={addressLine3}
                  onChange={(e) => setAddressLine3(e.target.value)}
                />
              </Grid>
            </>
          )}

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Reason *"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {EWB_EXTEND_REASONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Current Valid Upto"
              value={doc?.ewaybill_valid_upto || 'Loaded from EWB Log'}
              InputProps={{ readOnly: true }}
              helperText="Portal allows extension only within ±8h of this expiry"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              size="small"
              label="Remark"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={isPending}
          onClick={() =>
            onSubmit({
              current_place: currentPlace,
              current_state: currentState,
              current_pincode: currentPincode,
              remaining_distance: Number(remainingDistance),
              consignment_status: consignmentStatus,
              ...(consignmentStatus === 'In Transit'
                ? {
                    transit_type: transitType,
                    address_line1: addressLine1,
                    address_line2: addressLine2,
                    address_line3: addressLine3,
                  }
                : {}),
              reason,
              remark: remark || reason,
            })
          }
        >
          {isPending ? 'Extending...' : 'Extend Validity'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export { EINV_CANCEL_REASONS, EWB_CANCEL_REASONS };

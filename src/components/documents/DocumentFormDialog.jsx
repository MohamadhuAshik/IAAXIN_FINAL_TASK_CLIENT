import { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AutoFixHighOutlinedIcon from '@mui/icons-material/AutoFixHighOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import {
  DOC_TYPE_OPTIONS,
  DOCUMENT_GST_CATEGORIES,
  GST_TREATMENT_OPTIONS,
  INDIAN_STATE_MAP,
  TRANSPORT_MODE_OPTIONS,
  VEHICLE_TYPE_OPTIONS,
} from '../../constants/gstOptions.js';
import { useGstSettings } from '../../hooks/useGstSettings.js';
import { useLookupTransporter, useTransporters } from '../../hooks/useTransporters.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (n) => `₹ ${INR.format(Number(n) || 0)}`;
const STATE_NAMES = Object.keys(INDIAN_STATE_MAP);

const todayIso = () => new Date().toISOString().slice(0, 10);

const emptyAddress = (defaults = {}) => ({
  address_title: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: 'Tamil Nadu',
  pincode: '',
  country: 'India',
  gstin: '',
  ...defaults,
});

const emptyItem = (overrides = {}) => ({
  item_code: 'GOODS-01',
  item_name: 'Electronic Equipment',
  gst_hsn_code: '85176290',
  uom: 'Nos',
  qty: 1,
  rate: 60000,
  discount_amount: 0,
  gst_treatment: 'Taxable',
  gst_rate: 18,
  cess_rate: 0,
  ...overrides,
});

function buildInitialForm(gstins = [], initialDoc = null) {
  if (initialDoc) {
    return {
      doc_type: initialDoc.doc_type || 'sales_invoice',
      name: initialDoc.name || `CRN-${String(Math.floor(100 + Math.random() * 900))}`,
      posting_date: todayIso(),
      company_gstin: initialDoc.company_gstin || '',
      company_name: initialDoc.company_name || '',
      gst_category: initialDoc.gst_category || 'Registered Regular',
      party_name: initialDoc.party_name || '',
      bill_no: initialDoc.bill_no || '',
      bill_date: initialDoc.bill_date || '',
      bill_of_entry_no: initialDoc.bill_of_entry_no || '',
      bill_of_entry_date: initialDoc.bill_of_entry_date || '',
      is_return: Boolean(initialDoc.is_return),
      return_against: initialDoc.return_against || null,
      is_reverse_charge: Boolean(initialDoc.is_reverse_charge),
      company_address: emptyAddress(initialDoc.company_address || {}),
      include_billing_address: Boolean(initialDoc.billing_address),
      billing_address: emptyAddress(initialDoc.billing_address || {}),
      same_shipping_address: !initialDoc.shipping_address,
      shipping_address: emptyAddress(initialDoc.shipping_address || {}),
      include_transport: Boolean(initialDoc.transport),
      transport: {
        mode_of_transport: initialDoc.transport?.mode_of_transport || 'Road',
        distance: initialDoc.transport?.distance ?? '',
        vehicle_no: initialDoc.transport?.vehicle_no || '',
        gst_vehicle_type: initialDoc.transport?.gst_vehicle_type || 'Regular',
        gst_transporter_id: initialDoc.transport?.gst_transporter_id || '',
        transporter_name: initialDoc.transport?.transporter_name || '',
        lr_no: initialDoc.transport?.lr_no || '',
        lr_date: initialDoc.transport?.lr_date || '',
      },
      items: Array.isArray(initialDoc.items) && initialDoc.items.length
        ? initialDoc.items.map((it) => emptyItem({
            item_code: it.item_code || 'GOODS-01',
            item_name: it.item_name || 'Item',
            gst_hsn_code: it.gst_hsn_code || '85176290',
            uom: it.uom || 'Nos',
            qty: initialDoc.is_return ? -Math.abs(Number(it.qty) || 1) : Number(it.qty) || 1,
            rate: Number(it.rate) || 0,
            discount_amount: Number(it.discount_amount) || 0,
            gst_treatment: it.gst_treatment || 'Taxable',
            gst_rate: Number(it.gst_rate) || 0,
            cess_rate: Number(it.cess_rate) || 0,
          }))
        : [emptyItem()],
    };
  }
  const active = gstins.find((g) => g.is_active !== false) || gstins[0] || null;
  const addr = active?.addresses?.[0] || {};
  const state = active?.state || addr.state || 'Tamil Nadu';
  return {
    doc_type: 'sales_invoice',
    name: `INV-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
    posting_date: todayIso(),
    company_gstin: active?.gstin || '',
    company_name: active?.legal_name || active?.trade_name || active?.branch_name || '',
    gst_category: 'Registered Regular',
    party_name: '',
    bill_no: '',
    bill_date: '',
    bill_of_entry_no: '',
    bill_of_entry_date: '',
    is_return: false,
    return_against: null,
    is_reverse_charge: false,
    company_address: emptyAddress({
      address_title: active?.legal_name || active?.trade_name || active?.branch_name || '',
      address_line1: addr.address_line1 || '',
      address_line2: addr.address_line2 || '',
      city: addr.city || '',
      state,
      pincode: addr.pincode || '',
      country: 'India',
      gstin: active?.gstin || '',
    }),
    include_billing_address: true,
    billing_address: emptyAddress({
      state: 'Karnataka',
    }),
    same_shipping_address: true,
    shipping_address: emptyAddress({
      state: 'Karnataka',
    }),
    include_transport: true,
    transport: {
      mode_of_transport: 'Road',
      distance: 150,
      vehicle_no: 'TN47AB1234',
      gst_vehicle_type: 'Regular',
      gst_transporter_id: '',
      transporter_name: '',
      lr_no: '',
      lr_date: '',
    },
    items: [emptyItem()],
  };
}

function normalizeAddress(addr, fallbackGstin = null) {
  const state = addr.state || null;
  const stateNum = state && INDIAN_STATE_MAP[state] ? INDIAN_STATE_MAP[state] : null;
  return {
    address_title: addr.address_title.trim(),
    address_line1: addr.address_line1.trim(),
    ...(addr.address_line2?.trim() ? { address_line2: addr.address_line2.trim() } : {}),
    city: addr.city.trim(),
    pincode: String(addr.pincode || '').trim(),
    ...(state ? { state } : {}),
    ...(stateNum ? { gst_state_number: stateNum } : {}),
    country: (addr.country || 'India').trim(),
    gstin: addr.gstin?.trim() ? addr.gstin.trim().toUpperCase() : fallbackGstin,
  };
}

function buildPayload(form) {
  const companyGstin = form.company_gstin.trim().toUpperCase();
  const payload = {
    doc_type: form.doc_type,
    name: form.name.trim(),
    posting_date: form.posting_date,
    company_gstin: companyGstin,
    company_name: form.company_name.trim(),
    company_address: normalizeAddress(form.company_address, companyGstin),
    party_name: form.party_name.trim(),
    gst_category: form.gst_category,
    is_return: Boolean(form.is_return),
    ...(form.is_return && form.return_against ? { return_against: form.return_against } : {}),
    is_reverse_charge: Boolean(form.is_reverse_charge),
    items: form.items.map((it, idx) => ({
      idx: idx + 1,
      item_code: it.item_code.trim() || `ITEM-${idx + 1}`,
      item_name: it.item_name.trim() || it.item_code.trim() || `Item ${idx + 1}`,
      gst_hsn_code: String(it.gst_hsn_code || '').trim(),
      uom: (it.uom || 'Nos').trim(),
      qty: Number(it.qty) || 0,
      rate: Number(it.rate) || 0,
      discount_amount: Number(it.discount_amount) || 0,
      gst_treatment: it.gst_treatment || 'Taxable',
      gst_rate: Number(it.gst_rate) || 0,
      cess_rate: Number(it.cess_rate) || 0,
    })),
  };

  if (form.include_billing_address) {
    payload.billing_address = normalizeAddress(form.billing_address, null);
  } else {
    payload.billing_address = null;
  }

  if (!form.same_shipping_address) {
    payload.shipping_address = normalizeAddress(form.shipping_address, null);
  }

  if (form.doc_type === 'purchase_invoice') {
    if (form.bill_no?.trim()) payload.bill_no = form.bill_no.trim();
    if (form.bill_date) payload.bill_date = form.bill_date;
  }

  if (form.doc_type === 'bill_of_entry') {
    payload.bill_of_entry_no = form.bill_of_entry_no.trim();
    payload.bill_of_entry_date = form.bill_of_entry_date;
  }

  if (form.doc_type !== 'bill_of_entry' && form.include_transport) {
    const t = form.transport;
    const hasAny =
      t.mode_of_transport ||
      t.distance !== '' ||
      t.vehicle_no?.trim() ||
      t.gst_transporter_id?.trim() ||
      t.transporter_name?.trim() ||
      t.lr_no?.trim();
    if (hasAny) {
      payload.transport = {
        mode_of_transport: t.mode_of_transport || null,
        distance: t.distance === '' || t.distance === null ? null : Math.trunc(Number(t.distance) || 0),
        gst_vehicle_type: t.gst_vehicle_type || null,
        vehicle_no: t.vehicle_no?.trim() ? t.vehicle_no.trim().toUpperCase() : null,
        gst_transporter_id: t.gst_transporter_id?.trim()
          ? t.gst_transporter_id.trim().toUpperCase()
          : null,
        transporter_name: t.transporter_name?.trim() || null,
        lr_no: t.lr_no?.trim() || null,
        lr_date: t.lr_date || null,
      };
    }
  }

  return payload;
}

export function DocumentFormDialog({
  open,
  gstins = [],
  initialDoc = null,
  onClose,
  onCalculate,
  onSave,
  isCalculating,
  isSaving,
}) {
  const [form, setForm] = useState(() => buildInitialForm(gstins, initialDoc));
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const settingsQuery = useGstSettings(form.company_gstin || undefined);
  const einvEnabled = Boolean(settingsQuery.data?.enable_e_invoice);
  const ewbEnabled = Boolean(settingsQuery.data?.enable_e_waybill);
  const canAutoGenerate =
    form.doc_type === 'sales_invoice' ? einvEnabled || ewbEnabled : ewbEnabled;
  const defaultAutoGenerate = Boolean(
    (form.doc_type === 'sales_invoice' && settingsQuery.data?.auto_generate_e_invoice && einvEnabled) ||
      (settingsQuery.data?.auto_generate_e_waybill && ewbEnabled),
  );
  const [autoGenerateOverride, setAutoGenerateOverride] = useState(null);
  const transportersQuery = useTransporters({ active: 'true' });
  const savedTransporters = Array.isArray(transportersQuery.data) ? transportersQuery.data : [];
  const lookupTransporterMut = useLookupTransporter();
  const autoGenerate =
    canAutoGenerate && (autoGenerateOverride !== null ? autoGenerateOverride : defaultAutoGenerate);

  const selectCompanyGstin = (gstin) => {
    const entry = gstins.find((g) => g.gstin === gstin);
    const addr = entry?.addresses?.[0] || {};
    const compName = entry?.legal_name || entry?.trade_name || entry?.branch_name || form.company_name;
    setForm((prev) => ({
      ...prev,
      company_gstin: gstin,
      company_name: compName,
      company_address: {
        ...prev.company_address,
        address_title: compName || prev.company_address.address_title,
        address_line1: addr.address_line1 || prev.company_address.address_line1,
        address_line2: addr.address_line2 || prev.company_address.address_line2,
        city: addr.city || prev.company_address.city,
        state: entry?.state || addr.state || prev.company_address.state,
        pincode: addr.pincode || prev.company_address.pincode,
        gstin,
      },
    }));
  };

  const loadSampleB2B = () => {
    const active = gstins.find((g) => g.is_active !== false) || gstins[0];
    const addr = active?.addresses?.[0] || {};
    const coState = active?.state || addr.state || 'Tamil Nadu';
    const coGstin = active?.gstin || '33AAACI1195H1ZT';
    const coName = active?.legal_name || active?.trade_name || 'Iaaxin Tech Labs';
    setForm((prev) => ({
      ...prev,
      doc_type: 'sales_invoice',
      name: `INV-26-${String(Math.floor(100 + Math.random() * 900))}`,
      posting_date: todayIso(),
      company_gstin: coGstin,
      company_name: coName,
      gst_category: 'Registered Regular',
      party_name: 'Acme Karnataka Pvt Ltd',
      is_return: false,
      is_reverse_charge: false,
      company_address: {
        address_title: coName,
        address_line1: addr.address_line1 || '12 Anna Salai',
        address_line2: addr.address_line2 || '',
        city: addr.city || 'Chennai',
        state: coState,
        pincode: addr.pincode || '600002',
        country: 'India',
        gstin: coGstin,
      },
      include_billing_address: true,
      billing_address: {
        address_title: 'Acme Karnataka Pvt Ltd',
        address_line1: '1 MG Road',
        address_line2: '',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        country: 'India',
        gstin: '29AAFCA7488L1ZW',
      },
      same_shipping_address: true,
      include_transport: true,
      transport: {
        mode_of_transport: 'Road',
        distance: 350,
        vehicle_no: 'TN09AB4321',
        gst_vehicle_type: 'Regular',
        gst_transporter_id: '',
        transporter_name: '',
        lr_no: '',
        lr_date: '',
      },
      items: [emptyItem()],
    }));
    setPreview(null);
    setError(null);
  };

  const updateAddr = (which, key, value) => {
    setForm((prev) => ({
      ...prev,
      [which]: { ...prev[which], [key]: value },
    }));
  };

  const updateItem = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [key]: value } : it)),
    }));
  };

  const addItem = () => setForm((prev) => ({ ...prev, items: [...prev.items, emptyItem({ item_code: `ITEM-${prev.items.length + 1}` })] }));
  const removeItem = (idx) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const handleCalculate = async () => {
    setError(null);
    try {
      const res = await onCalculate(buildPayload(form));
      setPreview(res);
    } catch (e) {
      setError(e);
    }
  };

  const handleSave = async () => {
    setError(null);
    try {
      await onSave(buildPayload(form), { autoGenerate });
      onClose();
    } catch (e) {
      setError(e);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>
            New GST Document
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Enter party, address, line items, and transport details to compute GST and save your document.
          </Typography>
        </Box>
        <Button size="small" variant="outlined" startIcon={<AutoFixHighOutlinedIcon />} onClick={loadSampleB2B}>
          Fill Sample Goods Invoice
        </Button>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.25}>
          {error && (
            <AlertBanner
              type="error"
              title="Validation / API Error"
              code={error.code}
              message={error.message}
              onDismiss={() => setError(null)}
            />
          )}

          {/* Header fields */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Document Type"
                value={form.doc_type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setForm((p) => {
                    const isBoe = nextType === 'bill_of_entry';
                    const nextCat = isBoe && !['Overseas', 'SEZ'].includes(p.gst_category)
                      ? 'Overseas'
                      : p.gst_category;
                    return {
                      ...p,
                      doc_type: nextType,
                      gst_category: nextCat,
                      include_transport: !isBoe,
                    };
                  });
                }}
              >
                {DOC_TYPE_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                size="small"
                label="Document No (Name) *"
                helperText="Sales invoice max 16 chars [A-Za-z0-9/-]"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                type="date"
                fullWidth
                size="small"
                label="Posting Date *"
                slotProps={{ inputLabel: { shrink: true } }}
                value={form.posting_date}
                onChange={(e) => setForm((p) => ({ ...p, posting_date: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="GST Category *"
                value={form.gst_category}
                onChange={(e) => setForm((p) => ({ ...p, gst_category: e.target.value }))}
              >
                {(form.doc_type === 'bill_of_entry'
                  ? DOCUMENT_GST_CATEGORIES.filter((c) => ['Overseas', 'SEZ'].includes(c))
                  : DOCUMENT_GST_CATEGORIES
                ).map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              {gstins.length > 0 ? (
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Company GSTIN *"
                  value={form.company_gstin}
                  onChange={(e) => selectCompanyGstin(e.target.value)}
                >
                  {gstins.map((g) => (
                    <MenuItem key={g.gstin} value={g.gstin}>
                      {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              ) : (
                <TextField
                  fullWidth
                  size="small"
                  label="Company GSTIN *"
                  value={form.company_gstin}
                  onChange={(e) => setForm((p) => ({ ...p, company_gstin: e.target.value }))}
                />
              )}
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Company Name *"
                value={form.company_name}
                onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Party Name (Customer / Supplier) *"
                value={form.party_name}
                onChange={(e) => setForm((p) => ({ ...p, party_name: e.target.value }))}
              />
            </Grid>

            {form.doc_type === 'purchase_invoice' && (
              <>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Supplier Bill No"
                    value={form.bill_no}
                    onChange={(e) => setForm((p) => ({ ...p, bill_no: e.target.value }))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    type="date"
                    fullWidth
                    size="small"
                    label="Supplier Bill Date"
                    slotProps={{ inputLabel: { shrink: true } }}
                    value={form.bill_date}
                    onChange={(e) => setForm((p) => ({ ...p, bill_date: e.target.value }))}
                  />
                </Grid>
              </>
            )}

            {form.doc_type === 'bill_of_entry' && (
              <>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Bill of Entry No *"
                    value={form.bill_of_entry_no}
                    onChange={(e) => setForm((p) => ({ ...p, bill_of_entry_no: e.target.value }))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    type="date"
                    fullWidth
                    size="small"
                    label="Bill of Entry Date *"
                    slotProps={{ inputLabel: { shrink: true } }}
                    value={form.bill_of_entry_date}
                    onChange={(e) => setForm((p) => ({ ...p, bill_of_entry_date: e.target.value }))}
                  />
                </Grid>
              </>
            )}

            <Grid size={{ xs: 12 }}>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={form.is_return}
                      onChange={(e) => setForm((p) => ({ ...p, is_return: e.target.checked }))}
                    />
                  }
                  label={<Typography variant="body2">Return / Credit-Debit Note (is_return)</Typography>}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={form.is_reverse_charge}
                      onChange={(e) => setForm((p) => ({ ...p, is_reverse_charge: e.target.checked }))}
                    />
                  }
                  label={<Typography variant="body2">Reverse Charge (RCM)</Typography>}
                />
              </Stack>
            </Grid>
          </Grid>

          <Divider />

          {/* Addresses */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.25 }}>
                  Company Address (Dispatch / Bill From)
                </Typography>
                <Grid container spacing={1.25}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Address Title *"
                      value={form.company_address.address_title}
                      onChange={(e) => updateAddr('company_address', 'address_title', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Address Line 1 *"
                      value={form.company_address.address_line1}
                      onChange={(e) => updateAddr('company_address', 'address_line1', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="City *"
                      value={form.company_address.city}
                      onChange={(e) => updateAddr('company_address', 'city', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="State *"
                      value={form.company_address.state}
                      onChange={(e) => updateAddr('company_address', 'state', e.target.value)}
                    >
                      {STATE_NAMES.map((s) => (
                        <MenuItem key={s} value={s}>
                          {s} ({INDIAN_STATE_MAP[s]})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Pincode *"
                      value={form.company_address.pincode}
                      onChange={(e) => updateAddr('company_address', 'pincode', e.target.value)}
                    />
                  </Grid>
                </Grid>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Party Billing Address
                  </Typography>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={form.include_billing_address}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, include_billing_address: e.target.checked }))
                        }
                      />
                    }
                    label={<Typography variant="caption">Include Address</Typography>}
                  />
                </Box>
                {form.include_billing_address && (
                  <Grid container spacing={1.25}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Party GSTIN"
                        placeholder="Required for B2B / e-Invoice"
                        value={form.billing_address.gstin}
                        onChange={(e) => updateAddr('billing_address', 'gstin', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Address Title *"
                        value={form.billing_address.address_title}
                        onChange={(e) => updateAddr('billing_address', 'address_title', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Address Line 1 *"
                        value={form.billing_address.address_line1}
                        onChange={(e) => updateAddr('billing_address', 'address_line1', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="City *"
                        value={form.billing_address.city}
                        onChange={(e) => updateAddr('billing_address', 'city', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="State *"
                        value={form.billing_address.state}
                        onChange={(e) => updateAddr('billing_address', 'state', e.target.value)}
                      >
                        {STATE_NAMES.map((s) => (
                          <MenuItem key={s} value={s}>
                            {s} ({INDIAN_STATE_MAP[s]})
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Pincode *"
                        value={form.billing_address.pincode}
                        onChange={(e) => updateAddr('billing_address', 'pincode', e.target.value)}
                      />
                    </Grid>
                  </Grid>
                )}
              </Paper>
            </Grid>
          </Grid>

          {/* Items table */}
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Line Items (Goods HSN e.g. 85176290 for e-Waybill; SAC 99xxxx for Services)
              </Typography>
              <Button size="small" startIcon={<AddIcon />} onClick={addItem}>
                Add Item
              </Button>
            </Box>
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    <TableCell>Item Code</TableCell>
                    <TableCell>Item Name</TableCell>
                    <TableCell>HSN / SAC</TableCell>
                    <TableCell>UOM</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell>Rate (₹)</TableCell>
                    <TableCell>Treatment</TableCell>
                    <TableCell>GST %</TableCell>
                    <TableCell width={40} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {form.items.map((it, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <TextField
                          size="small"
                          value={it.item_code}
                          onChange={(e) => updateItem(idx, 'item_code', e.target.value)}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={it.item_name}
                          onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                          sx={{ width: 150 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={it.gst_hsn_code}
                          onChange={(e) => updateItem(idx, 'gst_hsn_code', e.target.value)}
                          sx={{ width: 105 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={it.uom}
                          onChange={(e) => updateItem(idx, 'uom', e.target.value)}
                          sx={{ width: 70 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={it.qty}
                          onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                          sx={{ width: 75 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={it.rate}
                          onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={it.gst_treatment}
                          onChange={(e) => updateItem(idx, 'gst_treatment', e.target.value)}
                          sx={{ width: 120 }}
                        >
                          {GST_TREATMENT_OPTIONS.map((t) => (
                            <MenuItem key={t} value={t}>
                              {t}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          value={it.gst_rate}
                          onChange={(e) => updateItem(idx, 'gst_rate', e.target.value)}
                          sx={{ width: 70 }}
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="error"
                          disabled={form.items.length <= 1}
                          onClick={() => removeItem(idx)}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Transport section (hidden for Bill of Entry) */}
          {form.doc_type !== 'bill_of_entry' && (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Transport Details (for e-Waybill)
                </Typography>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={form.include_transport}
                      onChange={(e) => setForm((p) => ({ ...p, include_transport: e.target.checked }))}
                    />
                  }
                  label={<Typography variant="caption">Include Transport</Typography>}
                />
              </Box>
              {form.include_transport && (
                <Grid container spacing={1.25}>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Mode"
                      value={form.transport.mode_of_transport}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, mode_of_transport: e.target.value },
                        }))
                      }
                    >
                      {TRANSPORT_MODE_OPTIONS.map((m) => (
                        <MenuItem key={m} value={m}>
                          {m}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 2 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Distance (km)"
                      value={form.transport.distance}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, distance: e.target.value },
                        }))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 2.5 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Vehicle No"
                      value={form.transport.vehicle_no}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, vehicle_no: e.target.value },
                        }))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 2 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Vehicle Type"
                      value={form.transport.gst_vehicle_type}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, gst_vehicle_type: e.target.value },
                        }))
                      }
                    >
                      {VEHICLE_TYPE_OPTIONS.map((v) => (
                        <MenuItem key={v} value={v}>
                          {v}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Saved Transporter (Quick Fill)"
                      value={
                        savedTransporters.some((t) => t.transporter_id === form.transport.gst_transporter_id)
                          ? form.transport.gst_transporter_id
                          : ''
                      }
                      onChange={(e) => {
                        const t = savedTransporters.find((x) => x.transporter_id === e.target.value);
                        if (!t) return;
                        setForm((p) => ({
                          ...p,
                          transport: {
                            ...p.transport,
                            gst_transporter_id: t.transporter_id,
                            transporter_name: t.transporter_name || t.legal_name || '',
                            ...(t.default_mode ? { mode_of_transport: t.default_mode } : {}),
                            ...(!p.transport.vehicle_no && t.default_vehicle_no
                              ? { vehicle_no: t.default_vehicle_no }
                              : {}),
                          },
                        }));
                      }}
                    >
                      <MenuItem value="">Select from Transporter Master...</MenuItem>
                      {savedTransporters.map((t) => (
                        <MenuItem key={t.transporter_id} value={t.transporter_id}>
                          {t.transporter_name || t.transporter_id} ({t.transporter_id})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4.5 }}>
                    <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Transporter ID (GSTIN)"
                        value={form.transport.gst_transporter_id}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            transport: { ...p.transport, gst_transporter_id: e.target.value.toUpperCase() },
                          }))
                        }
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<SyncOutlinedIcon sx={{ fontSize: 15 }} />}
                        disabled={!form.transport.gst_transporter_id?.trim() || lookupTransporterMut.isPending}
                        onClick={async () => {
                          setError(null);
                          try {
                            const res = await lookupTransporterMut.mutateAsync({
                              trnNo: form.transport.gst_transporter_id.trim(),
                              save: true,
                            });
                            setForm((p) => ({
                              ...p,
                              transport: {
                                ...p.transport,
                                gst_transporter_id: res.transporter_id || p.transport.gst_transporter_id,
                                transporter_name: res.transporter_name || res.legal_name || p.transport.transporter_name,
                              },
                            }));
                          } catch (err) {
                            setError(err);
                          }
                        }}
                        sx={{ whiteSpace: 'nowrap', height: 40, flexShrink: 0 }}
                      >
                        {lookupTransporterMut.isPending ? '...' : 'Verify'}
                      </Button>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3.5 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Transporter Name"
                      value={form.transport.transporter_name}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, transporter_name: e.target.value },
                        }))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="L/R No (Trans Doc No)"
                      placeholder="LR-2026-001 (req. for Rail/Air/Ship)"
                      value={form.transport.lr_no}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, lr_no: e.target.value },
                        }))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="L/R Date"
                      InputLabelProps={{ shrink: true }}
                      value={form.transport.lr_date}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          transport: { ...p.transport, lr_date: e.target.value },
                        }))
                      }
                    />
                  </Grid>
                </Grid>
              )}
            </Paper>
          )}

          {/* Computed Tax Preview */}
          {preview && (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: '#F8FAFC' }}>
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                <Chip size="small" color="primary" label={`PoS: ${preview.place_of_supply || 'N/A'}`} />
                <Typography variant="body2">
                  Taxable: <strong>{fmt(preview.base_net_total)}</strong>
                </Typography>
                <Typography variant="body2">
                  IGST: <strong>{fmt(preview.taxes?.igst)}</strong>
                </Typography>
                <Typography variant="body2">
                  CGST: <strong>{fmt(preview.taxes?.cgst)}</strong>
                </Typography>
                <Typography variant="body2">
                  SGST: <strong>{fmt(preview.taxes?.sgst)}</strong>
                </Typography>
                <Typography variant="body2">
                  Cess: <strong>{fmt(preview.taxes?.cess)}</strong>
                </Typography>
                <Typography variant="body2" color="primary.main">
                  Grand Total: <strong>{fmt(preview.base_rounded_total ?? preview.base_grand_total)}</strong>
                </Typography>
              </Stack>
            </Paper>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.75, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={autoGenerate}
              disabled={!canAutoGenerate}
              onChange={(e) => setAutoGenerateOverride(e.target.checked)}
            />
          }
          label={
            <Typography variant="body2" color={!canAutoGenerate ? 'text.secondary' : 'text.primary'}>
              Auto-generate IRN / e-Waybill on Save
              {!canAutoGenerate && settingsQuery.data
                ? ` (Disabled for ${form.company_gstin || 'org'} in GST Settings)`
                : defaultAutoGenerate
                  ? ' (Setting Enabled)'
                  : ''}
            </Typography>
          }
          sx={{ ml: 0 }}
        />
        <Stack direction="row" spacing={1}>
          <Button onClick={onClose}>Close</Button>
          <Button
            variant="outlined"
            startIcon={<CalculateOutlinedIcon />}
            onClick={handleCalculate}
            disabled={isCalculating || isSaving}
          >
            {isCalculating ? 'Calculating...' : 'Preview Tax'}
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={isSaving || isCalculating}>
            {isSaving ? 'Saving...' : 'Save Document'}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}

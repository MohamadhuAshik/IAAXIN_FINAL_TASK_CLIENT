import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ContactsOutlinedIcon from '@mui/icons-material/ContactsOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import {
  FILING_FREQUENCIES,
  GSTIN_FORMAT_REGEX,
  POS_BASIS_OPTIONS,
  REGISTRATION_TYPES,
} from '../../constants/gstOptions.js';
import { SectionCard } from '../ui/SectionCard.jsx';

const emptyDraft = () => ({
  gstin: '',
  branch_name: '',
  legal_name: '',
  trade_name: '',
  registration_type: 'Registered Regular',
  filing_frequency: 'Monthly',
  e_invoice_applicable: false,
  is_active: true,
  signatories: [],
  contacts: [],
  addresses: [],
  settings: {},
});

function toDraft(entry) {
  if (!entry) return emptyDraft();
  return {
    gstin: entry.gstin || '',
    branch_name: entry.branch_name || '',
    legal_name: entry.legal_name || '',
    trade_name: entry.trade_name || '',
    registration_type: entry.registration_type || 'Registered Regular',
    filing_frequency: entry.filing_frequency || 'Monthly',
    e_invoice_applicable: entry.e_invoice_applicable ?? false,
    is_active: entry.is_active ?? true,
    signatories: Array.isArray(entry.signatories) ? entry.signatories : [],
    contacts: Array.isArray(entry.contacts) ? entry.contacts : [],
    addresses: Array.isArray(entry.addresses) ? entry.addresses : [],
    settings: entry.settings && typeof entry.settings === 'object' ? entry.settings : {},
  };
}

export function GstinForm({
  formId = 'gstin-registry-form',
  entry,
  isNew,
  isRefreshing,
  isDeleting,
  onSave,
  onRefresh,
  onDelete,
}) {
  const [draft, setDraft] = useState(() => toDraft(entry));
  const [gstinError, setGstinError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateField = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  const updateListItem = (listKey, index, patch) => {
    setDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  };

  const addListItem = (listKey, template) => {
    setDraft((prev) => ({ ...prev, [listKey]: [...prev[listKey], template] }));
  };

  const removeListItem = (listKey, index) => {
    setDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== index),
    }));
  };

  const updateOverrideSetting = (key, value) => {
    setDraft((prev) => {
      const nextSettings = { ...prev.settings };
      if (value === '' || value === undefined) delete nextSettings[key];
      else nextSettings[key] = value;
      return { ...prev, settings: nextSettings };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const gstin = draft.gstin.trim().toUpperCase();
    if (!GSTIN_FORMAT_REGEX.test(gstin)) {
      setGstinError('GSTIN must be 15 alphanumeric characters (e.g. 33AAACI1195H1ZT).');
      return;
    }
    setGstinError('');

    onSave(gstin, {
      branch_name: draft.branch_name.trim() || null,
      legal_name: draft.legal_name.trim() || null,
      trade_name: draft.trade_name.trim() || null,
      registration_type: draft.registration_type,
      filing_frequency: draft.filing_frequency,
      e_invoice_applicable: Boolean(draft.e_invoice_applicable),
      is_active: Boolean(draft.is_active),
      signatories: draft.signatories.filter((s) => s.name?.trim()),
      contacts: draft.contacts.filter((c) => c.name?.trim() || c.email?.trim() || c.phone?.trim()),
      addresses: draft.addresses.filter((a) => a.address_line1?.trim() || a.city?.trim()),
      settings: draft.settings,
    });
  };

  const cleanGstin = draft.gstin.trim().toUpperCase();
  const previewState = entry?.state || (cleanGstin.length >= 2 ? `Code ${cleanGstin.slice(0, 2)}` : '—');
  const previewPan = entry?.pan || (cleanGstin.length >= 12 ? cleanGstin.slice(2, 12) : '—');

  return (
    <Box component="form" id={formId} onSubmit={handleSubmit}>
      <Stack spacing={2} useFlexGap>
        {/* Card 1: Registration & Filing Profile */}
        <SectionCard
          icon={<BusinessOutlinedIcon sx={{ fontSize: 17 }} />}
          title={isNew ? 'New GSTIN Registration' : draft.gstin}
          subtitle={`PAN: ${previewPan} • State: ${previewState}`}
          action={
            !isNew && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                {entry?.portal_status && (
                  <Chip
                    size="small"
                    label={`Portal: ${entry.portal_status}`}
                    color={entry.portal_status === 'Active' ? 'success' : 'warning'}
                    variant="outlined"
                    sx={{ height: 24, fontSize: '0.72rem' }}
                  />
                )}
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<SyncOutlinedIcon fontSize="small" />}
                  disabled={isRefreshing}
                  onClick={() => onRefresh(draft.gstin)}
                >
                  {isRefreshing ? 'Syncing...' : 'Refresh Portal'}
                </Button>
                {!confirmDelete ? (
                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </Button>
                ) : (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Button
                      size="small"
                      color="error"
                      variant="contained"
                      disabled={isDeleting}
                      onClick={() => onDelete(draft.gstin)}
                    >
                      {isDeleting ? 'Deleting...' : 'Confirm'}
                    </Button>
                    <Button size="small" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </Button>
                  </Box>
                )}
              </Box>
            )
          }
        >
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="GSTIN"
                required
                fullWidth
                disabled={!isNew}
                value={draft.gstin}
                onChange={(e) => updateField('gstin', e.target.value.toUpperCase())}
                error={Boolean(gstinError)}
                helperText={gstinError || (isNew ? '15-char GSTIN (validated with check digit)' : 'Primary key')}
                placeholder="33AAACI1195H1ZT"
                slotProps={{ htmlInput: { maxLength: 15, style: { fontFamily: 'monospace' } } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Branch / Unit Name"
                fullWidth
                value={draft.branch_name}
                onChange={(e) => updateField('branch_name', e.target.value)}
                placeholder="Chennai HQ"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Registration Type"
                fullWidth
                value={draft.registration_type}
                onChange={(e) => updateField('registration_type', e.target.value)}
              >
                {REGISTRATION_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="GSTR-1 Filing Frequency"
                fullWidth
                value={draft.filing_frequency}
                onChange={(e) => updateField('filing_frequency', e.target.value)}
              >
                {FILING_FREQUENCIES.map((f) => (
                  <MenuItem key={f} value={f}>
                    {f} {f === 'Quarterly' ? '(QRMP / IFF)' : ''}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Legal Name"
                fullWidth
                value={draft.legal_name}
                onChange={(e) => updateField('legal_name', e.target.value)}
                placeholder="As per GST certificate"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Trade Name"
                fullWidth
                value={draft.trade_name}
                onChange={(e) => updateField('trade_name', e.target.value)}
                placeholder="Doing business as"
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={500}>
                    Active Registration
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Include in return runs & alerts
                  </Typography>
                </Box>
                <Switch
                  checked={Boolean(draft.is_active)}
                  onChange={(e) => updateField('is_active', e.target.checked)}
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={500}>
                    e-Invoice Applicable
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Override org default for this GSTIN
                  </Typography>
                </Box>
                <Switch
                  checked={Boolean(draft.e_invoice_applicable)}
                  onChange={(e) => updateField('e_invoice_applicable', e.target.checked)}
                />
              </Box>
            </Grid>
          </Grid>
        </SectionCard>

        {/* Card 2: Signatories */}
        <SectionCard
          icon={<BadgeOutlinedIcon sx={{ fontSize: 17 }} />}
          title="Authorized Signatories"
          subtitle="Signatories for return EVC & compliance filings"
          action={
            <Button
              size="small"
              startIcon={<AddIcon fontSize="small" />}
              onClick={() =>
                addListItem('signatories', { name: '', designation: '', pan: '', email: '', phone: '' })
              }
            >
              Add Signatory
            </Button>
          }
        >
          {draft.signatories.length === 0 ? (
            <Typography variant="caption" color="text.secondary">
              No signatories added yet.
            </Typography>
          ) : (
            <Stack spacing={1.25} useFlexGap>
              {draft.signatories.map((sig, i) => (
                <Box
                  key={i}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 1,
                    alignItems: { xs: 'stretch', sm: 'center' },
                  }}
                >
                  <TextField
                    placeholder="Full name"
                    value={sig.name || ''}
                    onChange={(e) => updateListItem('signatories', i, { name: e.target.value })}
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    placeholder="Designation"
                    value={sig.designation || ''}
                    onChange={(e) => updateListItem('signatories', i, { designation: e.target.value })}
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    placeholder="PAN"
                    value={sig.pan || ''}
                    onChange={(e) =>
                      updateListItem('signatories', i, { pan: e.target.value.toUpperCase() })
                    }
                    slotProps={{ htmlInput: { maxLength: 10, style: { fontFamily: 'monospace' } } }}
                    sx={{ width: { xs: '100%', sm: 125 } }}
                  />
                  <Box sx={{ display: 'flex', gap: 1, flex: 1 }}>
                    <TextField
                      placeholder="Email"
                      value={sig.email || ''}
                      onChange={(e) => updateListItem('signatories', i, { email: e.target.value })}
                      sx={{ flex: 1 }}
                    />
                    <IconButton size="small" color="error" onClick={() => removeListItem('signatories', i)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </SectionCard>

        {/* Card 3: Contacts & Addresses */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionCard
              icon={<ContactsOutlinedIcon sx={{ fontSize: 17 }} />}
              title="Contacts"
              action={
                <Button
                  size="small"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={() => addListItem('contacts', { name: '', email: '', phone: '' })}
                >
                  Add Contact
                </Button>
              }
            >
              {draft.contacts.length === 0 ? (
                <Typography variant="caption" color="text.secondary">
                  No contacts added yet.
                </Typography>
              ) : (
                <Stack spacing={1.25} useFlexGap>
                  {draft.contacts.map((c, i) => (
                    <Box
                      key={i}
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        gap: 1,
                        alignItems: { xs: 'stretch', sm: 'center' },
                      }}
                    >
                      <TextField
                        placeholder="Name"
                        value={c.name || ''}
                        onChange={(e) => updateListItem('contacts', i, { name: e.target.value })}
                        sx={{ flex: 1 }}
                      />
                      <TextField
                        placeholder="Email"
                        value={c.email || ''}
                        onChange={(e) => updateListItem('contacts', i, { email: e.target.value })}
                        sx={{ flex: 1 }}
                      />
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <TextField
                          placeholder="Phone"
                          value={c.phone || ''}
                          onChange={(e) => updateListItem('contacts', i, { phone: e.target.value })}
                          sx={{ width: { xs: '100%', sm: 115 } }}
                        />
                        <IconButton size="small" color="error" onClick={() => removeListItem('contacts', i)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </SectionCard>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionCard
              icon={<LocationOnOutlinedIcon sx={{ fontSize: 17 }} />}
              title="Business Addresses"
              action={
                <Button
                  size="small"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={() =>
                    addListItem('addresses', { address_title: '', address_line1: '', city: '', pincode: '' })
                  }
                >
                  Add Address
                </Button>
              }
            >
              {draft.addresses.length === 0 ? (
                <Typography variant="caption" color="text.secondary">
                  No addresses recorded yet (use Refresh Portal or add manually).
                </Typography>
              ) : (
                <Stack spacing={1.25} useFlexGap>
                  {draft.addresses.map((addr, i) => (
                    <Box
                      key={i}
                      sx={{
                        p: 1.25,
                        borderRadius: 1.75,
                        bgcolor: '#F8FAFC',
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          mb: 1,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="caption" fontWeight={600}>
                            Address #{i + 1}
                          </Typography>
                          {addr.source === 'portal' && (
                            <Chip
                              size="small"
                              label="From Portal"
                              color="primary"
                              variant="outlined"
                              sx={{ height: 18, fontSize: '0.65rem' }}
                            />
                          )}
                        </Box>
                        <IconButton size="small" color="error" onClick={() => removeListItem('addresses', i)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Box>
                      <Grid container spacing={1}>
                        <Grid size={{ xs: 12, sm: 4 }}>
                          <TextField
                            fullWidth
                            placeholder="Label"
                            value={addr.address_title || ''}
                            onChange={(e) => updateListItem('addresses', i, { address_title: e.target.value })}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 8 }}>
                          <TextField
                            fullWidth
                            placeholder="Address line 1"
                            value={addr.address_line1 || ''}
                            onChange={(e) => updateListItem('addresses', i, { address_line1: e.target.value })}
                          />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <TextField
                            fullWidth
                            placeholder="City"
                            value={addr.city || ''}
                            onChange={(e) => updateListItem('addresses', i, { city: e.target.value })}
                          />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <TextField
                            fullWidth
                            placeholder="Pincode"
                            value={addr.pincode || ''}
                            onChange={(e) => updateListItem('addresses', i, { pincode: e.target.value })}
                          />
                        </Grid>
                      </Grid>
                    </Box>
                  ))}
                </Stack>
              )}
            </SectionCard>
          </Grid>
        </Grid>

        {/* Card 4: Per-GSTIN Overrides */}
        <SectionCard
          icon={<TuneOutlinedIcon sx={{ fontSize: 17 }} />}
          title="Per-GSTIN Settings Overrides"
          subtitle="Leave blank to inherit Organisation defaults from GST Settings"
        >
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                label="Place of Supply Basis"
                value={draft.settings.pos_basis ?? ''}
                onChange={(e) => updateOverrideSetting('pos_basis', e.target.value)}
              >
                <MenuItem value="">Inherit org default</MenuItem>
                {POS_BASIS_OPTIONS.map((opt) => (
                  <MenuItem key={opt} value={opt}>
                    {opt}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                type="number"
                fullWidth
                label="e-Waybill Threshold (INR)"
                placeholder="Inherit org default"
                value={draft.settings.e_waybill_threshold ?? ''}
                onChange={(e) =>
                  updateOverrideSetting(
                    'e_waybill_threshold',
                    e.target.value === '' ? '' : Number(e.target.value),
                  )
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                type="date"
                fullWidth
                label="e-Invoice Applicable From"
                slotProps={{ inputLabel: { shrink: true } }}
                value={draft.settings.e_invoice_applicable_from ?? ''}
                onChange={(e) => updateOverrideSetting('e_invoice_applicable_from', e.target.value)}
              />
            </Grid>
          </Grid>
        </SectionCard>
      </Stack>
    </Box>
  );
}

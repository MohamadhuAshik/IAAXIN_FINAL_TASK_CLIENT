import { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import { gstApi } from '../../api/gstApi.js';
import {
  GST_SETTINGS_DEFAULTS,
  NIL_EXEMPT_TREATMENTS,
  POS_BASIS_OPTIONS,
} from '../../constants/gstOptions.js';
import { SectionCard } from '../ui/SectionCard.jsx';

function toFormState(data) {
  const s = { ...GST_SETTINGS_DEFAULTS, ...(data || {}) };
  const alertEmails = Array.isArray(s.alert_emails)
    ? s.alert_emails
    : String(s.alert_emails || '')
        .split(/[,;\s]+/)
        .map((x) => x.trim())
        .filter(Boolean);
  return {
    ...s,
    e_invoice_applicable_from: s.e_invoice_applicable_from || '',
    e_waybill_threshold: s.e_waybill_threshold ?? 50000,
    e_waybill_threshold_for_intrastate: Array.isArray(s.e_waybill_threshold_for_intrastate)
      ? s.e_waybill_threshold_for_intrastate
      : [],
    gst_uom_map: Array.isArray(s.gst_uom_map) ? s.gst_uom_map : [],
    enable_email_alerts: s.enable_email_alerts ?? true,
    send_vendor_followup_email: s.send_vendor_followup_email ?? true,
    alert_emails_text: alertEmails.join(', '),
  };
}

function SettingRow({ title, subtitle, control }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={500} color="text.primary">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      <Box sx={{ flexShrink: 0, width: { xs: '100%', sm: 'auto' }, display: 'flex', justifyContent: 'flex-end' }}>
        {control}
      </Box>
    </Box>
  );
}

function SwitchRow({ title, subtitle, checked, onChange }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={500} color="text.primary">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      <Switch checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
    </Box>
  );
}

function DetailRow({ label, value }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
        py: 1,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-child': { borderBottom: 0 },
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary', textAlign: 'right' }}>
        {value}
      </Box>
    </Box>
  );
}

export function GstSettingsForm({
  formId = 'gst-settings-form',
  settings,
  primaryGstinEntry,
  scopeLabel,
  isOverrideMode,
  isSaving,
  onSave,
  onResetOverrides,
  onOpenRegistry,
}) {
  const [form, setForm] = useState(() => toFormState(settings));
  const [testEmailBusy, setTestEmailBusy] = useState(false);
  const [testEmailMsg, setTestEmailMsg] = useState(null);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addIntrastateRule = () =>
    set('e_waybill_threshold_for_intrastate', [
      ...form.e_waybill_threshold_for_intrastate,
      { state: '', intrastate_applicable: true, intrastate_threshold: 50000 },
    ]);

  const updateIntrastateRule = (index, patch) =>
    set(
      'e_waybill_threshold_for_intrastate',
      form.e_waybill_threshold_for_intrastate.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    );

  const removeIntrastateRule = (index) =>
    set(
      'e_waybill_threshold_for_intrastate',
      form.e_waybill_threshold_for_intrastate.filter((_, i) => i !== index),
    );

  const addUomRow = () =>
    set('gst_uom_map', [...form.gst_uom_map, { uom: '', gst_uom: '' }]);

  const updateUomRow = (index, patch) =>
    set(
      'gst_uom_map',
      form.gst_uom_map.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    );

  const removeUomRow = (index) =>
    set(
      'gst_uom_map',
      form.gst_uom_map.filter((_, i) => i !== index),
    );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      enable_e_invoice: Boolean(form.enable_e_invoice),
      e_invoice_applicable_from: form.e_invoice_applicable_from || null,
      auto_generate_e_invoice: Boolean(form.auto_generate_e_invoice),
      generate_e_waybill_with_e_invoice: Boolean(form.generate_e_waybill_with_e_invoice),
      nil_exempt_e_invoice_treatment: form.nil_exempt_e_invoice_treatment,
      enable_e_waybill: Boolean(form.enable_e_waybill),
      auto_generate_e_waybill: Boolean(form.auto_generate_e_waybill),
      e_waybill_threshold: Number(form.e_waybill_threshold) || 0,
      e_waybill_threshold_for_intrastate: form.e_waybill_threshold_for_intrastate.filter((r) =>
        r.state?.trim(),
      ),
      pos_basis: form.pos_basis,
      enable_retry_einv_ewb_generation: Boolean(form.enable_retry_einv_ewb_generation),
      sandbox_mode: Boolean(form.sandbox_mode),
      gst_uom_map: form.gst_uom_map.filter((r) => r.uom?.trim() && r.gst_uom?.trim()),
      enable_email_alerts: Boolean(form.enable_email_alerts),
      send_vendor_followup_email: Boolean(form.send_vendor_followup_email),
      alert_emails: String(form.alert_emails_text || '')
        .split(/[,;\s]+/)
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean),
    });
  };

  const handleSendTestEmail = async () => {
    setTestEmailBusy(true);
    setTestEmailMsg(null);
    try {
      const to = String(form.alert_emails_text || '')
        .split(/[,;\s]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      const res = await gstApi.sendTestEmail({
        ...(to.length ? { to } : {}),
        ...(primaryGstinEntry?.gstin && isOverrideMode ? { gstin: primaryGstinEntry.gstin } : {}),
      });
      if (res?.status === 'sent') {
        setTestEmailMsg({ type: 'success', text: `Test email sent to ${(res.to || []).join(', ')} (${res.provider}).` });
      } else if (res?.status === 'skipped') {
        setTestEmailMsg({ type: 'warning', text: `Email skipped: ${res.reason || 'SMTP / Resend not configured on server.'}` });
      } else {
        setTestEmailMsg({ type: 'error', text: res?.error || 'Failed to send test email.' });
      }
    } catch (err) {
      setTestEmailMsg({ type: 'error', text: err?.message || 'Test email request failed.' });
    } finally {
      setTestEmailBusy(false);
    }
  };

  return (
    <Box component="form" id={formId} onSubmit={handleSubmit}>
      <Grid container spacing={2}>
        {/* Card 1: GST Configuration */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            icon={<SettingsOutlinedIcon sx={{ fontSize: 17 }} />}
            title="GST Configuration"
            subtitle={`Applies to ${scopeLabel}`}
          >
            <Stack spacing={1.75} divider={<Divider />} useFlexGap>
              <SettingRow
                title="Place of Supply Basis"
                subtitle="Address used by the tax engine to resolve PoS"
                control={
                  <TextField
                    select
                    value={form.pos_basis}
                    onChange={(e) => set('pos_basis', e.target.value)}
                    sx={{ width: { xs: '100%', sm: 200 } }}
                  >
                    {POS_BASIS_OPTIONS.map((opt) => (
                      <MenuItem key={opt} value={opt}>
                        {opt}
                      </MenuItem>
                    ))}
                  </TextField>
                }
              />

              <SettingRow
                title="Nil / Exempt Treatment"
                subtitle="How nil-rated or exempt lines map in e-Invoice JSON"
                control={
                  <TextField
                    select
                    value={form.nil_exempt_e_invoice_treatment}
                    onChange={(e) => set('nil_exempt_e_invoice_treatment', e.target.value)}
                    sx={{ width: { xs: '100%', sm: 200 } }}
                  >
                    {NIL_EXEMPT_TREATMENTS.map((opt) => (
                      <MenuItem key={opt} value={opt}>
                        {opt}
                      </MenuItem>
                    ))}
                  </TextField>
                }
              />

              <SwitchRow
                title="Sandbox Mode"
                subtitle="Mark IRNs as sandbox and pause background auto-retry"
                checked={form.sandbox_mode}
                onChange={(v) => set('sandbox_mode', v)}
              />
            </Stack>
          </SectionCard>
        </Grid>

        {/* Card 2: Registration Details */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            icon={<BusinessOutlinedIcon sx={{ fontSize: 17 }} />}
            title="Registration Details"
            action={
              onOpenRegistry && (
                <Button size="small" variant="text" onClick={onOpenRegistry}>
                  Manage GSTINs
                </Button>
              )
            }
          >
            {primaryGstinEntry ? (
              <Box>
                <DetailRow
                  label={isOverrideMode ? 'Selected GSTIN' : 'Primary GSTIN'}
                  value={<span style={{ fontFamily: 'monospace' }}>{primaryGstinEntry.gstin}</span>}
                />
                <DetailRow
                  label="Registration Type"
                  value={
                    <Chip
                      size="small"
                      label={primaryGstinEntry.registration_type || 'Registered Regular'}
                      sx={{
                        height: 22,
                        bgcolor: 'success.light',
                        color: 'success.main',
                        fontWeight: 600,
                        fontSize: '0.72rem',
                      }}
                    />
                  }
                />
                <DetailRow
                  label="State"
                  value={
                    primaryGstinEntry.state
                      ? `${primaryGstinEntry.state} (${primaryGstinEntry.state_number})`
                      : primaryGstinEntry.state_number
                  }
                />
                <DetailRow
                  label="Filing Frequency"
                  value={primaryGstinEntry.filing_frequency || 'Monthly'}
                />
                <DetailRow
                  label="Effective From"
                  value={form.e_invoice_applicable_from || 'Not set'}
                />
              </Box>
            ) : (
              <Box sx={{ py: 2.5, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  No company GSTIN registered yet. Add your GSTIN to view branch & filing details here.
                </Typography>
                {onOpenRegistry && (
                  <Button size="small" variant="outlined" onClick={onOpenRegistry}>
                    Register First GSTIN
                  </Button>
                )}
              </Box>
            )}
          </SectionCard>
        </Grid>

        {/* Card 3: e-Invoice (IRN) */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard icon={<DescriptionOutlinedIcon sx={{ fontSize: 17 }} />} title="e-Invoice (IRN)">
            <Stack spacing={1.75} divider={<Divider />} useFlexGap>
              <SwitchRow
                title="e-Invoice Enabled"
                subtitle="Generate IRN from the Govt. e-Invoice portal (IRP)"
                checked={form.enable_e_invoice}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    enable_e_invoice: v,
                    ...(v
                      ? {}
                      : { auto_generate_e_invoice: false, generate_e_waybill_with_e_invoice: false }),
                  }))
                }
              />

              <SettingRow
                title="Applicable From"
                subtitle="Invoices dated on or after this date require IRN"
                control={
                  <TextField
                    type="date"
                    value={form.e_invoice_applicable_from}
                    onChange={(e) => set('e_invoice_applicable_from', e.target.value)}
                    sx={{ width: { xs: '100%', sm: 200 } }}
                  />
                }
              />

              <Box sx={{ bgcolor: '#F8FAFC', px: 1.5, py: 1, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" color="text.secondary">
                  GSP credentials (Client ID, passwords, tokens) live in your server vault and are rejected by GST Settings.
                </Typography>
              </Box>
            </Stack>
          </SectionCard>
        </Grid>

        {/* Card 4: e-Way Bill (EWB) */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard icon={<LocalShippingOutlinedIcon sx={{ fontSize: 17 }} />} title="e-Way Bill (EWB)">
            <Stack spacing={1.75} divider={<Divider />} useFlexGap>
              <SwitchRow
                title="e-Way Bill Enabled"
                subtitle="Generate e-Way Bill for movement of goods"
                checked={form.enable_e_waybill}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    enable_e_waybill: v,
                    ...(v ? {} : { auto_generate_e_waybill: false }),
                  }))
                }
              />

              <SettingRow
                title="Threshold Value"
                subtitle="Required for goods movement exceeding value"
                control={
                  <TextField
                    type="number"
                    value={form.e_waybill_threshold}
                    onChange={(e) => set('e_waybill_threshold', e.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                      },
                    }}
                    sx={{ width: { xs: '100%', sm: 165 } }}
                  />
                }
              />

              <Box>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" fontWeight={600} color="text.secondary">
                    INTRASTATE STATE THRESHOLDS
                  </Typography>
                  <Button size="small" startIcon={<AddIcon fontSize="small" />} onClick={addIntrastateRule}>
                    Add Rule
                  </Button>
                </Box>
                <Stack spacing={1} useFlexGap>
                  {form.e_waybill_threshold_for_intrastate.map((rule, i) => (
                    <Box
                      key={i}
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'stretch', sm: 'center' },
                        gap: 1,
                      }}
                    >
                      <TextField
                        placeholder="State (e.g. Tamil Nadu)"
                        value={rule.state || ''}
                        onChange={(e) => updateIntrastateRule(i, { state: e.target.value })}
                        sx={{ flex: 1 }}
                      />
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              size="small"
                              checked={Boolean(rule.intrastate_applicable)}
                              onChange={(e) =>
                                updateIntrastateRule(i, { intrastate_applicable: e.target.checked })
                              }
                            />
                          }
                          label={<Typography variant="caption">Active</Typography>}
                          sx={{ m: 0 }}
                        />
                        <TextField
                          type="number"
                          value={rule.intrastate_threshold ?? 50000}
                          onChange={(e) =>
                            updateIntrastateRule(i, { intrastate_threshold: Number(e.target.value) || 0 })
                          }
                          sx={{ width: 110 }}
                        />
                        <IconButton size="small" color="error" onClick={() => removeIntrastateRule(i)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Stack>
          </SectionCard>
        </Grid>

        {/* Card 5: Additional Preferences & UOM Mapping */}
        <Grid size={{ xs: 12 }}>
          <SectionCard icon={<TuneOutlinedIcon sx={{ fontSize: 17 }} />} title="Additional Preferences & UOM Mapping">
            <Stack spacing={2} useFlexGap>
              <Grid container spacing={1}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={Boolean(form.auto_generate_e_invoice)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm((prev) => ({
                            ...prev,
                            auto_generate_e_invoice: checked,
                            ...(checked ? { enable_e_invoice: true } : {}),
                          }));
                        }}
                      />
                    }
                    label={<Typography variant="body2">Auto-generate IRN on save</Typography>}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={Boolean(form.auto_generate_e_waybill)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm((prev) => ({
                            ...prev,
                            auto_generate_e_waybill: checked,
                            ...(checked ? { enable_e_waybill: true } : {}),
                          }));
                        }}
                      />
                    }
                    label={<Typography variant="body2">Auto-generate e-Way Bill</Typography>}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={Boolean(form.generate_e_waybill_with_e_invoice)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm((prev) => ({
                            ...prev,
                            generate_e_waybill_with_e_invoice: checked,
                            ...(checked ? { enable_e_invoice: true, enable_e_waybill: true } : {}),
                          }));
                        }}
                      />
                    }
                    label={<Typography variant="body2">Generate EWB with e-Invoice</Typography>}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={Boolean(form.enable_retry_einv_ewb_generation)}
                        onChange={(e) => set('enable_retry_einv_ewb_generation', e.target.checked)}
                      />
                    }
                    label={<Typography variant="body2">Auto-retry on 503 (5 min)</Typography>}
                  />
                </Grid>
              </Grid>

              <Divider />

              <Box>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" fontWeight={600} color="text.secondary">
                    GST UOM MAPPING
                  </Typography>
                  <Button size="small" startIcon={<AddIcon fontSize="small" />} onClick={addUomRow}>
                    Add UOM Map
                  </Button>
                </Box>
                {form.gst_uom_map.length === 0 ? (
                  <Typography variant="caption" color="text.secondary">
                    No custom UOM mappings configured.
                  </Typography>
                ) : (
                  <Grid container spacing={1.5}>
                    {form.gst_uom_map.map((row, i) => (
                      <Grid key={i} size={{ xs: 12, md: 6 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <TextField
                            placeholder="Book UOM (e.g. Box)"
                            value={row.uom || ''}
                            onChange={(e) => updateUomRow(i, { uom: e.target.value })}
                            sx={{ flex: 1 }}
                          />
                          <TextField
                            placeholder="GST UOM (e.g. BOX (BOX))"
                            value={row.gst_uom || ''}
                            onChange={(e) => updateUomRow(i, { gst_uom: e.target.value })}
                            sx={{ flex: 1 }}
                          />
                          <IconButton size="small" color="error" onClick={() => removeUomRow(i)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>

              {isOverrideMode && onResetOverrides && (
                <Box>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={isSaving}
                    onClick={onResetOverrides}
                  >
                    Clear Per-GSTIN Overrides
                  </Button>
                </Box>
              )}
            </Stack>
          </SectionCard>
        </Grid>

        {/* Card 6: Email Alerts & Reminders */}
        <Grid size={{ xs: 12 }}>
          <SectionCard
            icon={<MailOutlineRoundedIcon sx={{ fontSize: 17 }} />}
            title="Email Reminders & Notifications"
            subtitle="Automated emails for Due-Date Reminders, GST Notices, e-Waybill Expiry, Books Mismatch & Vendor ITC Follow-Ups"
          >
            <Stack spacing={1.75} divider={<Divider />} useFlexGap>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, md: 6 }}>
                  <SwitchRow
                    title="Enable Automated Email Alerts"
                    subtitle="Send HTML email reminders alongside in-app Notification Centre alerts"
                    checked={form.enable_email_alerts}
                    onChange={(v) => set('enable_email_alerts', v)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <SwitchRow
                    title="Vendor Follow-Up Emails"
                    subtitle="Allow emailing missing/mismatched GSTR-2B bills to suppliers"
                    checked={form.send_vendor_followup_email}
                    onChange={(v) => set('send_vendor_followup_email', v)}
                  />
                </Grid>
              </Grid>

              <SettingRow
                title="Alert Recipient Emails"
                subtitle="Comma-separated finance/compliance emails (falls back to server ALERT_EMAIL_TO or login email if empty)"
                control={
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', width: { xs: '100%', sm: 420 } }}>
                    <TextField
                      placeholder="finance@company.com, ca@firm.com"
                      value={form.alert_emails_text}
                      onChange={(e) => set('alert_emails_text', e.target.value)}
                      sx={{ flex: 1, minWidth: 220 }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<MailOutlineRoundedIcon fontSize="small" />}
                      disabled={testEmailBusy}
                      onClick={handleSendTestEmail}
                    >
                      {testEmailBusy ? 'Sending...' : 'Send Test Email'}
                    </Button>
                  </Box>
                }
              />

              {testEmailMsg && (
                <Typography
                  variant="caption"
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: 1.5,
                    bgcolor: testEmailMsg.type === 'success' ? '#DCFCE7' : testEmailMsg.type === 'warning' ? '#FEF3C7' : '#FFE4E6',
                    color: testEmailMsg.type === 'success' ? '#166534' : testEmailMsg.type === 'warning' ? '#92400E' : '#9F1239',
                    fontWeight: 600,
                  }}
                >
                  {testEmailMsg.text}
                </Typography>
              )}
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>
    </Box>
  );
}

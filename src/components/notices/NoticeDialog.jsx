import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { GST_ACTS, NOTICE_RETURN_TYPES, NOTICE_STATUSES, NOTICE_TYPES } from '../../constants/gstOptions.js';
import { getTodayIso } from '../calendar/calendarUtils.js';

function readFileAsAttachment(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 1_400_000) {
      reject(new Error(`File "${file.name}" exceeds 1.4 MB attachment limit`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({
        name: file.name,
        mime_type: file.type || 'application/octet-stream',
        size: file.size,
        uploaded_at: new Date().toISOString(),
        content_base64: base64,
      });
    };
    reader.onerror = () => reject(new Error(`Could not read "${file.name}"`));
    reader.readAsDataURL(file);
  });
}

function NoticeDialogBody({ notice, gstins, saving, onClose, onSave }) {
  const isEdit = Boolean(notice?.notice_id);
  const initialGstin = notice?.gstin || gstins[0]?.gstin || '';
  const initialMatch = gstins.find((g) => g.gstin === initialGstin);
  const [form, setForm] = useState({
    gstin: initialGstin,
    legal_name: notice?.legal_name || initialMatch?.legal_name || '',
    notice_type: notice?.notice_type || 'ASMT-10',
    reference_no: notice?.reference_no || '',
    return_type: notice?.return_type || 'GSTR-3B',
    act: notice?.act || 'CGST / SGST',
    section: notice?.section || '',
    tax_period: notice?.tax_period || '',
    issue_date: notice?.issue_date || getTodayIso(),
    due_date: notice?.due_date || getTodayIso(),
    tax_amount: notice?.tax_amount ?? 0,
    interest_amount: notice?.interest_amount ?? 0,
    penalty_amount: notice?.penalty_amount ?? 0,
    demand_amount: notice?.demand_amount ?? 0,
    owner: notice?.owner || '',
    status: notice?.status || 'Open',
    summary: notice?.summary || '',
    reason: notice?.reason || '',
    required_action: notice?.required_action || '',
    notes: notice?.notes || '',
    reply_date: notice?.reply_date || '',
    reply_ack_num: notice?.reply_ack_num || '',
    attachments: notice?.attachments || [],
  });
  const [fileError, setFileError] = useState('');

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleGstinChange = (nextGstin) => {
    const matched = gstins.find((g) => g.gstin === nextGstin);
    setForm((prev) => ({
      ...prev,
      gstin: nextGstin,
      legal_name: matched?.legal_name || prev.legal_name,
    }));
  };

  const handleDuesChange = (field, rawValue) => {
    setForm((prev) => {
      const next = { ...prev, [field]: rawValue };
      const t = Number(next.tax_amount) || 0;
      const i = Number(next.interest_amount) || 0;
      const p = Number(next.penalty_amount) || 0;
      next.demand_amount = Math.max(0, t + i + p);
      return next;
    });
  };

  const handleFilesSelected = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    setFileError('');
    try {
      const added = await Promise.all(files.map(readFileAsAttachment));
      setForm((prev) => ({
        ...prev,
        attachments: [...prev.attachments, ...added].slice(0, 10),
      }));
    } catch (err) {
      setFileError(err.message);
    }
  };

  const removeAttachment = (index) => {
    setForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = () => {
    onSave({
      ...form,
      gstin: form.gstin.trim().toUpperCase(),
      tax_amount: form.tax_amount === '' ? 0 : Number(form.tax_amount),
      interest_amount: form.interest_amount === '' ? 0 : Number(form.interest_amount),
      penalty_amount: form.penalty_amount === '' ? 0 : Number(form.penalty_amount),
      demand_amount: form.demand_amount === '' ? 0 : Number(form.demand_amount),
      issue_date: form.issue_date || null,
      reply_date: form.reply_date || null,
      reply_ack_num: form.reply_ack_num || null,
    });
  };

  return (
    <>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
        {isEdit ? `Edit GST Notice (${notice.notice_type})` : 'Log GST Notice'}
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2} sx={{ pt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            {gstins.length > 0 ? (
              <TextField
                select
                fullWidth
                required
                label="Company GSTIN"
                value={form.gstin}
                onChange={(e) => handleGstinChange(e.target.value)}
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
                required
                label="Company GSTIN"
                placeholder="24AANFA2641L1ZF"
                value={form.gstin}
                onChange={(e) => handleGstinChange(e.target.value.toUpperCase())}
              />
            )}
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Legal Name"
              placeholder="e.g. ABC Technologies Pvt Ltd"
              value={form.legal_name}
              onChange={(e) => updateField('legal_name', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              required
              label="Form / Notice Type"
              value={form.notice_type}
              onChange={(e) => updateField('notice_type', e.target.value)}
            >
              {NOTICE_TYPES.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              label="Reference No. / DIN"
              placeholder="e.g. SCN/2026/00125"
              value={form.reference_no}
              onChange={(e) => updateField('reference_no', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              label="Return Type"
              value={form.return_type}
              onChange={(e) => updateField('return_type', e.target.value)}
            >
              {NOTICE_RETURN_TYPES.map((rt) => (
                <MenuItem key={rt} value={rt}>
                  {rt}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              label="Act"
              value={form.act}
              onChange={(e) => updateField('act', e.target.value)}
            >
              {GST_ACTS.map((act) => (
                <MenuItem key={act} value={act}>
                  {act}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              label="Section"
              placeholder="e.g. Sec 61 / Sec 73"
              value={form.section}
              onChange={(e) => updateField('section', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              label="Tax Period"
              placeholder="e.g. November 2026 / 112026"
              value={form.tax_period}
              onChange={(e) => updateField('tax_period', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              type="date"
              label="Notice / Issue Date"
              InputLabelProps={{ shrink: true }}
              value={form.issue_date}
              onChange={(e) => updateField('issue_date', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              required
              type="date"
              label="Reply Due Date"
              InputLabelProps={{ shrink: true }}
              value={form.due_date}
              onChange={(e) => updateField('due_date', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              label="Assigned Owner"
              placeholder="e.g. Ashik / CA Team"
              value={form.owner}
              onChange={(e) => updateField('owner', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              select
              fullWidth
              label="Status"
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
            >
              {NOTICE_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Tax (₹)"
              inputProps={{ min: 0, step: '0.01' }}
              value={form.tax_amount}
              onChange={(e) => handleDuesChange('tax_amount', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Interest (₹)"
              inputProps={{ min: 0, step: '0.01' }}
              value={form.interest_amount}
              onChange={(e) => handleDuesChange('interest_amount', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Penalty (₹)"
              inputProps={{ min: 0, step: '0.01' }}
              value={form.penalty_amount}
              onChange={(e) => handleDuesChange('penalty_amount', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Total Demand (₹)"
              inputProps={{ min: 0, step: '0.01' }}
              value={form.demand_amount}
              onChange={(e) => updateField('demand_amount', e.target.value)}
            />
          </Grid>

          {(form.status === 'Replied' || form.status === 'Closed' || form.status === 'Appealed' || isEdit) && (
            <>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Reply / Closure Date"
                  InputLabelProps={{ shrink: true }}
                  value={form.reply_date}
                  onChange={(e) => updateField('reply_date', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Reply Acknowledgement (ARN)"
                  placeholder="e.g. ARN202612150001"
                  value={form.reply_ack_num}
                  onChange={(e) => updateField('reply_ack_num', e.target.value)}
                />
              </Grid>
            </>
          )}

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Subject"
              placeholder="e.g. Difference in GST liability"
              value={form.summary}
              onChange={(e) => updateField('summary', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Reason for Notice"
              placeholder="e.g. Discrepancy identified between outward supplies in GSTR-1 and tax paid in GSTR-3B."
              value={form.reason}
              onChange={(e) => updateField('reason', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Required Action"
              placeholder="e.g. Submit explanation and supporting documents through GST portal."
              value={form.required_action}
              onChange={(e) => updateField('required_action', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Internal Notes"
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                border: '1px dashed',
                borderColor: 'divider',
                bgcolor: '#F8FAFC',
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    Notice PDF / Supporting Attachments
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Upload notice copy or reply working papers (max 1.4 MB per file)
                  </Typography>
                </Box>
                <Button component="label" variant="outlined" startIcon={<AttachFileIcon fontSize="small" />}>
                  Attach File
                  <input type="file" hidden multiple onChange={handleFilesSelected} />
                </Button>
              </Stack>

              {fileError && (
                <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
                  {fileError}
                </Typography>
              )}

              {form.attachments.length > 0 && (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.25 }}>
                  {form.attachments.map((att, index) => (
                    <Chip
                      key={att.id || `${att.name}-${index}`}
                      size="small"
                      label={att.name}
                      onDelete={() => removeAttachment(index)}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={saving || !form.gstin.trim() || !form.due_date}
          onClick={handleSubmit}
        >
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Notice'}
        </Button>
      </DialogActions>
    </>
  );
}

export function NoticeDialog({ open, notice, gstins = [], saving, onClose, onSave }) {
  const key = notice?.notice_id || (open ? 'new' : 'closed');
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      {open && (
        <NoticeDialogBody
          key={key}
          notice={notice}
          gstins={gstins}
          saving={saving}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Dialog>
  );
}

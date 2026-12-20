import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

export function ExtendDueDateDialog({ entry, isPending, onClose, onSubmit }) {
  const [extendedDate, setExtendedDate] = useState(
    entry?.extended_due_date || entry?.due_date || '',
  );
  const [reason, setReason] = useState(entry?.extension_reason || '');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!entry || !extendedDate) return;
    onSubmit({
      gstin: entry.gstin,
      returnType: entry.return_type,
      period: entry.period,
      extended_due_date: extendedDate,
      reason: reason.trim() || null,
    });
  };

  return (
    <Dialog open={Boolean(entry)} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleFormSubmit}>
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
          Extend Due Date
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} useFlexGap sx={{ pt: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              {entry?.gstin} • {entry?.return_type} • Period {entry?.period} (Statutory:{' '}
              {entry?.statutory_due_date})
            </Typography>
            <TextField
              type="date"
              label="Extended Due Date"
              required
              fullWidth
              value={extendedDate}
              onChange={(e) => setExtendedDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Extension Reason / Notification"
              fullWidth
              multiline
              minRows={2}
              placeholder="e.g. CBIC Notification No. 25/2026"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isPending || !extendedDate}>
            {isPending ? 'Saving...' : 'Save Extension'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function UpdateStatusDialog({ entry, isPending, onClose, onSubmit }) {
  const [status, setStatus] = useState(
    entry?.status === 'Filed' ? 'Filed' : entry?.status === 'Not Applicable' ? 'Not Applicable' : 'Filed',
  );
  const [filedOn, setFiledOn] = useState(
    () => entry?.filed_on || new Date().toISOString().slice(0, 10),
  );
  const [ackNum, setAckNum] = useState(entry?.ack_num || '');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!entry) return;
    onSubmit({
      gstin: entry.gstin,
      returnType: entry.return_type,
      period: entry.period,
      status,
      filed_on: status === 'Filed' ? filedOn || null : null,
      ack_num: status === 'Filed' ? ackNum.trim() || null : null,
    });
  };

  return (
    <Dialog open={Boolean(entry)} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleFormSubmit}>
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
          Update Return Filing Status
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} useFlexGap sx={{ pt: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              {entry?.gstin} • {entry?.return_type} • Period {entry?.period}
            </Typography>
            <TextField
              select
              label="Status"
              fullWidth
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="Filed">Filed</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
              <MenuItem value="Not Applicable">Not Applicable</MenuItem>
            </TextField>

            {status === 'Filed' && (
              <>
                <TextField
                  type="date"
                  label="Filed Date"
                  fullWidth
                  value={filedOn}
                  onChange={(e) => setFiledOn(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  label="ARN / Acknowledgement No."
                  fullWidth
                  placeholder="e.g. AA3312260001234"
                  value={ackNum}
                  onChange={(e) => setAckNum(e.target.value)}
                />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isPending}>
            {isPending ? 'Updating...' : 'Update Status'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

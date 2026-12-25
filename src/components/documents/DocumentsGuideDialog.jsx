import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export function DocumentsGuideDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <InfoOutlinedIcon color="primary" />
        <Typography variant="h6" fontWeight={700}>
          e-Invoice, e-Waybill & Bulk Generation Guide
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2, bgcolor: '#F8FAFC' }}>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main" gutterBottom>
              1. How to generate e-Invoice (IRN)?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Only <strong>Sales Invoices</strong> (B2B Regular, SEZ, Export, or Deemed Export) are eligible for IRN generation.
              Save a Sales Invoice with auto-generate checked, click <strong>Generate IRN</strong> from a row menu, or select multiple Sales Invoices and click <strong>Generate e-Invoice (Bulk)</strong>.
              Active IRNs can only be cancelled within 24 hours (after cancelling any active e-Waybill first).
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2, bgcolor: '#F8FAFC' }}>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main" gutterBottom>
              2. How to generate e-Waybill (EWB)?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Applies to <strong>Sales Invoices</strong>, <strong>Purchase Invoices</strong>, <strong>Delivery Notes</strong>, and <strong>Purchase Receipts</strong> carrying physical goods (non-service HSN) with transport details (Mode, Vehicle No / Transporter ID, Distance).
              Bills of Entry do not require an e-Waybill. Select one or more eligible rows and click <strong>Generate e-Waybill (Bulk)</strong>, or generate from row actions.
            </Typography>
          </Paper>

          <Divider />

          <Box>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              3. Bulk generation best practices
            </Typography>
            <Stack component="ul" spacing={0.75} sx={{ m: 0, pl: 2.25, color: 'text.secondary', fontSize: '0.84rem' }}>
              <li>Batches run through a rate-limited queue (Temporal workflow when enabled, or in-process fallback).</li>
              <li>Validation errors on individual invoices (such as B2C category or missing vehicle details) do not stop valid invoices in the same batch.</li>
              <li>Open <strong>Bulk Job History</strong> anytime to view per-document errors, fix the underlying invoice, and click <strong>Retry Failed</strong>.</li>
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button variant="contained" onClick={onClose}>
          Got it
        </Button>
      </DialogActions>
    </Dialog>
  );
}

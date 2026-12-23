export const REGISTRATION_TYPES = [
  'Registered Regular',
  'Registered Composition',
  'SEZ',
  'Deemed Export',
  'Input Service Distributor',
  'Tax Deductor',
  'Tax Collector',
  'UIN Holders',
  'Overseas',
];

export const FILING_FREQUENCIES = ['Monthly', 'Quarterly'];

export const POS_BASIS_OPTIONS = ['Billing Address', 'Shipping Address'];

export const NIL_EXEMPT_TREATMENTS = [
  'Do Not Generate',
  'Generate with Other Charges',
  'Generate with Taxable Values',
];

export const GST_SETTINGS_DEFAULTS = {
  enable_e_invoice: false,
  e_invoice_applicable_from: '',
  auto_generate_e_invoice: true,
  generate_e_waybill_with_e_invoice: true,
  nil_exempt_e_invoice_treatment: 'Do Not Generate',
  enable_e_waybill: true,
  auto_generate_e_waybill: true,
  e_waybill_threshold: 50000,
  e_waybill_threshold_for_intrastate: [],
  pos_basis: 'Billing Address',
  enable_retry_einv_ewb_generation: true,
  sandbox_mode: false,
  gst_uom_map: [],
};

export const GSTIN_FORMAT_REGEX = /^[0-9A-Z]{15}$/;

export const NOTICE_TYPES = [
  'ASMT-10',
  'ASMT-14',
  'DRC-01',
  'DRC-01A',
  'DRC-01B',
  'DRC-01C',
  'SCN',
  'GSTR-3A',
  'REG-03',
  'REG-17',
  'REG-18',
  'RFD-08',
  'RFD-09',
  'ADT-01',
  'ADT-03',
  'Other',
];

export const NOTICE_STATUSES = ['Open', 'In Progress', 'Replied', 'Closed', 'Appealed'];

export const NOTICE_RETURN_TYPES = [
  'GSTR-1',
  'GSTR-3B',
  'GSTR-2B',
  'GSTR-9',
  'GSTR-9C',
  'IFF',
  'CMP-08',
  'GSTR-4',
  'GSTR-6',
  'Other',
];

export const GST_ACTS = ['CGST / SGST', 'IGST', 'CGST', 'SGST', 'UTGST', 'GST Cess', 'All Acts'];

export const RETURN_LOG_TYPES = ['GSTR1', 'GSTR3B', 'GSTR2B', 'GSTR2A', 'IMS_UPLOAD'];

export const RETURN_HISTORY_STATUSES = [
  'Filed',
  'Ready to File',
  'Offset',
  'Submitted',
  'Saved on Portal',
  'Generated',
  'Imported',
];

export const NOTIFICATION_CATEGORY_LABELS = {
  calendar_due: 'Return Due Date',
  notice_due: 'GST Notice',
  books_mismatch: 'Books Check',
  einvoice_failed: 'e-Invoice',
  month_end: 'Month-End Close',
  general: 'General',
};

export const MONTH_END_STEPS_META = [
  { key: 'books_check', label: 'Books Check', caption: 'Ledger vs GST Core' },
  { key: 'recon_2b', label: '2B & Purchase Recon', caption: 'Inward ITC matching' },
  { key: 'prepare_drafts', label: 'Drafts & 1 vs 3B', caption: 'GSTR-1, 3B & liability' },
  { key: 'approval', label: 'Finance Approval', caption: 'CA / Finance sign-off' },
  { key: 'portal_otp', label: 'Portal OTP', caption: 'GSP session check' },
  { key: 'file_returns', label: 'EVC & File', caption: 'Sign GSTR-1 & 3B' },
  { key: 'completed', label: 'Calendar Filed', caption: 'Marked Filed & alerted' },
];

export const CHALLAN_REASONS = ['Monthly Payment', 'On Demand', 'QRMP', 'Notice / SCN', 'Other'];
export const CHALLAN_PAYMENT_MODES = ['E-Payment', 'NEFT / RTGS', 'Over the Counter'];
export const CHALLAN_STATUSES = ['Generated', 'Paid', 'Expired', 'Cancelled'];

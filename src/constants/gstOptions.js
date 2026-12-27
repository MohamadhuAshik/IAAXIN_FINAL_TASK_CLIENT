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
  enable_email_alerts: true,
  alert_emails: [],
  send_vendor_followup_email: true,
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

export const RETURN_LOG_TYPES = ['GSTR1', 'GSTR1A', 'GSTR3B', 'GSTR2B', 'GSTR2A', 'IMS_UPLOAD'];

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
  ewb_expiring: 'e-Waybill Expiring',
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

export const DOC_TYPE_OPTIONS = [
  { value: 'sales_invoice', label: 'Sales Invoice' },
  { value: 'purchase_invoice', label: 'Purchase Invoice' },
  { value: 'delivery_note', label: 'Delivery Note' },
  { value: 'purchase_receipt', label: 'Purchase Receipt' },
  { value: 'bill_of_entry', label: 'Bill of Entry' },
];

export const DOCUMENT_GST_CATEGORIES = [
  'Registered Regular',
  'Registered Composition',
  'Unregistered',
  'SEZ',
  'Overseas',
  'Deemed Export',
  'UIN Holders',
  'Tax Deductor',
  'Tax Collector',
  'Input Service Distributor',
];

export const GST_TREATMENT_OPTIONS = ['Taxable', 'Zero-Rated', 'Nil-Rated', 'Exempted', 'Non-GST'];

export const TRANSPORT_MODE_OPTIONS = ['Road', 'Rail', 'Air', 'Ship', 'In Transit'];
export const VEHICLE_TYPE_OPTIONS = ['Regular', 'Over Dimensional Cargo (ODC)'];

export const EINV_CANCEL_REASONS = ['Duplicate', 'Order Cancelled', 'Data Entry Mistake', 'Others'];
export const EWB_CANCEL_REASONS = ['Duplicate', 'Order Cancelled', 'Data Entry Mistake', 'Others'];
export const EWB_VEHICLE_REASONS = ['Due to Break Down', 'Due to Trans Shipment', 'First Time', 'Others'];
export const EWB_EXTEND_REASONS = ['Natural Calamity', 'Law and Order Situation', 'Transshipment', 'Accident', 'Others'];
export const EWB_CONSIGNMENT_STATUSES = ['In Movement', 'In Transit'];
export const EWB_TRANSIT_TYPES = ['Road', 'Warehouse', 'Others'];

export const INDIAN_STATE_MAP = {
  'Andaman and Nicobar Islands': '35',
  'Andhra Pradesh': '37',
  'Arunachal Pradesh': '12',
  Assam: '18',
  Bihar: '10',
  Chandigarh: '04',
  Chhattisgarh: '22',
  'Dadra and Nagar Haveli and Daman and Diu': '26',
  Delhi: '07',
  Goa: '30',
  Gujarat: '24',
  Haryana: '06',
  'Himachal Pradesh': '02',
  'Jammu and Kashmir': '01',
  Jharkhand: '20',
  Karnataka: '29',
  Kerala: '32',
  Ladakh: '38',
  'Lakshadweep Islands': '31',
  'Madhya Pradesh': '23',
  Maharashtra: '27',
  Manipur: '14',
  Meghalaya: '17',
  Mizoram: '15',
  Nagaland: '13',
  Odisha: '21',
  'Other Territory': '97',
  Puducherry: '34',
  Punjab: '03',
  Rajasthan: '08',
  Sikkim: '11',
  'Tamil Nadu': '33',
  Telangana: '36',
  Tripura: '16',
  'Uttar Pradesh': '09',
  Uttarakhand: '05',
  'West Bengal': '19',
};

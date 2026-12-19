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

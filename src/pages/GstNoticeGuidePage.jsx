import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  InputAdornment,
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
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SearchIcon from '@mui/icons-material/Search';

const NOTICE_GROUPS = [
  {
    id: 'scrutiny',
    title: 'A. Return Scrutiny & Tax Demand',
    subtitle: 'Notices issued for return mismatches, short tax payments, ITC differences, or non-filing.',
    accent: '#2563EB',
    bg: '#EFF6FF',
    rows: [
      {
        code: 'ASMT-10',
        meaning: 'Return scrutiny notice',
        whyIssued: 'Discrepancies found in GST returns during scrutiny (Section 61)',
        replyHint: 'Reply via ASMT-11',
      },
      {
        code: 'ASMT-14',
        meaning: 'Show Cause Notice for assessment',
        whyIssued: 'Assessment proposed for an unregistered person liable to tax under Section 63',
        replyHint: 'Submit reply / register',
      },
      {
        code: 'DRC-01',
        meaning: 'Summary of Show Cause Notice',
        whyIssued: 'Tax department proposes formal tax, interest, or penalty demand (Sec 73 / 74)',
        replyHint: 'Reply via DRC-06 / Pay via DRC-03',
      },
      {
        code: 'DRC-01A',
        meaning: 'Intimation of tax liability',
        whyIssued: 'Proposed tax liability communicated to taxpayer before issuing formal SCN',
        replyHint: 'Part-B submission / DRC-03',
      },
      {
        code: 'DRC-01B',
        meaning: 'GSTR-1 vs GSTR-3B difference',
        whyIssued: 'Automated intimation when outward supply liability in GSTR-1 exceeds GSTR-3B',
        replyHint: 'Pay diff or explain online',
      },
      {
        code: 'DRC-01C',
        meaning: 'GSTR-3B vs GSTR-2B ITC difference',
        whyIssued: 'Automated intimation when Input Tax Credit claimed in GSTR-3B exceeds GSTR-2B',
        replyHint: 'Reverse ITC or explain online',
      },
      {
        code: 'GSTR-3A',
        meaning: 'Return defaulter notice',
        whyIssued: 'GST return (GSTR-1 / 3B / 4 / 9) not filed within the prescribed due date',
        replyHint: 'File pending return within 15 days',
      },
    ],
  },
  {
    id: 'registration',
    title: 'B. GST Registration Notices',
    subtitle: 'Notices related to new GSTIN applications, amendments, or GSTIN cancellation.',
    accent: '#7C3AED',
    bg: '#F5F3FF',
    rows: [
      {
        code: 'REG-03',
        meaning: 'Additional information notice',
        whyIssued: 'More documents or clarification required for a registration-related application',
        replyHint: 'Reply via REG-04',
      },
      {
        code: 'REG-17',
        meaning: 'Cancellation show cause notice',
        whyIssued: 'Department proposes cancellation of GST registration',
        replyHint: 'Reply via REG-18 within 7 working days',
      },
      {
        code: 'REG-18',
        meaning: 'Reply to cancellation notice',
        whyIssued: 'Taxpayer submits explanation & supporting proof against REG-17',
        replyHint: 'Track submission ARN',
      },
    ],
  },
  {
    id: 'refund',
    title: 'C. Refund Notices',
    subtitle: 'Notices issued during verification of GST refund claims.',
    accent: '#059669',
    bg: '#ECFDF5',
    rows: [
      {
        code: 'RFD-08',
        meaning: 'Refund rejection Show Cause Notice',
        whyIssued: 'Department proposes rejecting part or all of a filed GST refund claim',
        replyHint: 'Reply via RFD-09 within 15 days',
      },
      {
        code: 'RFD-09',
        meaning: 'Reply to refund notice',
        whyIssued: 'Taxpayer responds with explanation/documents against RFD-08',
        replyHint: 'Track reply ARN',
      },
    ],
  },
  {
    id: 'audit',
    title: 'D. Audit Notices',
    subtitle: 'Communications informing the business of departmental or special GST audits.',
    accent: '#D97706',
    bg: '#FFFBEB',
    rows: [
      {
        code: 'ADT-01',
        meaning: 'Audit notice',
        whyIssued: 'Department informs taxpayer about a scheduled GST audit of books & records',
        replyHint: 'Prepare records & trial balance',
      },
      {
        code: 'ADT-03',
        meaning: 'Special audit communication',
        whyIssued: 'Special audit by nominated CA/CMA proposed under Section 66',
        replyHint: 'Submit books to nominated auditor',
      },
    ],
  },
];

const RELATED_TRACKING_FORMS = [
  {
    form: 'ASMT-11',
    category: 'Reply',
    meaning: 'Reply to scrutiny notice ASMT-10',
    usage: 'Submitted on the GST portal explaining return discrepancies raised in ASMT-10.',
  },
  {
    form: 'ASMT-12',
    category: 'Order',
    meaning: 'Order accepting reply to scrutiny notice',
    usage: 'Issued by the officer closing ASMT-10 proceedings when your ASMT-11 reply is accepted.',
  },
  {
    form: 'DRC-03',
    category: 'Payment',
    meaning: 'Intimation of voluntary payment or payment against demand',
    usage: 'Used to pay tax, interest, or penalty voluntarily or against DRC-01A / DRC-01 / DRC-01B.',
  },
  {
    form: 'DRC-06',
    category: 'Reply',
    meaning: 'Reply to Show Cause Notice',
    usage: 'Formal reply filed by the taxpayer against DRC-01 Show Cause Notice.',
  },
  {
    form: 'DRC-07',
    category: 'Order',
    meaning: 'Summary of demand order',
    usage: 'Final adjudication order confirming demand of tax, interest, and penalty.',
  },
  {
    form: 'DRC-08',
    category: 'Order',
    meaning: 'Summary of rectification or withdrawal order',
    usage: 'Issued when an earlier DRC-07 demand order is rectified or withdrawn.',
  },
  {
    form: 'RFD-09',
    category: 'Reply',
    meaning: 'Reply to refund Show Cause Notice',
    usage: 'Taxpayer submission responding to a refund rejection notice RFD-08.',
  },
];

const FILTER_TABS = [
  { id: 'all', label: 'All Sections' },
  { id: 'scrutiny', label: 'Scrutiny & Demand' },
  { id: 'registration', label: 'Registration' },
  { id: 'refund', label: 'Refund' },
  { id: 'audit', label: 'Audit' },
  { id: 'forms', label: 'Related Forms' },
];

function formTagTone(category) {
  if (category === 'Reply') return { color: '#1D4ED8', bgcolor: '#DBEAFE' };
  if (category === 'Payment') return { color: '#B45309', bgcolor: '#FEF3C7' };
  return { color: '#15803D', bgcolor: '#DCFCE7' };
}

export function GstNoticeGuidePage({ onNavigate }) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const query = search.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return NOTICE_GROUPS
      .filter((group) => activeTab === 'all' || activeTab === group.id)
      .map((group) => ({
        ...group,
        rows: query
          ? group.rows.filter((r) =>
              [r.code, r.meaning, r.whyIssued, r.replyHint].some((v) => v.toLowerCase().includes(query)),
            )
          : group.rows,
      }))
      .filter((group) => group.rows.length > 0);
  }, [activeTab, query]);

  const filteredForms = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'forms') return [];
    if (!query) return RELATED_TRACKING_FORMS;
    return RELATED_TRACKING_FORMS.filter((f) =>
      [f.form, f.category, f.meaning, f.usage].some((v) => v.toLowerCase().includes(query)),
    );
  }, [activeTab, query]);

  return (
    <Stack spacing={2.5}>
      {/* Header */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box>
          <Typography variant="h4">GST Notice Types & Forms Guide</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Reference guide explaining what GST notices mean, why the department issues them, and which reply/payment forms to track.
          </Typography>
        </Box>

        {onNavigate && (
          <Stack direction="row" spacing={1.25}>
            <Button
              variant="outlined"
              startIcon={<ArrowBackOutlinedIcon />}
              onClick={() => onNavigate('gst-notices')}
            >
              Back to GST Notices
            </Button>
            <Button
              variant="contained"
              startIcon={<GavelOutlinedIcon />}
              onClick={() => onNavigate('gst-notices')}
            >
              Log a Notice
            </Button>
          </Stack>
        )}
      </Box>

      {/* What is a GST Notice Overview */}
      <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#F8FAFC' }}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: '#EEF2FF',
              color: '#4F46E5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <InfoOutlinedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography fontWeight={700} fontSize="0.95rem">
              What is a GST Notice and Why Track It Here?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.6 }}>
              A <strong>GST Notice</strong> is an official communication issued by the GST department when a return discrepancy,
              non-filing, excess ITC claim, registration issue, refund query, or audit arises. Because the GST portal does{' '}
              <strong>not provide a public API to auto-fetch notices</strong>, teams log notices in the{' '}
              <strong>GST Notices Register</strong>, receive daily due-date reminders before deadlines pass, submit the reply
              form on <code>gst.gov.in</code>, and store the acknowledgement (ARN) here for audit readiness.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Search & Category Chips */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              placeholder="Search form code or keyword (e.g. DRC-01, ITC, audit)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Chip
                    key={tab.id}
                    label={tab.label}
                    clickable
                    color={selected ? 'primary' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() => setActiveTab(tab.id)}
                    sx={{ fontWeight: 600 }}
                  />
                );
              })}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Section 1: Notice Types by Category */}
      {filteredGroups.length > 0 && (
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center">
            <MenuBookOutlinedIcon fontSize="small" color="primary" />
            <Typography variant="h6">1. GST Notice Types and Meanings</Typography>
          </Stack>

          {filteredGroups.map((group) => (
            <Paper key={group.id} variant="outlined" sx={{ overflow: 'hidden' }}>
              <Box sx={{ px: 2.25, py: 1.5, bgcolor: group.bg, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography fontWeight={700} fontSize="0.92rem" sx={{ color: group.accent }}>
                  {group.title}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {group.subtitle}
                </Typography>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#FAFAFA' }}>
                      <TableCell sx={{ fontWeight: 700, width: 130 }}>Notice Type</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: 240 }}>Meaning</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Why Issued</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: 210 }}>Typical Action / Reply Form</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {group.rows.map((row) => (
                      <TableRow key={row.code} hover>
                        <TableCell>
                          <Chip
                            size="small"
                            label={row.code}
                            sx={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              bgcolor: group.bg,
                              color: group.accent,
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.82rem' }}>{row.meaning}</TableCell>
                        <TableCell sx={{ fontSize: '0.81rem', color: 'text.secondary' }}>{row.whyIssued}</TableCell>
                        <TableCell sx={{ fontSize: '0.78rem', fontWeight: 500 }}>{row.replyHint}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          ))}
        </Stack>
      )}

      {/* Section 2: Related Forms */}
      {filteredForms.length > 0 && (
        <Stack spacing={1.5}>
          <Box>
            <Typography variant="h6">2. Other Important GST Forms for Tracking</Typography>
            <Typography variant="caption" color="text.secondary">
              These forms are part of notice proceedings (replies, voluntary payments, and final orders), not notices themselves.
            </Typography>
          </Box>

          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                  <TableCell sx={{ fontWeight: 700, width: 120 }}>Form</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 110 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 290 }}>Meaning</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>When Used</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredForms.map((item) => {
                  const tone = formTagTone(item.category);
                  return (
                    <TableRow key={item.form} hover>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.form}
                          variant="outlined"
                          sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.category}
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.71rem',
                            color: tone.color,
                            bgcolor: tone.bgcolor,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.82rem' }}>{item.meaning}</TableCell>
                      <TableCell sx={{ fontSize: '0.81rem', color: 'text.secondary' }}>{item.usage}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      )}

      {filteredGroups.length === 0 && filteredForms.length === 0 && (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <Typography fontWeight={600}>No matching notice types or forms found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Try clearing the search query or switching to &ldquo;All Sections&rdquo;.
          </Typography>
        </Paper>
      )}
    </Stack>
  );
}

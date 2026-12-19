import { useState } from 'react';
import { Box, Button, Chip, Grid, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import { useGstins, useRefreshGstin } from '../hooks/useGstinRegistry.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { SectionCard } from '../components/ui/SectionCard.jsx';

export function BusinessProfilePage({ onOpenRegistry }) {
  const { data: gstins = [], isLoading } = useGstins();
  const refreshMutation = useRefreshGstin();
  const [selectedGstin, setSelectedGstin] = useState('');
  const [message, setMessage] = useState(null);

  const active =
    (selectedGstin ? gstins.find((g) => g.gstin === selectedGstin) : gstins[0]) ||
    gstins[0] ||
    null;

  const handleSync = async () => {
    if (!active) return;
    setMessage(null);
    const updated = await refreshMutation.mutateAsync(active.gstin);
    setMessage(`Synced ${updated.gstin} (${updated.legal_name || 'Portal updated'}).`);
  };

  return (
    <Stack spacing={2.5} useFlexGap>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">Business Profile</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Legal identity, PAN, registered addresses, and authorized signatories for your GSTIN.
          </Typography>
        </Box>
        {active && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 1.25,
              width: { xs: '100%', md: 'auto' },
              flexShrink: 0,
            }}
          >
            {gstins.length > 1 && (
              <TextField
                select
                label="GSTIN"
                value={active.gstin}
                onChange={(e) => setSelectedGstin(e.target.value)}
                sx={{ minWidth: { xs: '100%', sm: 210 } }}
              >
                {gstins.map((g) => (
                  <MenuItem key={g.gstin} value={g.gstin}>
                    {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <Button variant="outlined" onClick={onOpenRegistry}>
              Edit in Registry
            </Button>
            <Button
              variant="contained"
              startIcon={<SyncOutlinedIcon fontSize="small" />}
              disabled={refreshMutation.isPending}
              onClick={handleSync}
            >
              {refreshMutation.isPending ? 'Syncing...' : 'Refresh Portal'}
            </Button>
          </Box>
        )}
      </Box>

      {refreshMutation.error && (
        <AlertBanner
          type="error"
          title="Portal Refresh Failed"
          code={refreshMutation.error.code}
          message={refreshMutation.error.message}
          onDismiss={() => refreshMutation.reset()}
        />
      )}

      {message && !refreshMutation.error && (
        <AlertBanner
          type="success"
          title="Profile Synced"
          message={message}
          onDismiss={() => setMessage(null)}
        />
      )}

      {isLoading ? (
        <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>Loading profile...</Box>
      ) : !active ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}>
          <Typography variant="h6" sx={{ mb: 0.5 }}>
            No Business Profile Found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Register a company GSTIN first to populate your Business Profile.
          </Typography>
          <Button variant="contained" onClick={onOpenRegistry}>
            Open GSTIN Registry
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionCard icon={<BusinessOutlinedIcon sx={{ fontSize: 17 }} />} title="Legal Identity">
              <Box>
                {[
                  ['GSTIN', active.gstin],
                  ['Legal Name', active.legal_name || '—'],
                  ['Trade Name', active.trade_name || '—'],
                  ['PAN', active.pan || '—'],
                  ['State', active.state ? `${active.state} (${active.state_number})` : '—'],
                  ['Registration Type', active.registration_type || '—'],
                  ['Filing Frequency', active.filing_frequency || 'Monthly'],
                ].map(([label, value]) => (
                  <Box
                    key={label}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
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
                    <Typography variant="body2" fontWeight={600} sx={{ textAlign: 'right' }}>
                      {value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </SectionCard>
          </Grid>

          <Grid size={{ xs: 12, lg: 6 }}>
            <SectionCard title="Addresses & Signatories">
              <Stack spacing={2} useFlexGap>
                <Box>
                  <Typography variant="caption" fontWeight={600} color="text.secondary">
                    REGISTERED ADDRESSES ({active.addresses?.length || 0})
                  </Typography>
                  {(active.addresses || []).length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      No addresses recorded.
                    </Typography>
                  ) : (
                    <Stack spacing={1} useFlexGap sx={{ mt: 1 }}>
                      {active.addresses.map((a, i) => (
                        <Box key={i} sx={{ p: 1.25, borderRadius: 1.75, bgcolor: '#F8FAFC', border: '1px solid', borderColor: 'divider' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2" fontWeight={600}>
                              {a.address_title || `Address ${i + 1}`}
                            </Typography>
                            {a.source === 'portal' && (
                              <Chip size="small" label="Portal" color="primary" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
                            )}
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            {[a.address_line1, a.city, a.pincode].filter(Boolean).join(', ')}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={600} color="text.secondary">
                    AUTHORIZED SIGNATORIES ({active.signatories?.length || 0})
                  </Typography>
                  {(active.signatories || []).length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      No signatories recorded.
                    </Typography>
                  ) : (
                    <Stack spacing={0.75} useFlexGap sx={{ mt: 1 }}>
                      {active.signatories.map((s, i) => (
                        <Box
                          key={i}
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            p: 1,
                            borderRadius: 1.5,
                            bgcolor: '#F8FAFC',
                          }}
                        >
                          <Typography variant="body2" fontWeight={600}>
                            {s.name} {s.designation ? `(${s.designation})` : ''}
                          </Typography>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                            {s.pan || '—'}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Stack>
            </SectionCard>
          </Grid>
        </Grid>
      )}
    </Stack>
  );
}

import { useState } from 'react';
import { Box, Button, Chip, MenuItem, Stack, TextField, Typography } from '@mui/material';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { useGstins, useSaveGstin } from '../hooks/useGstinRegistry.js';
import { useGstSettings, useSaveOrgSettings } from '../hooks/useGstSettings.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { GstSettingsForm } from '../components/settings/GstSettingsForm.jsx';

export function GstSettingsPage({ onOpenRegistry }) {
  const [scopeGstin, setScopeGstin] = useState('');
  const [feedback, setFeedback] = useState(null);

  const { data: gstins = [] } = useGstins();
  const {
    data: settings,
    dataUpdatedAt,
    isLoading,
    error: loadError,
  } = useGstSettings(scopeGstin || undefined);
  const saveOrgMutation = useSaveOrgSettings();
  const saveGstinMutation = useSaveGstin();

  const selectedEntry = scopeGstin
    ? gstins.find((g) => g.gstin === scopeGstin) || null
    : gstins[0] || null;
  const activeError = loadError || saveOrgMutation.error || saveGstinMutation.error;
  const isSaving = saveOrgMutation.isPending || saveGstinMutation.isPending;

  const overrideCount = scopeGstin ? Object.keys(selectedEntry?.settings || {}).length : 0;

  const handleSave = async (payload) => {
    setFeedback(null);
    if (!scopeGstin) {
      await saveOrgMutation.mutateAsync(payload);
      setFeedback({
        type: 'success',
        title: 'Organisation Settings Saved',
        message: 'Default GST, e-Invoice, and e-Waybill preferences updated.',
      });
      return;
    }

    await saveGstinMutation.mutateAsync({
      gstin: scopeGstin,
      payload: { settings: payload },
    });
    setFeedback({
      type: 'success',
      title: 'Per-GSTIN Settings Saved',
      message: `Saved settings overrides for ${scopeGstin}.`,
    });
  };

  const handleResetOverrides = async () => {
    if (!scopeGstin) return;
    setFeedback(null);
    await saveGstinMutation.mutateAsync({
      gstin: scopeGstin,
      payload: { settings: {} },
    });
    setFeedback({
      type: 'info',
      title: 'Overrides Cleared',
      message: `${scopeGstin} now inherits all Organisation defaults.`,
    });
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
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <Typography variant="h4">GST Settings</Typography>
            {scopeGstin && (
              <Chip
                size="small"
                color={overrideCount > 0 ? 'primary' : 'default'}
                label={
                  overrideCount > 0
                    ? `${scopeGstin} • ${overrideCount} override(s)`
                    : `${scopeGstin} • Inheriting Org Defaults`
                }
              />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Configure your GST, e-Invoice and e-Waybill preferences for{' '}
            {scopeGstin || 'your organization'}.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            gap: 1.25,
            width: { xs: '100%', md: 'auto' },
            flexShrink: 0,
          }}
        >
          <TextField
            select
            label="Scope"
            value={scopeGstin}
            onChange={(e) => {
              setScopeGstin(e.target.value);
              setFeedback(null);
            }}
            sx={{ minWidth: { xs: '100%', sm: 230 } }}
          >
            <MenuItem value="">Organisation Defaults</MenuItem>
            {gstins.map((g) => (
              <MenuItem key={g.gstin} value={g.gstin}>
                {g.gstin} {g.branch_name ? `(${g.branch_name})` : ''}
              </MenuItem>
            ))}
          </TextField>

          <Button
            type="submit"
            form="gst-settings-form"
            variant="contained"
            disabled={isSaving || isLoading}
            startIcon={<SaveOutlinedIcon fontSize="small" />}
            sx={{ flexShrink: 0 }}
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>
      </Box>

      {activeError && (
        <AlertBanner
          type="error"
          title="Save Failed"
          code={activeError.code}
          message={activeError.message}
          onDismiss={() => {
            saveOrgMutation.reset();
            saveGstinMutation.reset();
          }}
        />
      )}

      {feedback && !activeError && (
        <AlertBanner
          type={feedback.type}
          title={feedback.title}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {isLoading ? (
        <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
          Loading GST settings...
        </Box>
      ) : (
        <GstSettingsForm
          key={`${scopeGstin || 'org'}:${dataUpdatedAt}`}
          formId="gst-settings-form"
          settings={settings}
          primaryGstinEntry={selectedEntry}
          scopeLabel={scopeGstin || 'your organization'}
          isOverrideMode={Boolean(scopeGstin)}
          isSaving={isSaving}
          onSave={handleSave}
          onResetOverrides={scopeGstin && overrideCount > 0 ? handleResetOverrides : null}
          onOpenRegistry={onOpenRegistry}
        />
      )}
    </Stack>
  );
}

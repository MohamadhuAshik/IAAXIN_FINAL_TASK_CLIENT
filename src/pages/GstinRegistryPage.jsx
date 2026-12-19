import { useState } from 'react';
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import {
  useDeleteGstin,
  useGstins,
  useRefreshGstin,
  useSaveGstin,
} from '../hooks/useGstinRegistry.js';
import { AlertBanner } from '../components/ui/AlertBanner.jsx';
import { GstinListPanel } from '../components/gstin/GstinListPanel.jsx';
import { GstinForm } from '../components/gstin/GstinForm.jsx';

export function GstinRegistryPage() {
  const { data: gstins = [], isLoading, error: loadError } = useGstins();
  const saveMutation = useSaveGstin();
  const refreshMutation = useRefreshGstin();
  const deleteMutation = useDeleteGstin();

  const [selectedGstin, setSelectedGstin] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const effectiveSelected = isCreating
    ? null
    : gstins.find((item) => item.gstin === selectedGstin)?.gstin ?? gstins[0]?.gstin ?? null;

  const activeEntry = isCreating
    ? null
    : gstins.find((item) => item.gstin === effectiveSelected) || null;

  const activeError =
    loadError || saveMutation.error || refreshMutation.error || deleteMutation.error;

  const handleSelect = (item) => {
    setIsCreating(false);
    setSelectedGstin(item.gstin);
    setFeedback(null);
    saveMutation.reset();
    refreshMutation.reset();
    deleteMutation.reset();
  };

  const handleCreateNew = () => {
    setIsCreating(true);
    setSelectedGstin(null);
    setFeedback(null);
    saveMutation.reset();
  };

  const handleSave = async (gstin, payload) => {
    setFeedback(null);
    const saved = await saveMutation.mutateAsync({ gstin, payload });
    setIsCreating(false);
    setSelectedGstin(saved.gstin);
    setFeedback({
      type: 'success',
      title: 'Saved',
      message: `GSTIN ${saved.gstin} (${saved.state || saved.state_number}) saved successfully.`,
    });
  };

  const handleRefresh = async (gstin) => {
    setFeedback(null);
    const updated = await refreshMutation.mutateAsync(gstin);
    setFeedback({
      type: 'success',
      title: 'Portal Synced',
      message: `Updated ${updated.gstin} profile from GST portal (${updated.portal_status || 'Synced'}).`,
    });
  };

  const handleDelete = async (gstin) => {
    setFeedback(null);
    await deleteMutation.mutateAsync(gstin);
    setSelectedGstin(null);
    setIsCreating(false);
    setFeedback({
      type: 'info',
      title: 'Deleted',
      message: `Removed GSTIN ${gstin} from this organisation's registry.`,
    });
  };

  const showForm = isCreating || Boolean(activeEntry);

  return (
    <Stack spacing={2.5} useFlexGap>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">GSTIN Registry</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Manage multiple company GSTINs across branches and states, filing preferences, and signatories.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.25, width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}>
          <Button
            variant="outlined"
            startIcon={<AddIcon fontSize="small" />}
            onClick={handleCreateNew}
            sx={{ flex: { xs: 1, sm: 'initial' } }}
          >
            Register GSTIN
          </Button>
          {showForm && (
            <Button
              type="submit"
              form="gstin-registry-form"
              variant="contained"
              disabled={saveMutation.isPending}
              startIcon={<SaveOutlinedIcon fontSize="small" />}
              sx={{ flex: { xs: 1, sm: 'initial' } }}
            >
              {saveMutation.isPending ? 'Saving...' : isCreating ? 'Save GSTIN' : 'Save Changes'}
            </Button>
          )}
        </Box>
      </Box>

      {activeError && (
        <AlertBanner
          type="error"
          title="Action Failed"
          code={activeError.code}
          message={activeError.message}
          onDismiss={() => {
            saveMutation.reset();
            refreshMutation.reset();
            deleteMutation.reset();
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

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <GstinListPanel
            gstins={gstins}
            isLoading={isLoading}
            selectedGstin={effectiveSelected}
            onSelect={handleSelect}
            onCreateNew={handleCreateNew}
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          {showForm ? (
            <GstinForm
              key={isCreating ? 'new' : `${activeEntry.gstin}:${activeEntry.modified || ''}`}
              formId="gstin-registry-form"
              entry={activeEntry}
              isNew={isCreating}
              isRefreshing={refreshMutation.isPending}
              isDeleting={deleteMutation.isPending}
              onSave={handleSave}
              onRefresh={handleRefresh}
              onDelete={handleDelete}
            />
          ) : (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}>
              <Typography variant="h6" sx={{ mb: 0.5 }}>
                No GSTIN Registered Yet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Add your primary company GSTIN to configure branch profiles, signatories, and filing frequency.
              </Typography>
              <Button variant="contained" startIcon={<AddIcon fontSize="small" />} onClick={handleCreateNew}>
                Register First GSTIN
              </Button>
            </Paper>
          )}
        </Grid>
      </Grid>
    </Stack>
  );
}

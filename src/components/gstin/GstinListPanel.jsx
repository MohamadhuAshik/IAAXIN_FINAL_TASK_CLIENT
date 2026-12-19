import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  InputAdornment,
  List,
  ListItemButton,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';

export function GstinListPanel({
  gstins = [],
  isLoading,
  selectedGstin,
  onSelect,
  onCreateNew,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gstins.filter((item) => {
      if (statusFilter === 'active' && !item.is_active) return false;
      if (statusFilter === 'inactive' && item.is_active) return false;
      if (!q) return true;
      return [item.gstin, item.branch_name, item.legal_name, item.trade_name, item.state]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [gstins, search, statusFilter]);

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: 2,
          py: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" noWrap>
            Registered GSTINs
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {gstins.length} branch registration(s)
          </Typography>
        </Box>
        <Button
          size="small"
          variant="contained"
          startIcon={<AddIcon fontSize="small" />}
          onClick={onCreateNew}
          sx={{ flexShrink: 0 }}
        >
          Add GSTIN
        </Button>
      </Box>

      <Divider />

      <Stack spacing={1.25} useFlexGap sx={{ p: 1.5, bgcolor: '#F8FAFC' }}>
        <TextField
          fullWidth
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search GSTIN, branch, state..."
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 17 }} color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
        <ToggleButtonGroup
          size="small"
          fullWidth
          exclusive
          value={statusFilter}
          onChange={(_e, val) => val && setStatusFilter(val)}
        >
          <ToggleButton value="all" sx={{ py: 0.5, fontSize: '0.76rem' }}>All</ToggleButton>
          <ToggleButton value="active" sx={{ py: 0.5, fontSize: '0.76rem' }}>Active</ToggleButton>
          <ToggleButton value="inactive" sx={{ py: 0.5, fontSize: '0.76rem' }}>Inactive</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Divider />

      <List disablePadding sx={{ maxHeight: 560, overflowY: 'auto' }}>
        {isLoading && (
          <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary', fontSize: '0.8rem' }}>
            Loading GSTINs...
          </Box>
        )}
        {!isLoading && filtered.length === 0 && (
          <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary', fontSize: '0.8rem' }}>
            {gstins.length === 0
              ? 'No GSTIN registered yet. Click "Add GSTIN" to create one.'
              : 'No GSTINs match your search.'}
          </Box>
        )}
        {filtered.map((item) => {
          const isSelected = selectedGstin === item.gstin;
          return (
            <ListItemButton
              key={item.gstin}
              selected={isSelected}
              onClick={() => onSelect(item)}
              sx={{
                display: 'block',
                px: 2,
                py: 1.25,
                borderBottom: '1px solid',
                borderColor: 'divider',
                '&.Mui-selected': {
                  bgcolor: 'primary.light',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Typography sx={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700 }}>
                  {item.gstin}
                </Typography>
                <Chip
                  size="small"
                  label={item.is_active ? 'Active' : 'Inactive'}
                  sx={{
                    height: 20,
                    fontSize: '0.68rem',
                    bgcolor: item.is_active ? 'success.light' : '#F1F5F9',
                    color: item.is_active ? 'success.main' : 'text.secondary',
                  }}
                />
              </Box>
              <Typography variant="body2" fontWeight={600} sx={{ mt: 0.35 }}>
                {item.branch_name || item.trade_name || item.legal_name || 'Unnamed Branch'}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.35, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary">
                  {item.state || `State ${item.state_number}`} • {item.filing_frequency || 'Monthly'}
                </Typography>
                {item.effective_settings?.enable_e_invoice && (
                  <Chip
                    size="small"
                    label="e-Invoice"
                    color="primary"
                    variant="outlined"
                    sx={{ height: 18, fontSize: '0.65rem' }}
                  />
                )}
              </Box>
            </ListItemButton>
          );
        })}
      </List>
    </Paper>
  );
}

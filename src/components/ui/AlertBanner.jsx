import { Alert, AlertTitle, Chip, Stack } from '@mui/material';

export function AlertBanner({ type = 'info', title, message, code, onDismiss }) {
  if (!message) return null;

  const severity =
    type === 'error'
      ? 'error'
      : type === 'warning'
        ? 'warning'
        : type === 'success'
          ? 'success'
          : 'info';

  return (
    <Alert severity={severity} onClose={onDismiss} sx={{ borderRadius: 2.5 }}>
      {(title || code) && (
        <AlertTitle sx={{ mb: 0.25 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            {title && <span>{title}</span>}
            {code && (
              <Chip
                size="small"
                label={code}
                variant="outlined"
                sx={{ height: 20, fontFamily: 'monospace', fontSize: '0.7rem', fontWeight: 700 }}
              />
            )}
          </Stack>
        </AlertTitle>
      )}
      {message}
    </Alert>
  );
}

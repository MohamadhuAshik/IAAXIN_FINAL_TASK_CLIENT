import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  OutlinedInput,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { gstApi } from '../api/gstApi.js';
import { setAuthSession } from '../api/authSession.js';

export function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setBusy(true);
    try {
      const res = await gstApi.login({
        email: email.trim(),
        password,
      });
      setAuthSession({ token: res.token, user: res.user });
      onLoginSuccess?.({ token: res.token, user: res.user });
    } catch (err) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 4,
        bgcolor: '#F5F7FB',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 420,
          px: { xs: 3, sm: 4.5 },
          py: { xs: 4, sm: 5 },
          borderRadius: '18px',
          bgcolor: '#FFFFFF',
          border: '1px solid #EEF2F7',
          boxShadow: '0 12px 40px rgba(15, 23, 42, 0.06)',
        }}
      >
        <Typography
          align="center"
          sx={{
            fontSize: '1.55rem',
            fontWeight: 800,
            letterSpacing: '0.02em',
            color: '#0F172A',
            mb: 3.5,
          }}
        >
          NDE GST
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: '10px', fontSize: '0.8rem' }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            <Box>
              <Typography
                component="label"
                htmlFor="login-email"
                sx={{
                  display: 'block',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  color: '#334155',
                  mb: 0.9,
                }}
              >
                EMAIL ADDRESS
              </Typography>
              <OutlinedInput
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="username"
                fullWidth
                autoFocus
                startAdornment={
                  <InputAdornment position="start">
                    <MailOutlineRoundedIcon sx={{ fontSize: 18, color: '#94A3B8' }} />
                  </InputAdornment>
                }
                sx={{
                  borderRadius: '10px',
                  fontSize: '0.88rem',
                  bgcolor: '#EBF0F8',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#DCE4F0',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#CBD5E1',
                  },
                  '&.Mui-focused': {
                    bgcolor: '#EEF3FA',
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0D5BFF',
                    borderWidth: '1.5px',
                  },
                  '& .MuiOutlinedInput-input': {
                    py: 1.35,
                    color: '#0F172A',
                  },
                }}
              />
            </Box>

            <Box>
              <Typography
                component="label"
                htmlFor="login-password"
                sx={{
                  display: 'block',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  color: '#334155',
                  mb: 0.9,
                }}
              >
                PASSWORD
              </Typography>
              <OutlinedInput
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                fullWidth
                startAdornment={
                  <InputAdornment position="start">
                    <LockOutlinedIcon sx={{ fontSize: 18, color: '#94A3B8' }} />
                  </InputAdornment>
                }
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      sx={{ color: '#64748B' }}
                    >
                      {showPassword ? (
                        <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                      ) : (
                        <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                      )}
                    </IconButton>
                  </InputAdornment>
                }
                sx={{
                  borderRadius: '10px',
                  fontSize: '0.88rem',
                  bgcolor: '#EBF0F8',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#DCE4F0',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#CBD5E1',
                  },
                  '&.Mui-focused': {
                    bgcolor: '#EEF3FA',
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0D5BFF',
                    borderWidth: '1.5px',
                  },
                  '& .MuiOutlinedInput-input': {
                    py: 1.35,
                    color: '#0F172A',
                  },
                }}
              />
            </Box>

            <Button
              type="submit"
              variant="contained"
              disabled={busy}
              fullWidth
              endIcon={!busy ? <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} /> : null}
              sx={{
                mt: 0.75,
                py: 1.35,
                borderRadius: '10px',
                fontSize: '0.86rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                bgcolor: '#0D5BFF',
                boxShadow: '0 4px 12px rgba(13, 91, 255, 0.22)',
                '&:hover': {
                  bgcolor: '#094EE0',
                  boxShadow: '0 6px 16px rgba(13, 91, 255, 0.28)',
                },
              }}
            >
              {busy ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={16} color="inherit" />
                  LOGGING IN...
                </Box>
              ) : (
                'LOGIN'
              )}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}

import { useState } from 'react'
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Link,
  Grid,
} from '@mui/material'
import { FlightTakeoff } from '@mui/icons-material'
import { useNavigate, Link as RouterLink } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/api'
import { useAuthStore } from '@/shared/store/auth'

export function RegisterPage() {
  const navigate = useNavigate()
  const { setTokens, setUser } = useAuthStore()

  const [form, setForm] = useState({
    email: '',
    password: '',
    callsign: '',
    first_name: '',
    last_name: '',
    vatsim_id: '',
  })

  const mutation = useMutation({
    mutationFn: authApi.registerPilot,
    onSuccess: async (tokens) => {
      setTokens(tokens.access_token, tokens.refresh_token)
      const me = await authApi.me()
      setUser(me)
      navigate('/dashboard')
    },
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({
      ...form,
      vatsim_id: form.vatsim_id || undefined,
    })
  }

  const errorMessage = (() => {
    const err = mutation.error as any
    if (!err) return null
    return err?.response?.data?.detail ?? 'Registration failed'
  })()

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 480,
          p: 4,
          bgcolor: 'background.paper',
          borderRadius: 3,
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FlightTakeoff sx={{ color: 'white', fontSize: 24 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700}>Pilot Registration</Typography>
            <Typography variant="caption" color="text.secondary">Create your pilot account</Typography>
          </Box>
        </Box>

        {errorMessage && (
          <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField label="First Name" value={form.first_name} onChange={set('first_name')} required fullWidth />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Last Name" value={form.last_name} onChange={set('last_name')} required fullWidth />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Callsign"
                value={form.callsign}
                onChange={set('callsign')}
                required
                fullWidth
                inputProps={{ style: { textTransform: 'uppercase' } }}
                helperText="e.g. VAT001"
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="VATSIM ID"
                value={form.vatsim_id}
                onChange={set('vatsim_id')}
                fullWidth
                helperText="Optional"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Email" type="email" value={form.email} onChange={set('email')} required fullWidth />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Password"
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                fullWidth
                helperText="Minimum 8 characters"
              />
            </Grid>
            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={mutation.isPending}
                sx={{ py: 1.2, mt: 1 }}
              >
                {mutation.isPending ? 'Creating account…' : 'Create pilot account'}
              </Button>
            </Grid>
          </Grid>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          Already have an account?{' '}
          <Link component={RouterLink} to="/login" color="primary.light">
            Sign in
          </Link>
        </Typography>
      </Box>
    </Box>
  )
}

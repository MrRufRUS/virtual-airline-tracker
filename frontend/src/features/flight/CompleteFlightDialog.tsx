import { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Alert,
  Slider,
  Grid,
  Chip,
} from '@mui/material'
import { CheckCircle, TrendingDown } from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { flightApi } from '@/api'
import type { Flight, FlightComplete } from '@/entities/types'

interface Props {
  flight: Flight
  open: boolean
  onClose: () => void
}

const LANDING_MARKS = [
  { value: -50, label: '-50' },
  { value: -200, label: '-200' },
  { value: -400, label: '-400' },
  { value: -600, label: '-600' },
]

function landingRateColor(rate: number): string {
  const abs = Math.abs(rate)
  if (abs <= 60) return '#10B981'   // greased — green
  if (abs <= 180) return '#34D399'  // smooth
  if (abs <= 300) return '#F59E0B'  // firm
  if (abs <= 500) return '#EF4444'  // hard
  return '#7F1D1D'                   // OUCH
}

function landingRateLabel(rate: number): string {
  const abs = Math.abs(rate)
  if (abs <= 60) return '🧈 Greased'
  if (abs <= 180) return '✅ Smooth'
  if (abs <= 300) return '👍 Firm'
  if (abs <= 500) return '⚠️ Hard'
  return '💥 Crash landing!'
}

export function CompleteFlightDialog({ flight, open, onClose }: Props) {
  const qc = useQueryClient()

  const now = new Date()
  const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)

  const [form, setForm] = useState({
    arrival_time_zulu: localIso,
    flight_time_minutes: '',
    distance_nm: '',
    fuel_used_kg: '',
    landing_rate: -150,
  })

  const mutation = useMutation({
    mutationFn: (data: FlightComplete) => flightApi.complete(flight.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['flights'] })
      qc.invalidateQueries({ queryKey: ['pilot'] })
      onClose()
    },
  })

  const handleSubmit = () => {
    if (!form.flight_time_minutes) return
    mutation.mutate({
      arrival_time_zulu: new Date(form.arrival_time_zulu).toISOString(),
      flight_time_minutes: parseInt(form.flight_time_minutes),
      distance_nm: form.distance_nm ? parseFloat(form.distance_nm) : undefined,
      fuel_used_kg: form.fuel_used_kg ? parseFloat(form.fuel_used_kg) : undefined,
      landing_rate: form.landing_rate,
    })
  }

  const errorMsg = (mutation.error as any)?.response?.data?.detail ?? null
  const rateColor = landingRateColor(form.landing_rate)

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <CheckCircle sx={{ color: 'success.main' }} />
        Complete Flight {flight.flight_number}
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {/* Route summary */}
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <Typography variant="h5" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
              {flight.departure_airport?.iata}
            </Typography>
            <Typography color="text.secondary">→</Typography>
            <Typography variant="h5" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
              {flight.arrival_airport?.iata}
            </Typography>
          </Box>

          <TextField
            label="Arrival Time (Zulu)"
            type="datetime-local"
            value={form.arrival_time_zulu}
            onChange={(e) => setForm((p) => ({ ...p, arrival_time_zulu: e.target.value }))}
            required
            fullWidth
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            label="Flight Time"
            type="number"
            value={form.flight_time_minutes}
            onChange={(e) => setForm((p) => ({ ...p, flight_time_minutes: e.target.value }))}
            required
            fullWidth
            helperText="Duration in minutes"
            inputProps={{ min: 1 }}
          />

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Distance"
                type="number"
                value={form.distance_nm}
                onChange={(e) => setForm((p) => ({ ...p, distance_nm: e.target.value }))}
                fullWidth
                helperText="Nautical miles (optional)"
                inputProps={{ min: 0, step: 1 }}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Fuel Used"
                type="number"
                value={form.fuel_used_kg}
                onChange={(e) => setForm((p) => ({ ...p, fuel_used_kg: e.target.value }))}
                fullWidth
                helperText="Kilograms (optional)"
                inputProps={{ min: 0, step: 10 }}
              />
            </Grid>
          </Grid>

          {/* Landing rate slider */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <TrendingDown sx={{ fontSize: 18, color: rateColor }} />
              <Typography variant="body2" fontWeight={600}>Landing Rate</Typography>
              <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography
                  variant="caption"
                  sx={{ fontFamily: 'monospace', fontWeight: 700, color: rateColor }}
                >
                  {form.landing_rate} fpm
                </Typography>
                <Chip
                  label={landingRateLabel(form.landing_rate)}
                  size="small"
                  sx={{
                    bgcolor: `${rateColor}22`,
                    color: rateColor,
                    border: `1px solid ${rateColor}44`,
                    fontSize: '0.7rem',
                  }}
                />
              </Box>
            </Box>
            <Slider
              value={form.landing_rate}
              onChange={(_, v) => setForm((p) => ({ ...p, landing_rate: v as number }))}
              min={-1000}
              max={-10}
              step={10}
              marks={LANDING_MARKS}
              sx={{
                color: rateColor,
                '& .MuiSlider-thumb': { borderColor: rateColor },
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Gentle</Typography>
              <Typography variant="caption" color="text.secondary">Hard</Typography>
            </Box>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
        <Button
          variant="contained"
          color="success"
          onClick={handleSubmit}
          disabled={mutation.isPending || !form.flight_time_minutes}
          startIcon={<CheckCircle />}
        >
          {mutation.isPending ? 'Saving…' : 'Complete Flight'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

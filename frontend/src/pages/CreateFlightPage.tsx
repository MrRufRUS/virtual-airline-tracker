import { useState } from 'react'
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  MenuItem,
  Alert,
} from '@mui/material'
import { FlightTakeoff } from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { flightApi } from '@/api'
import { AirportSearch } from '@/features/flight/AirportSearch'
import { RouteMap } from '@/widgets/map/RouteMap'
import type { Airport, FlightCreate, Network, Simulator } from '@/entities/types'

const SIMULATORS: Simulator[] = ['MSFS2020', 'MSFS2024', 'XP12', 'P3D', 'FSX']
const NETWORKS: Network[] = ['VATSIM', 'IVAO', 'POSCON', 'Offline']

export function CreateFlightPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [departure, setDeparture] = useState<Airport | null>(null)
  const [arrival, setArrival] = useState<Airport | null>(null)
  const [form, setForm] = useState({
    flight_number: '',
    aircraft_type: '',
    aircraft_registration: '',
    simulator: 'MSFS2020' as Simulator,
    network: 'VATSIM' as Network,
    departure_time_zulu: '',
  })

  const mutation = useMutation({
    mutationFn: flightApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flights'] })
      queryClient.invalidateQueries({ queryKey: ['pilot'] })
      navigate('/flights')
    },
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!departure || !arrival) return
    const payload: FlightCreate = {
      ...form,
      departure_airport_iata: departure.iata,
      arrival_airport_iata: arrival.iata,
      departure_time_zulu: form.departure_time_zulu || undefined,
    }
    mutation.mutate(payload)
  }

  const errorMsg = (() => {
    const err = mutation.error as any
    return err?.response?.data?.detail ?? null
  })()

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>New Flight</Typography>
        <Typography variant="body2" color="text.secondary">Plan and log your flight</Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Form */}
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              {errorMsg && (
                <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>
              )}

              <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField
                  label="Flight Number"
                  value={form.flight_number}
                  onChange={set('flight_number')}
                  required
                  inputProps={{ style: { textTransform: 'uppercase' } }}
                  helperText="e.g. VA001"
                  fullWidth
                />

                <AirportSearch
                  label="Departure Airport"
                  value={departure}
                  onChange={setDeparture}
                  placeholder="EDDF, Frankfurt…"
                />

                <AirportSearch
                  label="Arrival Airport"
                  value={arrival}
                  onChange={setArrival}
                  placeholder="EGLL, London…"
                />

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      label="Aircraft Type"
                      value={form.aircraft_type}
                      onChange={set('aircraft_type')}
                      required
                      fullWidth
                      helperText="e.g. A320"
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Registration"
                      value={form.aircraft_registration}
                      onChange={set('aircraft_registration')}
                      required
                      fullWidth
                      inputProps={{ style: { textTransform: 'uppercase' } }}
                      helperText="e.g. D-AIZB"
                    />
                  </Grid>
                </Grid>

                <TextField
                  select
                  label="Simulator"
                  value={form.simulator}
                  onChange={set('simulator')}
                  fullWidth
                >
                  {SIMULATORS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  label="Network"
                  value={form.network}
                  onChange={set('network')}
                  fullWidth
                >
                  {NETWORKS.map((n) => (
                    <MenuItem key={n} value={n}>{n}</MenuItem>
                  ))}
                </TextField>

                <TextField
                  label="Departure Time (Zulu)"
                  type="datetime-local"
                  value={form.departure_time_zulu}
                  onChange={set('departure_time_zulu')}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={<FlightTakeoff />}
                  disabled={mutation.isPending || !departure || !arrival}
                  sx={{ py: 1.3 }}
                >
                  {mutation.isPending ? 'Creating…' : 'Create Flight'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Map */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: { xs: 320, md: '100%' }, minHeight: 400 }}>
            <Box sx={{ height: '100%', p: 1 }}>
              {departure || arrival ? (
                <RouteMap departure={departure} arrival={arrival} />
              ) : (
                <Box
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'text.secondary',
                    gap: 1,
                  }}
                >
                  <FlightTakeoff sx={{ fontSize: 48, opacity: 0.2 }} />
                  <Typography variant="body2" color="text.secondary">
                    Select airports to see the route
                  </Typography>
                </Box>
              )}
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

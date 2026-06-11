import { useState } from 'react'
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  Skeleton,
  Divider,
} from '@mui/material'
import {
  FlightTakeoff,
  FlightLand,
  CheckCircle,
  Timer,
  LocalGasStation,
  TrendingDown,
  ArrowBack,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { flightApi } from '@/api'
import { useAuthStore } from '@/shared/store/auth'
import { RouteMap } from '@/widgets/map/RouteMap'
import { CompleteFlightDialog } from '@/features/flight/CompleteFlightDialog'
import type { FlightStatus } from '@/entities/types'
import { format, parseISO } from 'date-fns'

const STATUS_COLORS: Record<FlightStatus, string> = {
  planned: '#6366F1',
  in_progress: '#F59E0B',
  completed: '#10B981',
  cancelled: '#EF4444',
}

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        py: 1.2,
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        '&:last-child': { borderBottom: 'none' },
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} sx={{ fontFamily: '"JetBrains Mono", monospace' }}>
        {value}
      </Typography>
    </Box>
  )
}

export function FlightDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { role } = useAuthStore()
  const [completeOpen, setCompleteOpen] = useState(false)

  const { data: flight, isLoading } = useQuery({
    queryKey: ['flight', id],
    queryFn: () => flightApi.get(id!),
    enabled: !!id,
  })

  const canComplete =
    role === 'pilot' &&
    flight?.status &&
    ['planned', 'in_progress'].includes(flight.status)

  const formatDate = (iso?: string) => {
    if (!iso) return '—'
    try { return format(parseISO(iso), 'dd MMM yyyy HH:mm') + 'Z' } catch { return iso }
  }

  if (isLoading) {
    return (
      <Box sx={{ p: 4 }}>
        <Skeleton width={300} height={48} sx={{ mb: 3 }} />
        <Skeleton height={400} />
      </Box>
    )
  }

  if (!flight) return null

  const statusColor = STATUS_COLORS[flight.status] ?? '#6B7280'

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ color: 'text.secondary' }}
        >
          Back
        </Button>

        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h4" fontWeight={700} sx={{ fontFamily: '"JetBrains Mono", monospace' }}>
              {flight.flight_number}
            </Typography>
            <Chip
              label={flight.status}
              sx={{
                bgcolor: `${statusColor}22`,
                color: statusColor,
                border: `1px solid ${statusColor}44`,
                fontFamily: '"JetBrains Mono", monospace',
                fontWeight: 600,
              }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {flight.aircraft_type} · {flight.aircraft_registration} · {flight.simulator} · {flight.network}
          </Typography>
        </Box>

        {canComplete && (
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircle />}
            onClick={() => setCompleteOpen(true)}
          >
            Complete Flight
          </Button>
        )}
      </Box>

      <Grid container spacing={3}>
        {/* Left — details */}
        <Grid item xs={12} md={5}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Route card */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                  }}
                >
                  {/* Departure */}
                  <Box sx={{ textAlign: 'center' }}>
                    <FlightTakeoff sx={{ color: 'primary.main', mb: 0.5 }} />
                    <Typography variant="h3" fontWeight={800} sx={{ fontFamily: 'monospace', lineHeight: 1 }}>
                      {flight.departure_airport?.iata}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, maxWidth: 120 }}>
                      {flight.departure_airport?.name}
                    </Typography>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                      {formatDate(flight.departure_time_zulu)}
                    </Typography>
                  </Box>

                  {/* Duration */}
                  <Box sx={{ textAlign: 'center', flex: 1 }}>
                    <Divider sx={{ borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.15)' }} />
                    {flight.flight_time_minutes && (
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        {Math.floor(flight.flight_time_minutes / 60)}h{flight.flight_time_minutes % 60}m
                      </Typography>
                    )}
                  </Box>

                  {/* Arrival */}
                  <Box sx={{ textAlign: 'center' }}>
                    <FlightLand sx={{ color: 'success.main', mb: 0.5 }} />
                    <Typography variant="h3" fontWeight={800} sx={{ fontFamily: 'monospace', lineHeight: 1 }}>
                      {flight.arrival_airport?.iata}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, maxWidth: 120 }}>
                      {flight.arrival_airport?.name}
                    </Typography>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                      {formatDate(flight.arrival_time_zulu)}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Stats card */}
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="overline" sx={{ mb: 1.5, display: 'block' }}>
                  Flight Data
                </Typography>

                {flight.distance_nm && (
                  <InfoRow label="Distance" value={`${Math.round(flight.distance_nm)} nm`} />
                )}
                {flight.fuel_used_kg && (
                  <InfoRow label="Fuel Used" value={`${Math.round(flight.fuel_used_kg)} kg`} />
                )}
                {flight.landing_rate && (
                  <InfoRow label="Landing Rate" value={`${Math.round(flight.landing_rate)} fpm`} />
                )}
                <InfoRow label="Simulator" value={flight.simulator} />
                <InfoRow label="Network" value={flight.network} />
                {flight.pilot_callsign && (
                  <InfoRow label="Pilot" value={flight.pilot_callsign} />
                )}
                {flight.airline?.name && (
                  <InfoRow label="Airline" value={flight.airline.name} />
                )}
              </CardContent>
            </Card>
          </Box>
        </Grid>

        {/* Right — map */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: { xs: 320, md: 500 } }}>
            <Box sx={{ height: '100%', p: 1 }}>
              <RouteMap
                departure={flight.departure_airport ?? null}
                arrival={flight.arrival_airport ?? null}
              />
            </Box>
          </Card>
        </Grid>
      </Grid>

      {flight && (
        <CompleteFlightDialog
          flight={flight}
          open={completeOpen}
          onClose={() => setCompleteOpen(false)}
        />
      )}
    </Box>
  )
}

import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Skeleton,
  Avatar,
  Divider,
} from '@mui/material'
import {
  FlightTakeoff,
  Timer,
  TrendingDown,
  Star,
  WorkspacePremium,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { pilotApi } from '@/api'
import { FlightRow } from '@/widgets/flight/FlightRow'
import type { PilotProfile, PilotStatistics } from '@/entities/types'

const RANK_COLORS: Record<string, string> = {
  Student: '#6B7280',
  'Second Officer': '#3B82F6',
  'First Officer': '#8B5CF6',
  Captain: '#F59E0B',
  'Senior Captain': '#EF4444',
}

function StatCard({
  label,
  value,
  icon,
  unit,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  unit?: string
}) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Box sx={{ color: 'primary.main', display: 'flex' }}>{icon}</Box>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {label}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
          <Typography variant="h4" fontWeight={700} sx={{ fontFamily: '"JetBrains Mono", monospace' }}>
            {value}
          </Typography>
          {unit && (
            <Typography variant="body2" color="text.secondary">
              {unit}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}

export function PilotDashboard() {
  const { data: pilot, isLoading: pilotLoading } = useQuery<PilotProfile>({
    queryKey: ['pilot', 'me'],
    queryFn: pilotApi.me,
  })

  const { data: stats, isLoading: statsLoading } = useQuery<PilotStatistics>({
    queryKey: ['pilot', 'stats'],
    queryFn: pilotApi.myStatistics,
  })

  const { data: flightsData } = useQuery({
    queryKey: ['pilot', 'flights', 'recent'],
    queryFn: () => pilotApi.myFlights(0, 5, 'completed'),
  })

  const rankColor = pilot?.rank ? RANK_COLORS[pilot.rank] ?? '#6B7280' : '#6B7280'

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        {pilotLoading ? (
          <Skeleton width={300} height={48} />
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Avatar
              sx={{
                width: 56,
                height: 56,
                bgcolor: rankColor,
                fontSize: '1.2rem',
                fontWeight: 700,
                fontFamily: '"JetBrains Mono", monospace',
              }}
            >
              {pilot?.callsign?.slice(0, 2)}
            </Avatar>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Typography variant="h4" fontWeight={700}>
                  {pilot?.callsign}
                </Typography>
                <Chip
                  label={pilot?.rank}
                  size="small"
                  icon={<WorkspacePremium sx={{ fontSize: '0.9rem !important' }} />}
                  sx={{
                    bgcolor: `${rankColor}22`,
                    color: rankColor,
                    borderColor: `${rankColor}44`,
                    border: '1px solid',
                    fontWeight: 600,
                  }}
                />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {pilot?.first_name} {pilot?.last_name}
                {pilot?.airline && ` · ${pilot.airline.name}`}
              </Typography>
            </Box>
          </Box>
        )}
      </Box>

      {/* Stats grid */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total Flights"
            value={statsLoading ? '—' : stats?.total_flights ?? 0}
            icon={<FlightTakeoff fontSize="small" />}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total Hours"
            value={statsLoading ? '—' : (stats?.total_hours ?? 0).toFixed(1)}
            unit="h"
            icon={<Timer fontSize="small" />}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Avg Flight"
            value={statsLoading ? '—' : Math.round(stats?.avg_flight_time_minutes ?? 0)}
            unit="min"
            icon={<Timer fontSize="small" />}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Avg Landing"
            value={
              statsLoading
                ? '—'
                : stats?.avg_landing_rate
                ? Math.round(stats.avg_landing_rate)
                : 'N/A'
            }
            unit={stats?.avg_landing_rate ? 'fpm' : ''}
            icon={<TrendingDown fontSize="small" />}
          />
        </Grid>
      </Grid>

      {/* Favorite routes */}
      {(stats?.favorite_departure_airport || stats?.favorite_arrival_airport) && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Star sx={{ color: 'warning.main', fontSize: 18 }} />
              <Typography variant="overline">Favorite Routes</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 3 }}>
              {stats.favorite_departure_airport && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Departure</Typography>
                  <Typography variant="h5" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                    {stats.favorite_departure_airport}
                  </Typography>
                </Box>
              )}
              {stats.favorite_arrival_airport && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Arrival</Typography>
                  <Typography variant="h5" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                    {stats.favorite_arrival_airport}
                  </Typography>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Recent flights */}
      <Card>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <Typography variant="h6" fontWeight={600} fontSize="0.95rem">
              Recent Flights
            </Typography>
          </Box>
          {!flightsData?.items?.length ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary" variant="body2">No completed flights yet</Typography>
            </Box>
          ) : (
            flightsData.items.map((flight, i) => (
              <Box key={flight.id}>
                <FlightRow flight={flight} />
                {i < flightsData.items.length - 1 && (
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.04)' }} />
                )}
              </Box>
            ))
          )}
        </CardContent>
      </Card>
    </Box>
  )
}

import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Chip,
  Avatar,
  Divider,
} from '@mui/material'
import { People, FlightTakeoff, Timer, TrendingDown, Route } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { airlineApi, authApi } from '@/api'
import type { AirlineAdminProfile } from '@/entities/types'

function StatCard({ label, value, unit, icon }: { label: string; value: string | number; unit?: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Box sx={{ color: 'secondary.main', display: 'flex' }}>{icon}</Box>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {label}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
          <Typography variant="h4" fontWeight={700} sx={{ fontFamily: '"JetBrains Mono", monospace' }}>
            {value}
          </Typography>
          {unit && <Typography variant="body2" color="text.secondary">{unit}</Typography>}
        </Box>
      </CardContent>
    </Card>
  )
}

export function AdminDashboardPage() {
  const { data: me } = useQuery({ queryKey: ['me'], queryFn: authApi.me })
  const profile = me?.profile as AirlineAdminProfile | undefined
  const airlineId = profile?.airline?.id

  const { data: stats } = useQuery({
    queryKey: ['airline', airlineId, 'stats'],
    queryFn: () => airlineApi.getStatistics(airlineId!),
    enabled: !!airlineId,
  })

  const { data: pilotsData } = useQuery({
    queryKey: ['airline', airlineId, 'pilots'],
    queryFn: () => airlineApi.getPilots(airlineId!, 0, 10),
    enabled: !!airlineId,
  })

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={700}>{profile?.airline?.name ?? 'Airline'}</Typography>
        <Typography variant="body2" color="text.secondary">
          {profile?.position} · Airline Administration
        </Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={3}>
          <StatCard label="Pilots" value={stats?.total_pilots ?? 0} icon={<People fontSize="small" />} />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard label="Flights" value={stats?.total_flights ?? 0} icon={<FlightTakeoff fontSize="small" />} />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Total Hours"
            value={(stats?.total_hours ?? 0).toFixed(0)}
            unit="h"
            icon={<Timer fontSize="small" />}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            label="Avg Landing"
            value={stats?.avg_landing_rate ? Math.round(stats.avg_landing_rate) : 'N/A'}
            unit={stats?.avg_landing_rate ? 'fpm' : ''}
            icon={<TrendingDown fontSize="small" />}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Pilots */}
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent sx={{ p: 0 }}>
              <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <Typography variant="h6" fontWeight={600} fontSize="0.95rem">Pilots</Typography>
              </Box>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Callsign</TableCell>
                    <TableCell>Rank</TableCell>
                    <TableCell align="right">Flights</TableCell>
                    <TableCell align="right">Hours</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pilotsData?.items.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 28, height: 28, fontSize: '0.7rem', bgcolor: 'primary.dark' }}>
                            {p.callsign[0]}
                          </Avatar>
                          <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                            {p.callsign}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip label={p.rank} size="small" sx={{ fontSize: '0.65rem' }} />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>{p.total_flights}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                          {p.total_hours.toFixed(1)}h
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        {/* Popular routes */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 0 }}>
              <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Route sx={{ fontSize: 18, color: 'secondary.main' }} />
                <Typography variant="h6" fontWeight={600} fontSize="0.95rem">Popular Routes</Typography>
              </Box>
              {stats?.popular_routes.map((route, i) => (
                <Box key={i}>
                  <Box sx={{ px: 2.5, py: 1.8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace' }}>
                      {route.departure} → {route.arrival}
                    </Typography>
                    <Chip
                      label={`${route.flights} flights`}
                      size="small"
                      sx={{ fontFamily: 'monospace', fontSize: '0.68rem' }}
                    />
                  </Box>
                  {i < (stats.popular_routes.length - 1) && (
                    <Divider sx={{ borderColor: 'rgba(255,255,255,0.04)' }} />
                  )}
                </Box>
              ))}
              {!stats?.popular_routes.length && (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">No routes yet</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

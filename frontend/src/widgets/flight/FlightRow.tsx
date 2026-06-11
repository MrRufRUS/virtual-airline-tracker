import { Box, Typography, Chip } from '@mui/material'
import { FlightTakeoff, FlightLand, ArrowForward } from '@mui/icons-material'
import { format, parseISO } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import type { Flight, FlightStatus } from '@/entities/types'

const STATUS_COLORS: Record<FlightStatus, string> = {
  planned: '#6366F1',
  in_progress: '#F59E0B',
  completed: '#10B981',
  cancelled: '#EF4444',
}

interface Props {
  flight: Flight
}

export function FlightRow({ flight }: Props) {
  const navigate = useNavigate()
  const statusColor = STATUS_COLORS[flight.status] ?? '#6B7280'

  const formatDate = (iso?: string) => {
    if (!iso) return '—'
    try {
      return format(parseISO(iso), 'dd MMM HH:mm')
    } catch {
      return iso.slice(0, 16)
    }
  }

  return (
    <Box
      onClick={() => navigate(`/flights/${flight.id}`)}
      sx={{
        px: 2.5,
        py: 1.8,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        cursor: 'pointer',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.03)' },
        transition: 'background 0.1s',
      }}
    >
      {/* Flight number */}
      <Typography
        variant="body2"
        fontWeight={700}
        sx={{ fontFamily: '"JetBrains Mono", monospace', width: 80, flexShrink: 0 }}
      >
        {flight.flight_number}
      </Typography>

      {/* Route */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <FlightTakeoff sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.8rem' }}>
            {flight.departure_airport?.iata ?? '???'}
          </Typography>
        </Box>

        <Box sx={{ flex: 1, height: 1, bgcolor: 'rgba(255,255,255,0.12)', mx: 0.5 }} />
        <ArrowForward sx={{ fontSize: 12, color: 'text.secondary' }} />
        <Box sx={{ flex: 1, height: 1, bgcolor: 'rgba(255,255,255,0.12)', mx: 0.5 }} />

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <FlightLand sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.8rem' }}>
            {flight.arrival_airport?.iata ?? '???'}
          </Typography>
        </Box>
      </Box>

      {/* Aircraft */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontFamily: 'monospace', width: 60, textAlign: 'center', display: { xs: 'none', sm: 'block' } }}
      >
        {flight.aircraft_type}
      </Typography>

      {/* Duration */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontFamily: 'monospace', width: 64, textAlign: 'right', display: { xs: 'none', md: 'block' } }}
      >
        {flight.flight_time_minutes ? `${Math.floor(flight.flight_time_minutes / 60)}h${flight.flight_time_minutes % 60}m` : '—'}
      </Typography>

      {/* Date */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ width: 100, textAlign: 'right', display: { xs: 'none', md: 'block' } }}
      >
        {formatDate(flight.departure_time_zulu ?? flight.created_at)}
      </Typography>

      {/* Status */}
      <Chip
        label={flight.status}
        size="small"
        sx={{
          bgcolor: `${statusColor}22`,
          color: statusColor,
          borderColor: `${statusColor}44`,
          border: '1px solid',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '0.65rem',
          height: 22,
          flexShrink: 0,
        }}
      />
    </Box>
  )
}

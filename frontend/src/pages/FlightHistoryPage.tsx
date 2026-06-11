import { useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  Pagination,
  Button,
} from '@mui/material'
import { Add } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { pilotApi } from '@/api'
import { FlightRow } from '@/widgets/flight/FlightRow'

const PAGE_SIZE = 15

export function FlightHistoryPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['flights', 'history', status, page],
    queryFn: () => pilotApi.myFlights((page - 1) * PAGE_SIZE, PAGE_SIZE, status ?? undefined),
  })

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Flight History</Typography>
          <Typography variant="body2" color="text.secondary">
            {data?.total ?? 0} total flights
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/flights/new')}
        >
          New Flight
        </Button>
      </Box>

      {/* Filter */}
      <ToggleButtonGroup
        value={status}
        exclusive
        onChange={(_, v) => { setStatus(v); setPage(1) }}
        size="small"
        sx={{ mb: 3 }}
      >
        {[null, 'planned', 'completed', 'cancelled'].map((s) => (
          <ToggleButton
            key={String(s)}
            value={s as string}
            sx={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.72rem',
              px: 2,
              textTransform: 'none',
            }}
          >
            {s ?? 'All'}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Card>
        <CardContent sx={{ p: 0 }}>
          {isLoading ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">Loading…</Typography>
            </Box>
          ) : !data?.items?.length ? (
            <Box sx={{ p: 6, textAlign: 'center' }}>
              <Typography color="text.secondary">No flights found</Typography>
            </Box>
          ) : (
            data.items.map((flight, i) => (
              <Box key={flight.id}>
                <FlightRow flight={flight} />
                {i < data.items.length - 1 && (
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.04)' }} />
                )}
              </Box>
            ))
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, p) => setPage(p)}
            color="primary"
          />
        </Box>
      )}
    </Box>
  )
}

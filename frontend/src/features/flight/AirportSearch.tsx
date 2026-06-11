import { useState, useCallback, useRef } from 'react'
import {
  Box,
  TextField,
  Paper,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  CircularProgress,
} from '@mui/material'
import { FlightTakeoff } from '@mui/icons-material'
import { airportApi } from '@/api'
import type { Airport } from '@/entities/types'

interface Props {
  label: string
  value: Airport | null
  onChange: (airport: Airport | null) => void
  placeholder?: string
}

export function AirportSearch({ label, value, onChange, placeholder }: Props) {
  const [query, setQuery] = useState(value?.iata ?? '')
  const [results, setResults] = useState<Airport[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const menuClickRef = useRef(false)

  const search = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (q.length < 2) {
      setResults([])
      setOpen(false)
      return
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const data = await airportApi.search(q, 8)
        setResults(data)
        setOpen(true)
      } finally {
        setLoading(false)
      }
    }, 300)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value
    setQuery(q)
    if (value) onChange(null)
    search(q)
  }

  const handleSelect = (airport: Airport) => {
    onChange(airport)
    setQuery(airport.iata)
    setOpen(false)
    setResults([])
  }

  return (
    <Box sx={{ position: 'relative' }}>
      <TextField
        label={label}
        value={query}
        onChange={handleChange}
        onBlur={() => {
          if (!menuClickRef.current) {
            setOpen(false)
          }
          menuClickRef.current = false
        }}
        placeholder={placeholder ?? 'IATA or city'}
        fullWidth
        InputProps={{
          endAdornment: loading ? <CircularProgress size={16} /> : undefined,
        }}
        sx={{
          '& .MuiOutlinedInput-root': {
            fontFamily: value ? '"JetBrains Mono", monospace' : 'inherit',
            fontWeight: value ? 700 : 400,
          },
        }}
      />

      {open && results.length > 0 && (
        <Paper
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            mt: 0.5,
            maxHeight: 280,
            overflow: 'auto',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          elevation={8}
          onMouseDown={() => (menuClickRef.current = true)}
        >
          <List dense disablePadding>
            {results.map((airport) => (
              <ListItemButton
                key={airport.id}
                onClick={() => handleSelect(airport)}
                sx={{ py: 1.2 }}
              >
                <Box sx={{ mr: 1.5, color: 'primary.main', display: 'flex' }}>
                  <FlightTakeoff fontSize="small" />
                </Box>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{ fontFamily: '"JetBrains Mono", monospace', minWidth: 40 }}
                      >
                        {airport.iata}
                      </Typography>
                      <Typography variant="body2" noWrap>
                        {airport.name}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Typography variant="caption" color="text.secondary">
                      {[airport.city, airport.country].filter(Boolean).join(', ')}
                    </Typography>
                  }
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  )
}
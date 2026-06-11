import { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Alert,
  Typography,
  Box,
} from '@mui/material'
import { AdminPanelSettings } from '@mui/icons-material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { airlineApi } from '@/api'
import type { Airline } from '@/entities/types'

interface Props {
  airline: Airline | null
  open: boolean
  onClose: () => void
}

export function AssignAdminDialog({ airline, open, onClose }: Props) {
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [position, setPosition] = useState('')

  const mutation = useMutation({
    mutationFn: () => airlineApi.assignAdmin(airline!.id, email, position),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['airlines'] })
      setEmail('')
      setPosition('')
      onClose()
    },
  })

  const errorMsg = (mutation.error as any)?.response?.data?.detail ?? null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <AdminPanelSettings sx={{ color: 'primary.main' }} />
        Assign Admin
      </DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
        {airline && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'rgba(59,130,246,0.08)',
              border: '1px solid rgba(59,130,246,0.2)',
            }}
          >
            <Typography variant="body2" fontWeight={600}>{airline.name}</Typography>
            {airline.iata && (
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                {airline.iata}
              </Typography>
            )}
          </Box>
        )}

        {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

        <TextField
          label="User Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          fullWidth
          helperText="The user must already be registered"
        />

        <TextField
          label="Position / Title"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          required
          fullWidth
          helperText='e.g. "Chief Operations Officer"'
        />
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !email || !position}
          startIcon={<AdminPanelSettings />}
        >
          {mutation.isPending ? 'Assigning…' : 'Assign Admin'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

import { useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Switch,
  FormControlLabel,
  Alert,
  Grid,
  IconButton,
  Tooltip,
} from '@mui/material'
import { Add, Business, PersonAdd, Delete } from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { airlineApi } from '@/api'
import { AssignAdminDialog } from '@/features/admin/AssignAdminDialog'
import type { Airline } from '@/entities/types'

function CreateAirlineDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', alias: '', iata: '', country: '', active: true })

  const mutation = useMutation({
    mutationFn: airlineApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['airlines'] })
      onClose()
      setForm({ name: '', alias: '', iata: '', country: '', active: true })
    },
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }))

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Create Airline</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
        {mutation.isError && (
          <Alert severity="error">
            {(mutation.error as any)?.response?.data?.detail ?? 'Error'}
          </Alert>
        )}
        <TextField label="Airline Name" value={form.name} onChange={set('name')} required fullWidth />
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <TextField label="IATA Code" value={form.iata} onChange={set('iata')} fullWidth inputProps={{ maxLength: 3 }} />
          </Grid>
          <Grid item xs={6}>
            <TextField label="Alias" value={form.alias} onChange={set('alias')} fullWidth />
          </Grid>
        </Grid>
        <TextField label="Country" value={form.country} onChange={set('country')} fullWidth />
        <FormControlLabel
          control={<Switch checked={form.active} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} />}
          label="Active"
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => mutation.mutate(form)}
          disabled={mutation.isPending || !form.name}
        >
          Create
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function SystemAdminPage() {
  const qc = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [assignTarget, setAssignTarget] = useState<Airline | null>(null)

  const { data: airlines, isLoading } = useQuery<Airline[]>({
    queryKey: ['airlines'],
    queryFn: () => airlineApi.list(),
  })

  const deleteMutation = useMutation({
    mutationFn: airlineApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['airlines'] }),
  })

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>System Administration</Typography>
          <Typography variant="body2" color="text.secondary">
            {airlines?.length ?? 0} airlines registered
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateOpen(true)}
        >
          New Airline
        </Button>
      </Box>

      <Card>
        <CardContent sx={{ p: 0 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Airline</TableCell>
                <TableCell>IATA</TableCell>
                <TableCell>Country</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Loading…</Typography>
                  </TableCell>
                </TableRow>
              ) : !airlines?.length ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <Business sx={{ fontSize: 40, opacity: 0.2 }} />
                      <Typography variant="body2" color="text.secondary">No airlines yet</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                airlines.map((airline) => (
                  <TableRow key={airline.id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{airline.name}</Typography>
                        {airline.alias && (
                          <Typography variant="caption" color="text.secondary">{airline.alias}</Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                        {airline.iata ?? '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">{airline.country ?? '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={airline.active ? 'Active' : 'Inactive'}
                        size="small"
                        color={airline.active ? 'success' : 'default'}
                        sx={{ fontSize: '0.68rem' }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                        <Tooltip title="Assign Admin">
                          <IconButton
                            size="small"
                            onClick={() => setAssignTarget(airline)}
                            sx={{ color: 'primary.main' }}
                          >
                            <PersonAdd fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Airline">
                          <IconButton
                            size="small"
                            onClick={() => {
                              if (confirm(`Delete "${airline.name}"?`)) {
                                deleteMutation.mutate(airline.id)
                              }
                            }}
                            sx={{ color: 'error.main' }}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CreateAirlineDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <AssignAdminDialog
        airline={assignTarget}
        open={!!assignTarget}
        onClose={() => setAssignTarget(null)}
      />
    </Box>
  )
}

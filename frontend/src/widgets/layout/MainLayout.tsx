import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  Divider,
  Tooltip,
  IconButton,
} from '@mui/material'
import {
  FlightTakeoff,
  Dashboard,
  History,
  AddCircleOutline,
  People,
  Business,
  AdminPanelSettings,
  Logout,
  FlightLand,
} from '@mui/icons-material'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/shared/store/auth'
import { useQuery } from '@tanstack/react-query'
import { authApi } from '@/api'

const DRAWER_WIDTH = 240

export function MainLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout, role, setUser } = useAuthStore()

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    onSuccess: setUser,
  } as any)

  const pilot = role === 'pilot' ? (me?.profile as any) : null
  const displayName = pilot
    ? `${pilot.callsign}`
    : me?.user?.email?.split('@')[0] ?? 'User'

  const navItems = [
    { label: 'Dashboard', icon: <Dashboard />, path: '/dashboard', roles: ['pilot', 'airline_admin', 'system_admin'] },
    { label: 'My Flights', icon: <History />, path: '/flights', roles: ['pilot'] },
    { label: 'New Flight', icon: <AddCircleOutline />, path: '/flights/new', roles: ['pilot'] },
    { label: 'Airline Admin', icon: <People />, path: '/admin', roles: ['airline_admin'] },
    { label: 'System Admin', icon: <AdminPanelSettings />, path: '/system', roles: ['system_admin'] },
  ].filter((item) => !role || item.roles.includes(role))

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            bgcolor: 'background.paper',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {/* Logo */}
        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FlightTakeoff sx={{ fontSize: 20, color: 'white' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.2 }}>
              VAT Tracker
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
              Virtual Airline
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

        {/* Nav */}
        <List sx={{ px: 1.5, py: 2, flex: 1 }}>
          {navItems.map((item) => {
            const active = location.pathname === item.path
            return (
              <ListItemButton
                key={item.path}
                onClick={() => navigate(item.path)}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                  bgcolor: active ? 'rgba(59,130,246,0.12)' : 'transparent',
                  color: active ? 'primary.light' : 'text.secondary',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', color: 'text.primary' },
                  transition: 'all 0.15s',
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: active ? 'primary.light' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: active ? 600 : 400 }}
                />
              </ListItemButton>
            )
          })}
        </List>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

        {/* User info */}
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.dark', fontSize: '0.8rem' }}>
            {displayName[0]?.toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.82rem' }} noWrap>
              {displayName}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', fontFamily: 'monospace' }}>
              {role}
            </Typography>
          </Box>
          <Tooltip title="Logout">
            <IconButton size="small" onClick={logout} sx={{ color: 'text.secondary' }}>
              <Logout fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Drawer>

      {/* Main content */}
      <Box component="main" sx={{ flex: 1, overflow: 'auto', bgcolor: 'background.default' }}>
        <Outlet />
      </Box>
    </Box>
  )
}

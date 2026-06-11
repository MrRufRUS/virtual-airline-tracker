import { useAuthStore } from '@/shared/store/auth'
import { PilotDashboard } from '@/features/pilot/PilotDashboard'
import { AdminDashboardPage } from './AdminDashboardPage'
import { SystemAdminPage } from './SystemAdminPage'

export function DashboardPage() {
  const { role } = useAuthStore()

  if (role === 'pilot') return <PilotDashboard />
  if (role === 'airline_admin') return <AdminDashboardPage />
  if (role === 'system_admin') return <SystemAdminPage />
  return null
}

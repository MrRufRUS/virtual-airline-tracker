import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard, GuestGuard } from './guards'
import { MainLayout } from '@/widgets/layout/MainLayout'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { FlightHistoryPage } from '@/pages/FlightHistoryPage'
import { CreateFlightPage } from '@/pages/CreateFlightPage'
import { FlightDetailPage } from '@/pages/FlightDetailPage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { SystemAdminPage } from '@/pages/SystemAdminPage'

export const router = createBrowserRouter([
  {
    element: <GuestGuard />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          {
            element: <AuthGuard allowedRoles={['pilot']} />,
            children: [
              { path: '/flights', element: <FlightHistoryPage /> },
              { path: '/flights/new', element: <CreateFlightPage /> },
              { path: '/flights/:id', element: <FlightDetailPage /> },
            ],
          },
          {
            element: <AuthGuard allowedRoles={['airline_admin']} />,
            children: [{ path: '/admin', element: <AdminDashboardPage /> }],
          },
          {
            element: <AuthGuard allowedRoles={['system_admin']} />,
            children: [{ path: '/system', element: <SystemAdminPage /> }],
          },
        ],
      },
    ],
  },
  { path: '/', element: <GuestGuard /> },
  { path: '*', element: <LoginPage /> },
])

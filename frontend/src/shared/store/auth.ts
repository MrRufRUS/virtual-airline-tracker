import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MeResponse, UserRole } from '@/entities/types'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: MeResponse | null
  role: UserRole | null
  isAuthenticated: boolean

  setTokens: (access: string, refresh: string) => void
  setUser: (me: MeResponse) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      role: null,
      isAuthenticated: false,

      setTokens: (access, refresh) =>
        set({ accessToken: access, refreshToken: refresh, isAuthenticated: true }),

      setUser: (me) =>
        set({ user: me, role: me.user.role }),

      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          role: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'vat-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

import axios, { type AxiosInstance } from 'axios'
import { useAuthStore } from '@/shared/store/auth'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
})

// Attach access token to every request
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Refresh on 401
let refreshing = false
let refreshQueue: Array<(token: string) => void> = []

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error)
    }
    original._retry = true

    if (refreshing) {
      return new Promise((resolve) => {
        refreshQueue.push((token) => {
          original.headers.Authorization = `Bearer ${token}`
          resolve(apiClient(original))
        })
      })
    }

    refreshing = true
    try {
      const refreshToken = useAuthStore.getState().refreshToken
      const res = await axios.post(`${BASE_URL}/api/auth/refresh`, {
        refresh_token: refreshToken,
      })
      const { access_token, refresh_token } = res.data
      useAuthStore.getState().setTokens(access_token, refresh_token)
      refreshQueue.forEach((cb) => cb(access_token))
      refreshQueue = []
      original.headers.Authorization = `Bearer ${access_token}`
      return apiClient(original)
    } catch {
      useAuthStore.getState().logout()
      return Promise.reject(error)
    } finally {
      refreshing = false
    }
  }
)

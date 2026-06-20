import { create } from 'zustand'
import type { User } from '@/lib/types'

interface AuthState {
  user: User | null
  isLoading: boolean
  // Actions
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  fetchMe: () => Promise<void>
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,

  /**
   * Authenticate the user. On success, stores user in state.
   * The auth_token cookie is set server-side via the login API route.
   */
  login: async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || 'Login gagal')
    set({ user: data.data.user, isLoading: false })
  },

  /**
   * Logout the user. Clears the auth cookie server-side.
   */
  logout: async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    set({ user: null, isLoading: false })
  },

  /**
   * Fetch the current user from the server session.
   * Called once on app mount via <Providers>.
   */
  fetchMe: async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        set({ user: data.data, isLoading: false })
      } else {
        set({ user: null, isLoading: false })
      }
    } catch {
      set({ user: null, isLoading: false })
    }
  },

  clearAuth: () => set({ user: null, isLoading: false }),
}))

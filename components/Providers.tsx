'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'

/**
 * Client-side providers wrapper.
 * Fetches the current user on app mount to restore auth state from cookie.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const fetchMe = useAuthStore((state) => state.fetchMe)

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  return <>{children}</>
}

import { create } from 'zustand'
import { apiClient } from '@/lib/apiClient'
import type { DailyReport, NotificationSummary, StockPrediction } from '@/lib/types'

interface NotificationState {
  dailyReport: DailyReport | null
  criticalStock: StockPrediction[]
  isLoading: boolean
  isOpen: boolean
  fetchSummary: (date?: string) => Promise<NotificationSummary | null>
  setOpen: (open: boolean) => void
  unreadCount: () => number
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  dailyReport: null,
  criticalStock: [],
  isLoading: false,
  isOpen: false,

  fetchSummary: async (date?: string) => {
    set({ isLoading: true })
    try {
      const query = date ? `?date=${date}` : ''
      const res = await apiClient.get<NotificationSummary>(`/notifications/summary${query}`)
      set({
        dailyReport: res.data.dailyReport,
        criticalStock: res.data.criticalStock,
      })
      return res.data
    } catch {
      return null
    } finally {
      set({ isLoading: false })
    }
  },

  setOpen: (open: boolean) => set({ isOpen: open }),

  unreadCount: () => get().criticalStock.length,
}))

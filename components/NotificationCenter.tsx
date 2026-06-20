'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/stores/authStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { useToastStore } from '@/stores/toastStore'

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

function popupKey(): string {
  return `notifications_popup_${todayStr()}`
}

export function NotificationCenter() {
  const { user } = useAuthStore()
  const { showToast } = useToastStore()
  const {
    dailyReport,
    criticalStock,
    isLoading,
    isOpen,
    fetchSummary,
    setOpen,
    unreadCount,
  } = useNotificationStore()

  const popupShownRef = useRef(false)
  const isOwner = user?.role === 'owner'

  useEffect(() => {
    if (!isOwner) return

    const alreadyShown = sessionStorage.getItem(popupKey())

    fetchSummary(todayStr()).then((data) => {
      if (!data || popupShownRef.current || alreadyShown) return

      popupShownRef.current = true
      sessionStorage.setItem(popupKey(), '1')

      const { dailyReport: report, criticalStock: critical } = data

      if (report.totalTransactions > 0) {
        showToast(
          `Laporan hari ini: Omset ${formatRupiah(report.totalOmset)}, ${report.totalTransactions} transaksi`,
          'info'
        )
      }

      if (critical.length > 0) {
        showToast(
          `${critical.length} produk stok kritis — periksa notifikasi untuk detail`,
          'warning'
        )
      }
    })
  }, [isOwner, fetchSummary, showToast])

  if (!isOwner) return null

  const badgeCount = unreadCount()

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !isOpen
          setOpen(next)
          if (next) fetchSummary(todayStr())
        }}
        className="relative flex items-center gap-2 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-xl text-lg font-semibold transition"
        aria-label="Notifikasi"
        aria-expanded={isOpen ? 'true' : 'false'}
      >
        <span className="hidden sm:inline">Notifikasi</span>
        {badgeCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-sm font-bold min-w-[1.5rem] h-6 px-1 rounded-full flex items-center justify-center">
            {badgeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className="absolute right-0 top-full mt-2 z-50 w-[min(100vw-2rem,24rem)] bg-white text-gray-900 rounded-2xl shadow-2xl border-2 border-gray-200 overflow-hidden"
          >
            <div className="bg-gray-900 text-white px-5 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">🔔 Notifikasi</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-2xl opacity-80 hover:opacity-100"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            {isLoading ? (
              <div className="p-6 space-y-3">
                <div className="bg-gray-200 animate-pulse rounded-xl h-20" />
                <div className="bg-gray-200 animate-pulse rounded-xl h-16" />
              </div>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto">
                <section className="p-5 border-b border-gray-100">
                  <h3 className="text-lg font-bold text-gray-800 mb-3">📊 Laporan Hari Ini</h3>
                  {dailyReport ? (
                    <div className="space-y-2 text-base">
                      <p>
                        <span className="text-gray-600">Omset:</span>{' '}
                        <span className="font-bold text-blue-700">
                          {formatRupiah(dailyReport.totalOmset)}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-600">Profit:</span>{' '}
                        <span className="font-bold text-green-700">
                          {formatRupiah(dailyReport.totalProfit)}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-600">Transaksi:</span>{' '}
                        <span className="font-bold">{dailyReport.totalTransactions}</span>
                      </p>
                      <Link
                        href="/analytics"
                        onClick={() => setOpen(false)}
                        className="text-blue-600 font-medium hover:underline text-sm"
                      >
                        Lihat detail analitik →
                      </Link>
                    </div>
                  ) : (
                    <p className="text-gray-500">Belum ada data laporan.</p>
                  )}
                </section>

                <section className="p-5">
                  <h3 className="text-lg font-bold text-gray-800 mb-3">⚠️ Stok Kritis</h3>
                  {criticalStock.length === 0 ? (
                    <p className="text-green-700 font-medium">✅ Tidak ada stok kritis.</p>
                  ) : (
                    <ul className="space-y-3">
                      {criticalStock.map((item) => (
                        <li
                          key={item.productId}
                          className="bg-red-50 border border-red-200 rounded-xl px-4 py-3"
                        >
                          <p className="font-semibold text-gray-900">{item.productName}</p>
                          <p className="text-sm text-red-700">
                            Stok: {item.currentStock} · Estimasi {item.estimatedRemainingDays}{' '}
                            hari
                          </p>
                        </li>
                      ))}
                      <Link
                        href="/inventory"
                        onClick={() => setOpen(false)}
                        className="text-blue-600 font-medium hover:underline text-sm"
                      >
                        Kelola inventori →
                      </Link>
                    </ul>
                  )}
                </section>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

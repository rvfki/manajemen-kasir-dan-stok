'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/apiClient'
import { useAuthStore } from '@/stores/authStore'
import { useToastStore } from '@/stores/toastStore'
import type { DailyReport, StockPrediction } from '@/lib/types'

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

export default function AnalyticsPage() {
  const { user } = useAuthStore()
  const { showToast } = useToastStore()
  const router = useRouter()
  const isOwner = user?.role === 'owner'

  const [selectedDate, setSelectedDate] = useState(todayStr())

  const [report, setReport] = useState<DailyReport | null>(null)
  const [isLoadingReport, setIsLoadingReport] = useState(false)

  const [predictions, setPredictions] = useState<StockPrediction[]>([])
  const [isLoadingPredictions, setIsLoadingPredictions] = useState(false)

  // Guard: redirect non-owner once user loads
  useEffect(() => {
    if (user !== null && !isOwner) {
      router.replace('/dashboard?error=access_denied')
    }
  }, [user, isOwner, router])

  // Fetch daily report whenever date changes
  useEffect(() => {
    if (!isOwner) return
    setIsLoadingReport(true)
    setReport(null)
    apiClient
      .get<DailyReport>(`/analytics/daily-report?date=${selectedDate}`)
      .then((res) => setReport(res.data))
      .catch(() => showToast('Gagal memuat laporan harian', 'error'))
      .finally(() => setIsLoadingReport(false))
  }, [selectedDate, isOwner, showToast])

  // Fetch stock predictions once
  useEffect(() => {
    if (!isOwner) return
    setIsLoadingPredictions(true)
    apiClient
      .get<StockPrediction[]>('/analytics/stock-prediction')
      .then((res) => {
        // Sort ascending by estimatedRemainingDays (numbers first, strings last)
        const sorted = [...res.data].sort((a, b) => {
          const aVal =
            typeof a.estimatedRemainingDays === 'number' ? a.estimatedRemainingDays : Infinity
          const bVal =
            typeof b.estimatedRemainingDays === 'number' ? b.estimatedRemainingDays : Infinity
          return aVal - bVal
        })
        setPredictions(sorted)
      })
      .catch(() => showToast('Gagal memuat prediksi stok', 'error'))
      .finally(() => setIsLoadingPredictions(false))
  }, [isOwner, showToast])

  // Render guard while user is still loading
  if (!user) return null

  if (!isOwner) {
    return (
      <div className="p-6 text-center">
        <p className="text-2xl text-gray-500">Halaman ini hanya untuk owner.</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">Analitik</h1>

      {/* ── Date picker ───────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
        <label htmlFor="report-date" className="text-2xl font-semibold text-gray-700">
          Tanggal Laporan:
        </label>
        <input
          id="report-date"
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          max={todayStr()}
          className="text-2xl border-2 border-gray-300 rounded-2xl px-5 py-3 focus:outline-none focus:border-yellow-400 transition"
        />
      </div>

      {/* ── Daily report cards ────────────────────────────────────────────── */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">
          Laporan Harian — <span className="text-yellow-600">{selectedDate}</span>
        </h2>

        {isLoadingReport ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-gray-200 animate-pulse rounded-2xl h-36" />
            ))}
          </div>
        ) : report ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-600 text-white rounded-2xl p-6 shadow-lg">
              <p className="text-xl font-medium opacity-90">Total Omset</p>
              <p className="text-4xl font-bold mt-2">{formatRupiah(report.totalOmset)}</p>
            </div>
            <div className="bg-green-600 text-white rounded-2xl p-6 shadow-lg">
              <p className="text-xl font-medium opacity-90">Total Profit</p>
              <p className="text-4xl font-bold mt-2">{formatRupiah(report.totalProfit)}</p>
            </div>
            <div className="bg-yellow-400 text-black rounded-2xl p-6 shadow-lg">
              <p className="text-xl font-medium opacity-80">Total Transaksi</p>
              <p className="text-4xl font-bold mt-2">{report.totalTransactions}</p>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-8 text-center">
            <p className="text-2xl text-gray-500">Tidak ada data untuk tanggal ini.</p>
          </div>
        )}
      </section>

      {/* ── Stock prediction table ────────────────────────────────────────── */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Prediksi Habis Stok</h2>

        {isLoadingPredictions ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-200 animate-pulse rounded-2xl h-16" />
            ))}
          </div>
        ) : predictions.length === 0 ? (
          <p className="text-xl text-gray-500">Tidak ada data prediksi stok.</p>
        ) : (
          <div className="bg-white border-2 border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800 text-white">
                  <tr>
                    <th className="px-5 py-4 text-left text-xl font-semibold">Produk</th>
                    <th className="px-5 py-4 text-left text-xl font-semibold">Stok</th>
                    <th className="px-5 py-4 text-left text-xl font-semibold">Rata-rata / Hari</th>
                    <th className="px-5 py-4 text-left text-xl font-semibold">Estimasi Sisa</th>
                    <th className="px-5 py-4 text-left text-xl font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {predictions.map((item) => (
                    <tr
                      key={item.productId}
                      className={
                        item.isCritical ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'
                      }
                    >
                      <td className="px-5 py-4 text-xl font-semibold text-gray-900">
                        {item.productName}
                      </td>
                      <td className="px-5 py-4 text-xl text-gray-700">
                        {item.currentStock}
                      </td>
                      <td className="px-5 py-4 text-xl text-gray-700">
                        {item.dailySalesAverage.toFixed(2)}
                      </td>
                      <td className="px-5 py-4 text-xl text-gray-700">
                        {typeof item.estimatedRemainingDays === 'number'
                          ? `${item.estimatedRemainingDays} hari`
                          : item.estimatedRemainingDays}
                      </td>
                      <td className="px-5 py-4">
                        {item.isCritical ? (
                          <span className="inline-flex items-center gap-1 bg-red-500 text-white text-lg font-bold px-3 py-1 rounded-xl">
                            🚨 KRITIS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-green-500 text-white text-lg font-bold px-3 py-1 rounded-xl">
                            ✅ Aman
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/authStore'
import { useToastStore } from '@/stores/toastStore'
import { apiClient } from '@/lib/apiClient'
import type { DailyReport, StockPrediction } from '@/lib/types'

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

// ── Skeleton card ──────────────────────────────────────────────────────────────
function SkeletonCard() {
  return <div className="bg-gray-200 animate-pulse rounded-2xl h-32" />
}

function DashboardContent() {
  const { user } = useAuthStore()
  const { showToast } = useToastStore()
  const searchParams = useSearchParams()
  const isOwner = user?.role === 'owner'

  const [report, setReport] = useState<DailyReport | null>(null)
  const [isLoadingReport, setIsLoadingReport] = useState(false)

  const [criticalStock, setCriticalStock] = useState<StockPrediction[]>([])
  const [isLoadingStock, setIsLoadingStock] = useState(false)

  // Show access_denied toast from redirect
  useEffect(() => {
    if (searchParams.get('error') === 'access_denied') {
      showToast('Akses ditolak. Anda tidak memiliki izin untuk halaman tersebut.', 'error')
    }
  }, [searchParams, showToast])

  // Fetch owner-only data
  useEffect(() => {
    if (!isOwner) return

    setIsLoadingReport(true)
    apiClient
      .get<DailyReport>(`/analytics/daily-report?date=${todayStr()}`)
      .then((res) => setReport(res.data))
      .catch(() => showToast('Gagal memuat laporan harian', 'error'))
      .finally(() => setIsLoadingReport(false))

    setIsLoadingStock(true)
    apiClient
      .get<StockPrediction[]>('/analytics/stock-prediction')
      .then((res) => setCriticalStock(res.data.filter((p) => p.isCritical)))
      .catch(() => showToast('Gagal memuat prediksi stok', 'error'))
      .finally(() => setIsLoadingStock(false))
  }, [isOwner, showToast])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-2xl text-gray-600 mt-2">
          Selamat datang,{' '}
          <span className="font-semibold text-yellow-600">{user?.name ?? '...'}</span>!
        </p>
      </div>

      {/* ── Owner: Daily report ─────────────────────────────────────────── */}
      {isOwner && (
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Laporan Hari Ini</h2>
          {isLoadingReport ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : report ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
                <p className="text-xl text-blue-600 font-medium">Omset</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">
                  {formatRupiah(report.totalOmset)}
                </p>
              </div>
              <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-6">
                <p className="text-xl text-green-600 font-medium">Profit</p>
                <p className="text-3xl font-bold text-green-900 mt-2">
                  {formatRupiah(report.totalProfit)}
                </p>
              </div>
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-6">
                <p className="text-xl text-yellow-600 font-medium">Transaksi</p>
                <p className="text-3xl font-bold text-yellow-900 mt-2">
                  {report.totalTransactions}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xl text-gray-500">Tidak ada data laporan hari ini.</p>
          )}
        </section>
      )}

      {/* ── Owner: Critical stock ───────────────────────────────────────── */}
      {isOwner && (
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Stok Kritis</h2>
          {isLoadingStock ? (
            <div className="space-y-3">
              <div className="bg-gray-200 animate-pulse rounded-2xl h-16" />
              <div className="bg-gray-200 animate-pulse rounded-2xl h-16" />
              <div className="bg-gray-200 animate-pulse rounded-2xl h-16" />
            </div>
          ) : criticalStock.length === 0 ? (
            <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-6">
              <p className="text-xl text-green-700">
                Tidak ada produk dengan stok kritis saat ini
              </p>
            </div>
          ) : (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl overflow-hidden">
              <div className="divide-y divide-red-100">
                {criticalStock.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between px-6 py-4"
                  >
                    <div>
                      <p className="text-xl font-semibold text-gray-900">{item.productName}</p>
                      <p className="text-lg text-gray-600">
                        Stok tersisa:{' '}
                        <span className="font-bold text-red-600">{item.currentStock}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="bg-red-500 text-white text-lg font-bold px-3 py-1 rounded-xl">
                        KRITIS
                      </span>
                      <p className="text-lg text-gray-600 mt-1">
                        Estimasi: {item.estimatedRemainingDays} hari
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ── Quick actions ───────────────────────────────────────────────── */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Aksi Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Link
            href="/pos"
            className="flex items-center gap-5 bg-yellow-400 hover:bg-yellow-500 text-black rounded-3xl p-8 transition shadow-lg"
          >
            <div>
              <p className="text-3xl font-bold">Kasir / POS</p>
              <p className="text-xl mt-1">Buka halaman kasir</p>
            </div>
          </Link>
          <Link
            href="/inventory"
            className="flex items-center gap-5 bg-gray-800 hover:bg-gray-900 text-white rounded-3xl p-8 transition shadow-lg"
          >
            <div>
              <p className="text-3xl font-bold">Inventori</p>
              <p className="text-xl mt-1">Kelola stok produk</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  )
}

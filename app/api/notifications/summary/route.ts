import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { getDailyReport } from '@/lib/services/dailyReportService'
import { getStockPredictions } from '@/lib/services/stockPredictionService'

export async function GET(request: NextRequest) {
  const currentUser = getUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json(
      { success: false, message: 'Tidak terautentikasi.', data: null },
      { status: 401 }
    )
  }

  if (currentUser.role !== 'owner') {
    return NextResponse.json(
      { success: false, message: 'Akses ditolak. Fitur ini hanya untuk Owner.', data: null },
      { status: 403 }
    )
  }

  const date = request.nextUrl.searchParams.get('date') ?? new Date().toISOString().split('T')[0]

  const [report, predictions] = await Promise.all([
    getDailyReport(date),
    getStockPredictions(),
  ])

  const criticalStock = predictions.filter((p) => p.isCritical)

  return NextResponse.json({
    success: true,
    message: 'Ringkasan notifikasi berhasil diambil.',
    data: {
      dailyReport: report,
      criticalStock,
    },
  })
}

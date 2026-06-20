import { NextRequest, NextResponse } from 'next/server'
import { getDailyReport } from '@/lib/services/dailyReportService'

// Middleware already ensures only owner can reach this route
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  // Default to today's date in YYYY-MM-DD format
  const todayStr = new Date().toISOString().split('T')[0]
  const date = searchParams.get('date') || todayStr

  // Validate date format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(date)) {
    return NextResponse.json(
      {
        success: false,
        message: 'Format tanggal tidak valid. Gunakan format YYYY-MM-DD.',
        errors: { date: 'Format harus YYYY-MM-DD.' },
      },
      { status: 422 }
    )
  }

  // Validate that it's actually a valid date
  const parsed = new Date(date)
  if (isNaN(parsed.getTime())) {
    return NextResponse.json(
      {
        success: false,
        message: 'Tanggal tidak valid.',
        errors: { date: 'Tanggal tidak valid.' },
      },
      { status: 422 }
    )
  }

  const report = await getDailyReport(date)

  return NextResponse.json({
    success: true,
    message: 'Laporan harian berhasil diambil.',
    data: report,
  })
}

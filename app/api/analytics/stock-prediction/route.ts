import { NextResponse } from 'next/server'
import { getStockPredictions } from '@/lib/services/stockPredictionService'

// Middleware already ensures only owner can reach this route
export async function GET() {
  const predictions = await getStockPredictions()

  return NextResponse.json({
    success: true,
    message: 'Data prediksi stok berhasil diambil.',
    data: predictions,
  })
}

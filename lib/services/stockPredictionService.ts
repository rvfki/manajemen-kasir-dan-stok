import { prisma } from '@/lib/prisma'
import { StockPrediction } from '@/lib/types'

const PERIODE_HARI = 14

export async function calculateDailySalesAverage(productId: number): Promise<number> {
  const since = new Date()
  since.setDate(since.getDate() - PERIODE_HARI)
  since.setUTCHours(0, 0, 0, 0)

  const result = await prisma.transactionItem.aggregate({
    where: {
      productId,
      transaction: {
        status: 'approved',
        transactionDate: { gte: since },
      },
    },
    _sum: { quantity: true },
  })

  const totalTerjual = Number(result._sum.quantity ?? 0)
  return totalTerjual / PERIODE_HARI
}

export function estimateRemainingDays(
  stock: number,
  dailyAvg: number
): number | string {
  if (dailyAvg === 0) return 'Tidak Terhitung'
  return Math.floor(stock / dailyAvg)
}

export async function getStockPredictions(): Promise<StockPrediction[]> {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      stock: true,
      stockMinThreshold: true,
    },
    orderBy: { name: 'asc' },
  })

  const predictions: StockPrediction[] = await Promise.all(
    products.map(async (product) => {
      const currentStock = Number(product.stock)
      const dailySalesAverage = await calculateDailySalesAverage(product.id)
      const estimatedRemainingDays = estimateRemainingDays(currentStock, dailySalesAverage)
      const isCritical = currentStock < Math.max(product.stockMinThreshold, 10)

      return {
        productId: product.id,
        productName: product.name,
        currentStock,
        dailySalesAverage,
        estimatedRemainingDays,
        isCritical,
      }
    })
  )

  return predictions
}

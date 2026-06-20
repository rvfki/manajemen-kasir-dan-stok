import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const customerId = parseInt(id, 10)
  if (isNaN(customerId)) {
    return NextResponse.json(
      { success: false, message: 'ID pelanggan tidak valid.', data: null },
      { status: 400 }
    )
  }

  const customerExists = await prisma.customer.findUnique({ where: { id: customerId } })
  if (!customerExists) {
    return NextResponse.json(
      { success: false, message: 'Pelanggan tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  const transactions = await prisma.transaction.findMany({
    where: {
      customerId,
      status: 'approved',
    },
    include: {
      items: {
        include: {
          product: { include: { location: true } },
        },
      },
    },
    orderBy: { transactionDate: 'desc' },
    take: 20,
  })

  return NextResponse.json({
    success: true,
    message: 'Riwayat transaksi pelanggan berhasil diambil.',
    data: transactions,
  })
}

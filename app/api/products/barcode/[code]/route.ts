import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params

  if (!code) {
    return NextResponse.json(
      { success: false, message: 'Kode barcode wajib diisi.', data: null },
      { status: 400 }
    )
  }

  const product = await prisma.product.findUnique({
    where: { barcode: code },
    include: { location: true },
  })

  if (!product) {
    return NextResponse.json(
      { success: false, message: 'Produk dengan barcode tersebut tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Produk berhasil ditemukan.',
    data: product,
  })
}

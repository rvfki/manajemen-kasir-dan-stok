import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = getUserFromRequest(request)
  if (currentUser?.role !== 'owner') {
    return NextResponse.json(
      { success: false, message: 'Akses ditolak. Fitur ini hanya untuk Owner.', data: null },
      { status: 403 }
    )
  }

  const { id: rawId } = await params
  const id = parseInt(rawId, 10)
  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, message: 'ID produk tidak valid.', data: null },
      { status: 400 }
    )
  }

  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json(
      { success: false, message: 'Produk tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  let body: { cost_price?: number }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  if (body.cost_price === undefined || body.cost_price < 0 || typeof body.cost_price !== 'number') {
    return NextResponse.json(
      {
        success: false,
        message: 'Validasi gagal.',
        errors: { cost_price: 'cost_price wajib diisi dan tidak boleh negatif.' },
      },
      { status: 422 }
    )
  }

  const product = await prisma.product.update({
    where: { id },
    data: { costPrice: body.cost_price },
    include: { location: true },
  })

  return NextResponse.json({
    success: true,
    message: 'Harga modal produk berhasil diperbarui.',
    data: product,
  })
}

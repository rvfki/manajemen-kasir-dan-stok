import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const id = parseInt(rawId, 10)
  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, message: 'ID produk tidak valid.', data: null },
      { status: 400 }
    )
  }

  const product = await prisma.product.findUnique({
    where: { id },
    include: { location: true },
  })

  if (!product) {
    return NextResponse.json(
      { success: false, message: 'Produk tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Data produk berhasil diambil.',
    data: product,
  })
}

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

  let body: {
    name?: string
    barcode?: string | null
    size?: string | null
    colorCode?: string | null
    costPrice?: number
    minPrice?: number
    sellingPrice?: number
    stock?: number
    unit?: string
    imagePath?: string | null
    stockMinThreshold?: number
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  // Check barcode uniqueness if changing barcode
  if (body.barcode && body.barcode !== existing.barcode) {
    const duplicate = await prisma.product.findUnique({ where: { barcode: body.barcode } })
    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message: 'Validasi gagal.',
          errors: { barcode: 'Barcode sudah digunakan oleh produk lain.' },
        },
        { status: 422 }
      )
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.barcode !== undefined && { barcode: body.barcode }),
      ...(body.size !== undefined && { size: body.size }),
      ...(body.colorCode !== undefined && { colorCode: body.colorCode }),
      ...(body.costPrice !== undefined && { costPrice: body.costPrice }),
      ...(body.minPrice !== undefined && { minPrice: body.minPrice }),
      ...(body.sellingPrice !== undefined && { sellingPrice: body.sellingPrice }),
      ...(body.stock !== undefined && { stock: body.stock }),
      ...(body.unit !== undefined && { unit: body.unit }),
      ...(body.imagePath !== undefined && { imagePath: body.imagePath }),
      ...(body.stockMinThreshold !== undefined && { stockMinThreshold: body.stockMinThreshold }),
    },
    include: { location: true },
  })

  return NextResponse.json({
    success: true,
    message: 'Produk berhasil diperbarui.',
    data: product,
  })
}

export async function DELETE(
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

  await prisma.product.delete({ where: { id } })

  return NextResponse.json({
    success: true,
    message: 'Produk berhasil dihapus.',
    data: null,
  })
}

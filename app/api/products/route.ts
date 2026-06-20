import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search') || ''

  const products = await prisma.product.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search } },
            { size: { contains: search } },
          ],
        }
      : undefined,
    include: { location: true },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({
    success: true,
    message: 'Data produk berhasil diambil.',
    data: products,
  })
}

export async function POST(request: NextRequest) {
  const currentUser = getUserFromRequest(request)
  if (currentUser?.role !== 'owner') {
    return NextResponse.json(
      { success: false, message: 'Akses ditolak. Fitur ini hanya untuk Owner.', data: null },
      { status: 403 }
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

  const errors: Record<string, string> = {}
  if (!body.name || typeof body.name !== 'string') errors.name = 'Nama produk wajib diisi.'
  if (body.costPrice === undefined || body.costPrice < 0) errors.costPrice = 'Harga modal wajib diisi dan tidak boleh negatif.'
  if (body.minPrice === undefined || body.minPrice < 0) errors.minPrice = 'Harga minimum wajib diisi dan tidak boleh negatif.'
  if (body.sellingPrice === undefined || body.sellingPrice < 0) errors.sellingPrice = 'Harga jual wajib diisi dan tidak boleh negatif.'
  if (body.stock === undefined || body.stock < 0) errors.stock = 'Stok wajib diisi dan tidak boleh negatif.'
  if (!body.unit || typeof body.unit !== 'string') errors.unit = 'Satuan wajib diisi.'

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { success: false, message: 'Validasi gagal.', errors },
      { status: 422 }
    )
  }

  // Check barcode uniqueness
  if (body.barcode) {
    const existing = await prisma.product.findUnique({ where: { barcode: body.barcode } })
    if (existing) {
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

  const product = await prisma.product.create({
    data: {
      name: body.name!,
      barcode: body.barcode ?? null,
      size: body.size ?? null,
      colorCode: body.colorCode ?? null,
      costPrice: body.costPrice!,
      minPrice: body.minPrice!,
      sellingPrice: body.sellingPrice!,
      stock: body.stock!,
      unit: body.unit!,
      imagePath: body.imagePath ?? null,
      stockMinThreshold: body.stockMinThreshold ?? 10,
    },
    include: { location: true },
  })

  return NextResponse.json(
    { success: true, message: 'Produk berhasil ditambahkan.', data: product },
    { status: 201 }
  )
}

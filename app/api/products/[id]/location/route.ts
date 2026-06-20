import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const productId = parseInt(rawId, 10)
  if (isNaN(productId)) {
    return NextResponse.json(
      { success: false, message: 'ID produk tidak valid.', data: null },
      { status: 400 }
    )
  }

  const location = await prisma.productLocation.findUnique({
    where: { productId },
  })

  return NextResponse.json({
    success: true,
    message: location ? 'Data lokasi produk berhasil diambil.' : 'Lokasi produk belum diatur.',
    data: location,
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const productId = parseInt(rawId, 10)
  if (isNaN(productId)) {
    return NextResponse.json(
      { success: false, message: 'ID produk tidak valid.', data: null },
      { status: 400 }
    )
  }

  const productExists = await prisma.product.findUnique({ where: { id: productId } })
  if (!productExists) {
    return NextResponse.json(
      { success: false, message: 'Produk tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  let body: { coordinateTag?: string | null; imagePath?: string | null }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  // Upsert: create or update if already exists
  const location = await prisma.productLocation.upsert({
    where: { productId },
    create: {
      productId,
      coordinateTag: body.coordinateTag ?? null,
      imagePath: body.imagePath ?? null,
    },
    update: {
      coordinateTag: body.coordinateTag ?? null,
      imagePath: body.imagePath ?? null,
    },
  })

  return NextResponse.json(
    {
      success: true,
      message: 'Lokasi produk berhasil disimpan.',
      data: location,
    },
    { status: 201 }
  )
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const productId = parseInt(rawId, 10)
  if (isNaN(productId)) {
    return NextResponse.json(
      { success: false, message: 'ID produk tidak valid.', data: null },
      { status: 400 }
    )
  }

  const existing = await prisma.productLocation.findUnique({ where: { productId } })
  if (!existing) {
    return NextResponse.json(
      { success: false, message: 'Lokasi produk tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  let body: { coordinateTag?: string | null; imagePath?: string | null }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  const location = await prisma.productLocation.update({
    where: { productId },
    data: {
      ...(body.coordinateTag !== undefined && { coordinateTag: body.coordinateTag }),
      ...(body.imagePath !== undefined && { imagePath: body.imagePath }),
    },
  })

  return NextResponse.json({
    success: true,
    message: 'Lokasi produk berhasil diperbarui.',
    data: location,
  })
}

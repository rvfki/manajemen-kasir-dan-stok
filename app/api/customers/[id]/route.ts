import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const id = parseInt(rawId, 10)
  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, message: 'ID pelanggan tidak valid.', data: null },
      { status: 400 }
    )
  }

  const customer = await prisma.customer.findUnique({ where: { id } })

  if (!customer) {
    return NextResponse.json(
      { success: false, message: 'Pelanggan tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Data pelanggan berhasil diambil.',
    data: customer,
  })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const id = parseInt(rawId, 10)
  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, message: 'ID pelanggan tidak valid.', data: null },
      { status: 400 }
    )
  }

  const existing = await prisma.customer.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json(
      { success: false, message: 'Pelanggan tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  let body: { name?: string; phone?: string | null; isSpecial?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  const customer = await prisma.customer.update({
    where: { id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.phone !== undefined && { phone: body.phone }),
      ...(body.isSpecial !== undefined && { isSpecial: body.isSpecial }),
    },
  })

  return NextResponse.json({
    success: true,
    message: 'Data pelanggan berhasil diperbarui.',
    data: customer,
  })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const id = parseInt(rawId, 10)
  if (isNaN(id)) {
    return NextResponse.json(
      { success: false, message: 'ID pelanggan tidak valid.', data: null },
      { status: 400 }
    )
  }

  const existing = await prisma.customer.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json(
      { success: false, message: 'Pelanggan tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  await prisma.customer.delete({ where: { id } })

  return NextResponse.json({
    success: true,
    message: 'Pelanggan berhasil dihapus.',
    data: null,
  })
}

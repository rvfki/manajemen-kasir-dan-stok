import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const customers = await prisma.customer.findMany({
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({
    success: true,
    message: 'Data pelanggan berhasil diambil.',
    data: customers,
  })
}

export async function POST(request: NextRequest) {
  let body: { name?: string; phone?: string | null; isSpecial?: boolean }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  const errors: Record<string, string> = {}
  if (!body.name || typeof body.name !== 'string') {
    errors.name = 'Nama pelanggan wajib diisi.'
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { success: false, message: 'Validasi gagal.', errors },
      { status: 422 }
    )
  }

  const customer = await prisma.customer.create({
    data: {
      name: body.name!,
      phone: body.phone ?? null,
      isSpecial: body.isSpecial ?? false,
    },
  })

  return NextResponse.json(
    { success: true, message: 'Pelanggan berhasil ditambahkan.', data: customer },
    { status: 201 }
  )
}

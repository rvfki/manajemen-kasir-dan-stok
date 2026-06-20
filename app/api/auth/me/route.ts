import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const currentUser = getUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json(
      { success: false, message: 'Tidak terautentikasi.', data: null },
      { status: 401 }
    )
  }

  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  if (!user) {
    return NextResponse.json(
      { success: false, message: 'User tidak ditemukan.', data: null },
      { status: 404 }
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Data user berhasil diambil',
    data: user,
  })
}

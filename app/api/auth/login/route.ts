import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { signToken, COOKIE_NAME, COOKIE_OPTIONS } from '@/lib/auth'

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  const { email, password } = body

  // Validation
  const errors: Record<string, string> = {}
  if (!email || typeof email !== 'string') errors.email = 'Email wajib diisi.'
  if (!password || typeof password !== 'string') errors.password = 'Password wajib diisi.'

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { success: false, message: 'Validasi gagal.', errors },
      { status: 422 }
    )
  }

  // Find user
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return NextResponse.json(
      { success: false, message: 'Email atau password salah.', data: null },
      { status: 401 }
    )
  }

  // Verify password
  const isValid = await bcrypt.compare(password!, user.password)
  if (!isValid) {
    return NextResponse.json(
      { success: false, message: 'Email atau password salah.', data: null },
      { status: 401 }
    )
  }

  // Sign token
  const token = await signToken({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  })

  const response = NextResponse.json(
    {
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    },
    { status: 200 }
  )

  response.cookies.set(COOKIE_NAME, token, COOKIE_OPTIONS)

  return response
}

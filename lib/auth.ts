import { SignJWT, jwtVerify } from 'jose'
import { NextRequest } from 'next/server'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-secret-change-in-production'
)

export const COOKIE_NAME = 'auth_token'

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 60 * 60 * 24 * 7, // 7 hari
  path: '/',
}

export interface TokenPayload {
  sub: string // user id
  name: string
  email: string
  role: string
}

/**
 * Sign a JWT token for the given user.
 */
export async function signToken(user: {
  id: number
  name: string
  email: string
  role: string
}): Promise<string> {
  return new SignJWT({
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}

/**
 * Verify a JWT token. Returns null if invalid.
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as TokenPayload
  } catch {
    return null
  }
}

/**
 * Get the authenticated user from the request headers.
 * Headers are injected by proxy.ts after JWT verification.
 * Returns null if the user is not authenticated.
 */
export function getUserFromRequest(request: NextRequest): {
  id: number
  name: string
  email: string
  role: string
} | null {
  const userId = request.headers.get('x-user-id')
  const userRole = request.headers.get('x-user-role')
  const userName = request.headers.get('x-user-name')

  if (!userId || !userRole) return null

  return {
    id: parseInt(userId, 10),
    role: userRole,
    name: userName || '',
    email: '',
  }
}

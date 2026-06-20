import { NextRequest, NextResponse } from 'next/server'
import { COOKIE_NAME, verifyToken } from '@/lib/auth'

// Paths that do NOT require authentication
const PUBLIC_PATHS = ['/login', '/api/auth/login', '/api/health']

// API paths that require the 'owner' role (regardless of HTTP method)
const OWNER_ONLY_APIS = [
  '/api/analytics/',
  '/api/notifications/',
]

// Page paths that require the 'owner' role
const OWNER_ONLY_PAGES = ['/analytics']

function unauthenticatedResponse(request: NextRequest, pathname: string) {
  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, message: 'Tidak terautentikasi.' },
      { status: 401 }
    )
  }
  return NextResponse.redirect(new URL('/login', request.url))
}

function invalidTokenResponse(request: NextRequest, pathname: string, isPublic: boolean) {
  if (isPublic) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, message: 'Token tidak valid atau kadaluarsa.' },
      { status: 401 }
    )
  }

  const res = NextResponse.redirect(new URL('/login', request.url))
  res.cookies.delete(COOKIE_NAME)
  return res
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow Next.js internals and static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    (pathname.includes('.') && !pathname.startsWith('/api'))
  ) {
    return NextResponse.next()
  }

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))
  const token = request.cookies.get(COOKIE_NAME)?.value

  if (!token) {
    if (isPublic) return NextResponse.next()
    return unauthenticatedResponse(request, pathname)
  }

  const payload = await verifyToken(token)
  if (!payload) {
    return invalidTokenResponse(request, pathname, isPublic)
  }

  // Redirect already-authenticated users away from login
  if (pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Protect owner-only pages
  if (OWNER_ONLY_PAGES.some((p) => pathname.startsWith(p)) && payload.role !== 'owner') {
    return NextResponse.redirect(new URL('/dashboard?error=access_denied', request.url))
  }

  // Protect owner-only API routes
  if (OWNER_ONLY_APIS.some((p) => pathname.startsWith(p)) && payload.role !== 'owner') {
    return NextResponse.json(
      { success: false, message: 'Akses ditolak. Fitur ini hanya untuk Owner.' },
      { status: 403 }
    )
  }

  // Inject user info into request headers for downstream route handlers
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-user-id', String(payload.sub))
  requestHeaders.set('x-user-role', String(payload.role))
  requestHeaders.set('x-user-name', String(payload.name || ''))

  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}

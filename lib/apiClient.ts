'use client'

/**
 * Client-side API client for Next.js API routes.
 * Uses httpOnly cookie credentials automatically.
 */

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message: string; data: T }> {
  const response = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    credentials: 'include',
    ...options,
  })

  const json = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = '/login'
      throw new ApiError('Tidak terautentikasi', 401)
    }
    if (response.status === 403) {
      throw new ApiError(json.message || 'Akses ditolak', 403)
    }
    if (response.status === 422) {
      throw new ApiError(json.message || 'Validasi gagal', 422, json.errors)
    }
    throw new ApiError(json.message || 'Terjadi kesalahan server', response.status)
  }

  return json
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),

  post: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    }),

  put: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    }),

  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

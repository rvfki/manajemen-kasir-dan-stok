'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const login = useAuthStore((s) => s.login)
  const router = useRouter()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await login(email, password)
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Periksa email dan password Anda.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-10 w-full max-w-lg">
        {/* Brand */}
        <div className="text-center mb-10">
          <p className="text-5xl mb-3">🏪</p>
          <h1 className="text-3xl font-bold text-gray-900 leading-snug">
            POS Toko Material Ci Ali
          </h1>
          <p className="text-2xl text-gray-500 mt-2">Masuk ke akun Anda</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-2xl font-semibold text-gray-700 mb-2"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-2xl border-2 border-gray-300 rounded-2xl px-5 py-4 focus:outline-none focus:border-yellow-400 transition placeholder:text-gray-400"
              placeholder="contoh@email.com"
              required
              autoComplete="email"
              disabled={isLoading}
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-2xl font-semibold text-gray-700 mb-2"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-2xl border-2 border-gray-300 rounded-2xl px-5 py-4 focus:outline-none focus:border-yellow-400 transition placeholder:text-gray-400"
              placeholder="••••••••"
              required
              autoComplete="current-password"
              disabled={isLoading}
            />
          </div>

          {/* Error message */}
          {error && (
            <div className="bg-red-50 border-2 border-red-300 rounded-2xl px-5 py-4">
              <p className="text-xl text-red-600 font-medium">❌ {error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-yellow-400 hover:bg-yellow-500 active:bg-yellow-600 text-black text-2xl font-bold py-5 rounded-2xl transition disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
          >
            {isLoading ? '⏳ Memproses...' : '🔑 Masuk'}
          </button>
        </form>
      </div>
    </div>
  )
}

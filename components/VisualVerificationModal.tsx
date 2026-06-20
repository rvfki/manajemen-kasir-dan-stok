'use client'

import { useEffect } from 'react'
import type { Product } from '@/lib/types'

interface Props {
  isOpen: boolean
  product: Product | null
  quantity: number
  onConfirm: () => void
  onCancel: () => void
}

export function VisualVerificationModal({
  isOpen,
  product,
  quantity,
  onConfirm,
  onCancel,
}: Props) {
  // Keyboard shortcuts: Enter = confirm, Escape = cancel
  useEffect(() => {
    if (!isOpen) return

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onConfirm()
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      }
    }

    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onConfirm, onCancel])

  if (!isOpen || !product) return null

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
        <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
          ✅ Konfirmasi Produk
        </h2>

        {/* Product image */}
        {product.imagePath && (
          <div className="flex justify-center mb-5">
            <img
              src={product.imagePath}
              alt={product.name}
              className="w-48 h-48 object-contain rounded-2xl border-2 border-gray-200 bg-gray-50"
            />
          </div>
        )}

        {/* Product details */}
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-2xl p-5 mb-6 space-y-2">
          <p className="text-2xl font-bold text-gray-900">{product.name}</p>
          {product.size && (
            <p className="text-xl text-gray-600">
              📏 Ukuran: <span className="font-semibold">{product.size}</span>
            </p>
          )}
          {product.colorCode && (
            <p className="text-xl text-gray-600">
              🎨 Kode: <span className="font-semibold">{product.colorCode}</span>
            </p>
          )}
          <p className="text-2xl font-semibold text-gray-800">
            📦 Jumlah:{' '}
            <span className="text-yellow-600 font-bold">
              {quantity} {product.unit}
            </span>
          </p>
        </div>

        {/* Keyboard hint */}
        <p className="text-lg text-gray-500 text-center mb-6">
          Tekan{' '}
          <kbd className="bg-gray-100 border border-gray-300 px-2 py-0.5 rounded-lg font-mono text-lg">
            Enter
          </kbd>{' '}
          untuk konfirmasi atau{' '}
          <kbd className="bg-gray-100 border border-gray-300 px-2 py-0.5 rounded-lg font-mono text-lg">
            Esc
          </kbd>{' '}
          untuk batal
        </p>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-2xl font-bold py-4 rounded-2xl transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black text-2xl font-bold py-4 rounded-2xl transition"
          >
            Konfirmasi
          </button>
        </div>
      </div>
    </div>
  )
}

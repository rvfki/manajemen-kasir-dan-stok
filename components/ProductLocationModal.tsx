'use client'

import { useState, useEffect } from 'react'
import { apiClient } from '@/lib/apiClient'
import { useToastStore } from '@/stores/toastStore'
import type { ProductLocation } from '@/lib/types'

interface Props {
  isOpen: boolean
  productId: number
  productName: string
  onClose: () => void
}

export function ProductLocationModal({ isOpen, productId, productName, onClose }: Props) {
  const { showToast } = useToastStore()

  const [location, setLocation] = useState<ProductLocation | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [coordinateTag, setCoordinateTag] = useState('')
  const [imagePath, setImagePath] = useState('')
  const [imageError, setImageError] = useState(false)

  // Fetch existing location whenever modal opens
  useEffect(() => {
    if (!isOpen) return

    setIsLoading(true)
    setImageError(false)

    apiClient
      .get<ProductLocation | null>(`/products/${productId}/location`)
      .then((res) => {
        const loc = res.data
        setLocation(loc)
        setCoordinateTag(loc?.coordinateTag ?? '')
        setImagePath(loc?.imagePath ?? '')
      })
      .catch(() => {
        setLocation(null)
        setCoordinateTag('')
        setImagePath('')
      })
      .finally(() => setIsLoading(false))
  }, [isOpen, productId])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        coordinate_tag: coordinateTag.trim() || null,
        image_path: imagePath.trim() || null,
      }
      if (location) {
        await apiClient.put(`/products/${productId}/location`, payload)
      } else {
        await apiClient.post(`/products/${productId}/location`, payload)
      }
      showToast('Lokasi produk berhasil disimpan', 'success')
      onClose()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan lokasi', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-lg w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-900">📍 Lokasi Produk</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-3xl text-gray-400 hover:text-gray-700 transition"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        <p className="text-xl text-gray-600 mb-6">
          Produk:{' '}
          <span className="font-semibold text-gray-900">{productName}</span>
        </p>

        {isLoading ? (
          <div className="space-y-4">
            <div className="bg-gray-200 animate-pulse rounded-xl h-16" />
            <div className="bg-gray-200 animate-pulse rounded-xl h-16" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Coordinate tag */}
            <div>
              <label className="block text-xl font-semibold text-gray-700 mb-2">
                🏷️ Tag Koordinat Rak
              </label>
              <input
                type="text"
                value={coordinateTag}
                onChange={(e) => setCoordinateTag(e.target.value)}
                className="w-full text-xl border-2 border-gray-300 rounded-xl px-5 py-3 focus:outline-none focus:border-yellow-400 transition"
                placeholder="cth: A1, B3, Rak-2"
              />
            </div>

            {/* Image path / URL */}
            <div>
              <label className="block text-xl font-semibold text-gray-700 mb-2">
                🖼️ URL Gambar Rak
              </label>
              <input
                type="text"
                value={imagePath}
                onChange={(e) => {
                  setImagePath(e.target.value)
                  setImageError(false)
                }}
                className="w-full text-xl border-2 border-gray-300 rounded-xl px-5 py-3 focus:outline-none focus:border-yellow-400 transition"
                placeholder="https://..."
              />
            </div>

            {/* Image preview */}
            {imagePath && !imageError && (
              <div>
                <p className="text-xl font-semibold text-gray-700 mb-2">Preview:</p>
                <img
                  src={imagePath}
                  alt="Lokasi rak"
                  className="w-full max-h-48 object-contain rounded-2xl border-2 border-gray-200 bg-gray-50"
                  onError={() => setImageError(true)}
                />
              </div>
            )}
            {imagePath && imageError && (
              <p className="text-lg text-red-500">⚠️ Gagal memuat gambar dari URL tersebut.</p>
            )}

            {/* Actions */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xl font-bold py-4 rounded-2xl transition"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black text-xl font-bold py-4 rounded-2xl transition disabled:opacity-60"
              >
                {isSaving ? '⏳ Menyimpan...' : '💾 Simpan'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

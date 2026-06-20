'use client'

import { useState, useEffect, useCallback } from 'react'
import { apiClient, ApiError } from '@/lib/apiClient'
import { useAuthStore } from '@/stores/authStore'
import { useToastStore } from '@/stores/toastStore'
import { ProductLocationModal } from '@/components/ProductLocationModal'
import type { Product } from '@/lib/types'

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

// ── Form types ─────────────────────────────────────────────────────────────────

interface ProductFormData {
  name: string
  barcode: string
  size: string
  colorCode: string
  costPrice: string
  minPrice: string
  sellingPrice: string
  stock: string
  unit: string
  stockMinThreshold: string
}

const EMPTY_FORM: ProductFormData = {
  name: '',
  barcode: '',
  size: '',
  colorCode: '',
  costPrice: '0',
  minPrice: '0',
  sellingPrice: '0',
  stock: '0',
  unit: 'pcs',
  stockMinThreshold: '5',
}

function productToForm(p: Product): ProductFormData {
  return {
    name: p.name,
    barcode: p.barcode ?? '',
    size: p.size ?? '',
    colorCode: p.colorCode ?? '',
    costPrice: String(p.costPrice),
    minPrice: String(p.minPrice),
    sellingPrice: String(p.sellingPrice),
    stock: String(p.stock),
    unit: p.unit,
    stockMinThreshold: String(p.stockMinThreshold),
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const { user } = useAuthStore()
  const { showToast } = useToastStore()
  const isOwner = user?.role === 'owner'

  const [products, setProducts] = useState<Product[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Product form (add / edit)
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState<ProductFormData>(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Delete confirmation
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Location modal
  const [locationProduct, setLocationProduct] = useState<Product | null>(null)

  // ── Data fetching ─────────────────────────────────────────────────────────

  const fetchProducts = useCallback(
    async (q?: string) => {
      setIsLoading(true)
      try {
        const path = q && q.trim() ? `/products?search=${encodeURIComponent(q.trim())}` : '/products'
        const res = await apiClient.get<Product[]>(path)
        setProducts(res.data)
      } catch {
        showToast('Gagal memuat daftar produk', 'error')
      } finally {
        setIsLoading(false)
      }
    },
    [showToast]
  )

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // ── Form helpers ──────────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingProduct(null)
    setFormData(EMPTY_FORM)
    setFormErrors({})
    setShowForm(true)
  }

  const openEdit = (product: Product) => {
    setEditingProduct(product)
    setFormData(productToForm(product))
    setFormErrors({})
    setShowForm(true)
  }

  const setField = (key: keyof ProductFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setFormErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFormErrors({})

    const payload: Record<string, unknown> = {
      name: formData.name.trim(),
      barcode: formData.barcode.trim() || null,
      size: formData.size.trim() || null,
      color_code: formData.colorCode.trim() || null,
      min_price: parseFloat(formData.minPrice),
      selling_price: parseFloat(formData.sellingPrice),
      stock: parseFloat(formData.stock),
      unit: formData.unit.trim(),
      stock_min_threshold: parseInt(formData.stockMinThreshold),
    }
    if (isOwner) {
      payload.cost_price = parseFloat(formData.costPrice)
    }

    try {
      if (editingProduct) {
        await apiClient.put(`/products/${editingProduct.id}`, payload)
        showToast('Produk berhasil diperbarui', 'success')
      } else {
        await apiClient.post('/products', payload)
        showToast('Produk berhasil ditambahkan', 'success')
      }
      setShowForm(false)
      fetchProducts(searchQuery)
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Record<string, string> = {}
        Object.entries(err.errors).forEach(([k, msgs]) => {
          mapped[k] = msgs[0]
        })
        setFormErrors(mapped)
      } else {
        showToast(
          err instanceof Error ? err.message : 'Gagal menyimpan produk',
          'error'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingProduct) return
    setIsDeleting(true)
    try {
      await apiClient.delete(`/products/${deletingProduct.id}`)
      showToast('Produk berhasil dihapus', 'success')
      setDeletingProduct(null)
      fetchProducts(searchQuery)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus produk', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-4xl font-bold text-gray-900">📦 Inventori</h1>
        {isOwner && (
          <button
            type="button"
            onClick={openAdd}
            className="bg-yellow-400 hover:bg-yellow-500 text-black text-xl font-bold px-6 py-3 rounded-2xl transition shadow"
          >
            ➕ Tambah Produk
          </button>
        )}
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          fetchProducts(searchQuery)
        }}
        className="flex gap-3 mb-6"
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="🔍 Cari nama / barcode produk..."
          className="flex-1 text-2xl border-2 border-gray-300 rounded-2xl px-5 py-4 focus:outline-none focus:border-yellow-400 transition"
        />
        <button
          type="submit"
          className="bg-gray-800 text-white text-xl font-bold px-6 py-4 rounded-2xl hover:bg-gray-700 transition"
        >
          Cari
        </button>
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              fetchProducts()
            }}
            className="bg-gray-100 text-gray-700 text-xl font-bold px-6 py-4 rounded-2xl hover:bg-gray-200 transition"
          >
            Reset
          </button>
        )}
      </form>

      {/* Product table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-gray-200 animate-pulse rounded-2xl h-20" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-6xl mb-4">📦</p>
          <p className="text-2xl">Tidak ada produk ditemukan</p>
          {isOwner && (
            <button
              type="button"
              onClick={openAdd}
              className="mt-6 bg-yellow-400 text-black text-xl font-bold px-6 py-3 rounded-2xl hover:bg-yellow-500 transition"
            >
              ➕ Tambah Produk Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border-2 border-gray-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800 text-white">
                <tr>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Nama Produk</th>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Ukuran</th>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Stok</th>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Satuan</th>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Harga Jual</th>
                  <th className="px-5 py-4 text-left text-xl font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((product) => {
                  const isCritical = product.stock < product.stockMinThreshold
                  return (
                    <tr
                      key={product.id}
                      className={`transition ${isCritical ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'}`}
                    >
                      <td className="px-5 py-4">
                        <p className="text-xl font-semibold text-gray-900">{product.name}</p>
                        {product.barcode && (
                          <p className="text-lg text-gray-500">📊 {product.barcode}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xl text-gray-700">
                        {product.size || <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-semibold text-gray-900">
                            {product.stock}
                          </span>
                          {isCritical && (
                            <span className="bg-red-500 text-white text-sm font-bold px-2 py-0.5 rounded-lg">
                              KRITIS
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xl text-gray-700">{product.unit}</td>
                      <td className="px-5 py-4 text-xl font-semibold text-gray-900">
                        {formatRupiah(product.sellingPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setLocationProduct(product)}
                            className="bg-blue-100 hover:bg-blue-200 text-blue-700 text-lg font-semibold px-3 py-2 rounded-xl transition"
                          >
                            📍 Lokasi
                          </button>
                          {isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(product)}
                                className="bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-lg font-semibold px-3 py-2 rounded-xl transition"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingProduct(product)}
                                className="bg-red-100 hover:bg-red-200 text-red-700 text-lg font-semibold px-3 py-2 rounded-xl transition"
                              >
                                🗑️ Hapus
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Add / Edit form modal ────────────────────────────────────────── */}
      {showForm && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForm(false)
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-2xl my-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-900">
                {editingProduct ? '✏️ Edit Produk' : '➕ Tambah Produk'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-3xl text-gray-400 hover:text-gray-700 transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xl font-semibold text-gray-700 mb-1">
                  Nama Produk <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                  required
                />
                {formErrors.name && (
                  <p className="text-lg text-red-500 mt-1">{formErrors.name}</p>
                )}
              </div>

              {/* Barcode + Size */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">Barcode</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setField('barcode', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">Ukuran</label>
                  <input
                    type="text"
                    value={formData.size}
                    onChange={(e) => setField('size', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                    placeholder="10x20cm"
                  />
                </div>
              </div>

              {/* Color code */}
              <div>
                <label className="block text-xl font-semibold text-gray-700 mb-1">Kode Warna</label>
                <input
                  type="text"
                  value={formData.colorCode}
                  onChange={(e) => setField('colorCode', e.target.value)}
                  className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                />
              </div>

              {/* Prices */}
              <div className={`grid gap-4 ${isOwner ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {isOwner && (
                  <div>
                    <label className="block text-xl font-semibold text-gray-700 mb-1">
                      Harga Modal <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.costPrice}
                      onChange={(e) => setField('costPrice', e.target.value)}
                      className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                      min="0"
                      required
                    />
                    {formErrors.cost_price && (
                      <p className="text-lg text-red-500 mt-1">{formErrors.cost_price}</p>
                    )}
                  </div>
                )}
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">
                    Harga Min <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.minPrice}
                    onChange={(e) => setField('minPrice', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                    min="0"
                    required
                  />
                  {formErrors.min_price && (
                    <p className="text-lg text-red-500 mt-1">{formErrors.min_price}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">
                    Harga Jual <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.sellingPrice}
                    onChange={(e) => setField('sellingPrice', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                    min="0"
                    required
                  />
                  {formErrors.selling_price && (
                    <p className="text-lg text-red-500 mt-1">{formErrors.selling_price}</p>
                  )}
                </div>
              </div>

              {/* Stock + Unit */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">
                    Stok <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setField('stock', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                    min="0"
                    step="0.5"
                    required
                  />
                  {formErrors.stock && (
                    <p className="text-lg text-red-500 mt-1">{formErrors.stock}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xl font-semibold text-gray-700 mb-1">
                    Satuan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setField('unit', e.target.value)}
                    className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                    placeholder="pcs / kg / meter"
                    required
                  />
                  {formErrors.unit && (
                    <p className="text-lg text-red-500 mt-1">{formErrors.unit}</p>
                  )}
                </div>
              </div>

              {/* Min stock threshold */}
              <div>
                <label className="block text-xl font-semibold text-gray-700 mb-1">
                  Ambang Batas Stok Kritis
                </label>
                <input
                  type="number"
                  value={formData.stockMinThreshold}
                  onChange={(e) => setField('stockMinThreshold', e.target.value)}
                  className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400"
                  min="0"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xl font-bold py-4 rounded-2xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black text-xl font-bold py-4 rounded-2xl transition disabled:opacity-60"
                >
                  {isSubmitting ? '⏳ Menyimpan...' : '💾 Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete confirmation modal ────────────────────────────────────── */}
      {deletingProduct && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">🗑️ Hapus Produk</h2>
            <p className="text-xl text-gray-600 mb-6">
              Yakin ingin menghapus produk{' '}
              <strong className="text-gray-900">&ldquo;{deletingProduct.name}&rdquo;</strong>?
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xl font-bold py-4 rounded-2xl transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white text-xl font-bold py-4 rounded-2xl transition disabled:opacity-60"
              >
                {isDeleting ? '⏳ Menghapus...' : '🗑️ Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Location modal ───────────────────────────────────────────────── */}
      {locationProduct && (
        <ProductLocationModal
          isOpen
          productId={locationProduct.id}
          productName={locationProduct.name}
          onClose={() => setLocationProduct(null)}
        />
      )}
    </div>
  )
}

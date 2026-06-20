'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { apiClient, ApiError } from '@/lib/apiClient'
import { useToastStore } from '@/stores/toastStore'
import type { Product, Customer, CartItem } from '@/lib/types'
import { BarcodeScanner } from '@/components/BarcodeScanner'
import { VoiceSearchButton } from '@/components/VoiceSearchButton'
import { CustomerDropdown } from '@/components/CustomerDropdown'
import { QuickDiscountPanel } from '@/components/QuickDiscountPanel'

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

/** Remove trailing zeros: 1.00 → "1", 1.50 → "1.5" */
function formatQty(qty: number): string {
  return parseFloat(qty.toFixed(3)).toString()
}

function stepDown(qty: number): number {
  if (qty <= 0.5) return 0.5
  // If fractional, snap to floor integer
  if (qty % 1 !== 0) return Math.floor(qty)
  return qty - 1
}

function stepUp(qty: number): number {
  if (qty < 1) return 1
  return qty + 1
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function PosPage() {
  const { showToast } = useToastStore()

  // ── Search state ─────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Product[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // ── Selected product (staging before add to cart) ────────────────────────
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedQty, setSelectedQty] = useState<number>(1)
  const [selectedPrice, setSelectedPrice] = useState<number>(0)

  // ── Cart ─────────────────────────────────────────────────────────────────
  const [cart, setCart] = useState<CartItem[]>([])

  // ── Right panel ──────────────────────────────────────────────────────────
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [notes, setNotes] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)

  // ── UI states ────────────────────────────────────────────────────────────
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false)
  const [showCheckoutModal, setShowCheckoutModal] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  // ── Search logic ─────────────────────────────────────────────────────────

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSearchResults([])
      setShowDropdown(false)
      return
    }
    setIsSearching(true)
    try {
      const res = await apiClient.get<Product[]>(`/products?search=${encodeURIComponent(q)}`)
      setSearchResults(res.data)
      setShowDropdown(true)
    } catch {
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    searchDebounceRef.current = setTimeout(() => doSearch(searchQuery), 300)
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    }
  }, [searchQuery, doSearch])

  // Close search dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Barcode ───────────────────────────────────────────────────────────────

  const handleBarcodeDetected = useCallback(
    async (code: string) => {
      setShowBarcodeScanner(false)
      try {
        const res = await apiClient.get<Product>(`/products/barcode/${code}`)
        selectProduct(res.data)
      } catch {
        showToast(`Produk dengan barcode "${code}" tidak ditemukan`, 'error')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showToast]
  )

  // ── Product selection ─────────────────────────────────────────────────────

  const selectProduct = (product: Product) => {
    setSelectedProduct(product)
    setSelectedQty(1)
    setSelectedPrice(product.sellingPrice)
    setSearchQuery('')
    setShowDropdown(false)
    setSearchResults([])
  }

  // ── Cart operations ───────────────────────────────────────────────────────

  const addToCart = () => {
    if (!selectedProduct) return

    if (selectedQty <= 0) {
      showToast('Jumlah harus lebih dari 0', 'warning')
      return
    }
    if (selectedQty > selectedProduct.stock) {
      showToast(
        `Stok tidak cukup! Tersedia: ${formatQty(selectedProduct.stock)} ${selectedProduct.unit}`,
        'error'
      )
      return
    }
    if (selectedPrice < selectedProduct.minPrice) {
      showToast(
        `Harga tidak boleh di bawah minimum (${formatRupiah(selectedProduct.minPrice)})`,
        'warning'
      )
      return
    }

    const product = selectedProduct
    const qty = selectedQty
    const price = selectedPrice

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id)
      if (idx !== -1) {
        const updated = [...prev]
        const newQty = updated[idx].quantity + qty
        updated[idx] = {
          ...updated[idx],
          quantity: newQty,
          sellingPrice: price,
          subtotal: newQty * price,
        }
        return updated
      }
      return [
        ...prev,
        {
          product,
          quantity: qty,
          sellingPrice: price,
          subtotal: qty * price,
        },
      ]
    })

    showToast(`${product.name} ditambahkan ke keranjang`, 'success')
    setSelectedProduct(null)
    setSelectedQty(1)
  }

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId))
  }

  const updateCartQty = (productId: number, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(productId)
      return
    }
    setCart((prev) =>
      prev.map((c) =>
        c.product.id === productId
          ? { ...c, quantity: newQty, subtotal: newQty * c.sellingPrice }
          : c
      )
    )
  }

  // ── Totals ────────────────────────────────────────────────────────────────

  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0)
  const total = Math.max(0, subtotal - discountAmount)

  // ── Checkout ──────────────────────────────────────────────────────────────

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showToast('Keranjang masih kosong', 'warning')
      return
    }
    setShowCheckoutModal(false)
    setIsCheckingOut(true)
    try {
      await apiClient.post('/transactions', {
        customer_id: customer?.id ?? null,
        discount_amount: discountAmount,
        notes: notes.trim() || null,
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          selling_price: item.sellingPrice,
        })),
      })
      showToast('Transaksi berhasil disimpan!', 'success')
      // Reset all
      setCart([])
      setCustomer(null)
      setNotes('')
      setDiscountAmount(0)
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        // Show first validation error in detail
        const firstMsg = Object.values(err.errors)[0]?.[0]
        showToast(firstMsg ?? err.message, 'error')
      } else {
        showToast(err instanceof Error ? err.message : 'Transaksi gagal', 'error')
      }
    } finally {
      setIsCheckingOut(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 max-w-screen-xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">🛒 Kasir / POS</h1>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* ══════════════════════════════════════════════════════════════════
            LEFT PANEL — Product search + cart
        ══════════════════════════════════════════════════════════════════ */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* ── Search bar ──────────────────────────────────────────────── */}
          <div ref={searchContainerRef} className="relative">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                placeholder="🔍 Cari produk (min. 2 huruf)..."
                className="flex-1 text-2xl border-2 border-gray-300 rounded-2xl px-5 py-4 focus:outline-none focus:border-yellow-400 transition"
              />
              <VoiceSearchButton onSearch={(text) => setSearchQuery(text)} />
              <button
                type="button"
                onClick={() => setShowBarcodeScanner((v) => !v)}
                className={`px-5 py-4 rounded-2xl text-2xl font-bold transition ${
                  showBarcodeScanner
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-800 text-white hover:bg-gray-700'
                }`}
                title={showBarcodeScanner ? 'Tutup scanner' : 'Scan barcode'}
              >
                📷
              </button>
            </div>

            {/* Search results dropdown */}
            {showDropdown && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border-2 border-gray-200 rounded-2xl shadow-xl overflow-hidden max-h-80 overflow-y-auto">
                {isSearching ? (
                  <div className="text-xl text-gray-500 px-6 py-5">⏳ Mencari...</div>
                ) : searchResults.length === 0 ? (
                  <div className="text-xl text-gray-500 px-6 py-5">
                    Produk tidak ditemukan
                  </div>
                ) : (
                  searchResults.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => selectProduct(product)}
                      className="w-full text-left px-6 py-4 hover:bg-yellow-50 border-b border-gray-100 last:border-0 transition"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xl font-semibold text-gray-900 truncate">
                            {product.name}
                          </p>
                          <p className="text-lg text-gray-500">
                            {product.size ? `${product.size} • ` : ''}
                            Stok: {formatQty(product.stock)} {product.unit}
                          </p>
                        </div>
                        <p className="text-xl font-bold text-yellow-600 shrink-0">
                          {formatRupiah(product.sellingPrice)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* ── Barcode scanner ─────────────────────────────────────────── */}
          {showBarcodeScanner && (
            <BarcodeScanner
              onDetected={handleBarcodeDetected}
              onClose={() => setShowBarcodeScanner(false)}
            />
          )}

          {/* ── Selected product staging card ───────────────────────────── */}
          {selectedProduct && (
            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-2xl font-bold text-gray-900 truncate">
                    {selectedProduct.name}
                  </p>
                  <p className="text-xl text-gray-600">
                    {selectedProduct.size && <span>{selectedProduct.size} • </span>}
                    Stok: {formatQty(selectedProduct.stock)} {selectedProduct.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="text-3xl text-gray-400 hover:text-red-500 transition shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Qty controls */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xl font-semibold text-gray-700">Jumlah:</span>
                <button
                  type="button"
                  onClick={() => setSelectedQty((q) => stepDown(q))}
                  className="w-12 h-12 bg-gray-200 hover:bg-gray-300 rounded-xl text-2xl font-bold transition"
                >
                  −
                </button>
                <input
                  type="number"
                  value={selectedQty}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    if (!isNaN(v) && v > 0) setSelectedQty(v)
                  }}
                  className="w-24 text-center text-2xl border-2 border-gray-300 rounded-xl py-2 focus:outline-none focus:border-yellow-400"
                  step="0.5"
                  min="0.5"
                />
                <button
                  type="button"
                  onClick={() => setSelectedQty((q) => stepUp(q))}
                  className="w-12 h-12 bg-gray-200 hover:bg-gray-300 rounded-xl text-2xl font-bold transition"
                >
                  +
                </button>
                {/* Preset qty buttons */}
                {([0.5, 1, 2, 5] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSelectedQty(preset)}
                    className={`px-4 py-2 rounded-xl text-xl font-semibold transition ${
                      selectedQty === preset
                        ? 'bg-yellow-400 text-black'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    {formatQty(preset)}
                  </button>
                ))}
              </div>

              {/* Editable sell price */}
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xl font-semibold text-gray-700">Harga Jual (Rp):</span>
                <input
                  type="number"
                  value={selectedPrice}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    setSelectedPrice(isNaN(v) ? 0 : Math.max(0, v))
                  }}
                  className="flex-1 min-w-0 text-2xl border-2 border-gray-300 rounded-xl px-4 py-2 focus:outline-none focus:border-yellow-400"
                  min={0}
                />
              </div>
              {selectedPrice < selectedProduct.minPrice && (
                <p className="text-lg text-red-600 font-medium">
                  ⚠️ Harga di bawah minimum ({formatRupiah(selectedProduct.minPrice)})
                </p>
              )}

              <button
                type="button"
                onClick={addToCart}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-black text-2xl font-bold py-4 rounded-2xl transition"
              >
                ➕ Tambah ke Keranjang
              </button>
            </div>
          )}

          {/* ── Cart ────────────────────────────────────────────────────── */}
          <div className="bg-white border-2 border-gray-200 rounded-2xl overflow-hidden">
            <div className="bg-gray-800 text-white px-6 py-3 flex items-center justify-between">
              <h2 className="text-2xl font-bold">🛒 Keranjang ({cart.length} item)</h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-lg text-red-300 hover:text-red-100 transition"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-14 text-gray-400">
                <p className="text-5xl mb-4">🛒</p>
                <p className="text-2xl">Keranjang masih kosong</p>
                <p className="text-xl mt-1">Cari produk di atas untuk mulai berjualan</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3 px-5 py-4">
                    {/* Name + price per unit */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xl font-semibold text-gray-900 truncate">
                        {item.product.name}
                      </p>
                      <p className="text-lg text-gray-500">
                        {formatRupiah(item.sellingPrice)} / {item.product.unit}
                      </p>
                    </div>

                    {/* Qty controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, stepDown(item.quantity))}
                        className="w-9 h-9 bg-gray-200 hover:bg-gray-300 rounded-lg text-xl font-bold transition"
                      >
                        −
                      </button>
                      <span className="text-xl font-semibold min-w-[2.5rem] text-center">
                        {formatQty(item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                        className="w-9 h-9 bg-gray-200 hover:bg-gray-300 rounded-lg text-xl font-bold transition"
                      >
                        +
                      </button>
                    </div>

                    {/* Subtotal */}
                    <p className="text-xl font-bold text-gray-900 shrink-0 min-w-[6rem] text-right">
                      {formatRupiah(item.subtotal)}
                    </p>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-2xl text-red-400 hover:text-red-600 transition shrink-0"
                      aria-label={`Hapus ${item.product.name}`}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            RIGHT PANEL — Customer, notes, discount, summary, checkout
        ══════════════════════════════════════════════════════════════════ */}
        <div className="w-full lg:w-96 shrink-0 space-y-4">
          {/* Customer */}
          <div className="bg-white border-2 border-gray-200 rounded-2xl p-5">
            <h3 className="text-xl font-bold text-gray-700 mb-3">👤 Pelanggan (Opsional)</h3>
            <CustomerDropdown value={customer} onChange={setCustomer} />
          </div>

          {/* Notes */}
          <div className="bg-white border-2 border-gray-200 rounded-2xl p-5">
            <h3 className="text-xl font-bold text-gray-700 mb-3">📝 Catatan</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full text-xl border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:border-yellow-400 transition resize-none"
              placeholder="Catatan transaksi (opsional)..."
            />
          </div>

          {/* Discount */}
          <QuickDiscountPanel
            subtotal={subtotal}
            value={discountAmount}
            onChange={setDiscountAmount}
          />

          {/* Order summary */}
          <div className="bg-white border-2 border-gray-200 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-center text-xl text-gray-600">
              <span>Subtotal</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between items-center text-xl text-red-600">
                <span>Diskon</span>
                <span>− {formatRupiah(discountAmount)}</span>
              </div>
            )}
            <div className="border-t-2 border-gray-200 pt-3 flex justify-between items-center">
              <span className="text-2xl font-bold text-gray-900">Total Bayar</span>
              <span className="text-3xl font-bold text-yellow-600">{formatRupiah(total)}</span>
            </div>
          </div>

          {/* Checkout button */}
          <button
            type="button"
            onClick={() => setShowCheckoutModal(true)}
            disabled={cart.length === 0 || isCheckingOut}
            className="w-full bg-yellow-400 hover:bg-yellow-500 active:bg-yellow-600 text-black text-3xl font-bold py-6 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {isCheckingOut ? '⏳ Memproses...' : '💳 CHECKOUT'}
          </button>
        </div>
      </div>

      {/* ── Checkout confirmation modal ──────────────────────────────────── */}
      {showCheckoutModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCheckoutModal(false)
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">✅ Konfirmasi Transaksi</h2>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-xl text-gray-600">
                <span>Jumlah item</span>
                <span>{cart.length} produk</span>
              </div>
              <div className="flex justify-between text-xl text-gray-600">
                <span>Subtotal</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xl text-red-600">
                  <span>Diskon</span>
                  <span>− {formatRupiah(discountAmount)}</span>
                </div>
              )}
              {customer && (
                <div className="flex justify-between text-xl text-gray-600">
                  <span>Pelanggan</span>
                  <span className="font-semibold">{customer.name}</span>
                </div>
              )}
              <div className="border-t-2 border-gray-200 pt-3 flex justify-between items-center">
                <span className="text-2xl font-bold text-gray-900">Total</span>
                <span className="text-3xl font-bold text-yellow-600">{formatRupiah(total)}</span>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xl font-bold py-4 rounded-2xl transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black text-xl font-bold py-4 rounded-2xl transition"
              >
                ✅ Konfirmasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

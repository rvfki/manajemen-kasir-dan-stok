'use client'

import { useState, useEffect, useRef } from 'react'
import { apiClient } from '@/lib/apiClient'
import type { Customer } from '@/lib/types'

interface Props {
  value: Customer | null
  onChange: (customer: Customer | null) => void
}

export function CustomerDropdown({ value, onChange }: Props) {
  const [search, setSearch] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [filtered, setFiltered] = useState<Customer[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Fetch all customers once on mount
  useEffect(() => {
    setIsLoading(true)
    apiClient
      .get<Customer[]>('/customers')
      .then((res) => {
        setCustomers(res.data)
        setFiltered(res.data)
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  // Client-side filter
  useEffect(() => {
    const q = search.toLowerCase().trim()
    if (!q) {
      setFiltered(customers)
    } else {
      setFiltered(
        customers.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.phone && c.phone.includes(q))
        )
      )
    }
  }, [search, customers])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const selectCustomer = (customer: Customer) => {
    onChange(customer)
    setSearch('')
    setIsOpen(false)
  }

  const clearCustomer = () => {
    onChange(null)
    setSearch('')
  }

  return (
    <div ref={containerRef} className="relative">
      {value ? (
        // ── Selected display ───────────────────────────────────────────────
        <div className="flex items-center justify-between bg-yellow-50 border-2 border-yellow-300 rounded-2xl px-5 py-3">
          <div>
            <p className="text-xl font-semibold text-gray-900">
              {value.name}
              {value.isSpecial && <span className="ml-2 text-yellow-500">⭐</span>}
            </p>
            {value.phone && <p className="text-lg text-gray-600">{value.phone}</p>}
          </div>
          <button
            type="button"
            onClick={clearCustomer}
            className="text-2xl text-gray-400 hover:text-red-500 transition ml-3"
            aria-label="Hapus pelanggan"
          >
            ✕
          </button>
        </div>
      ) : (
        // ── Search input + dropdown ────────────────────────────────────────
        <>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={isLoading ? '⏳ Memuat pelanggan...' : '🔍 Cari pelanggan...'}
            className="w-full text-xl border-2 border-gray-300 rounded-2xl px-5 py-3 focus:outline-none focus:border-yellow-400 transition"
            disabled={isLoading}
          />

          {isOpen && !isLoading && (
            <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border-2 border-gray-200 rounded-2xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="px-6 py-4 text-xl text-gray-500">Pelanggan tidak ditemukan</div>
              ) : (
                filtered.map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => selectCustomer(customer)}
                    className="w-full text-left px-6 py-4 hover:bg-yellow-50 border-b border-gray-100 last:border-0 transition"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xl font-semibold text-gray-900">{customer.name}</p>
                      {customer.isSpecial && (
                        <span className="text-yellow-500 text-lg font-semibold">⭐ Spesial</span>
                      )}
                    </div>
                    {customer.phone && (
                      <p className="text-lg text-gray-600">{customer.phone}</p>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

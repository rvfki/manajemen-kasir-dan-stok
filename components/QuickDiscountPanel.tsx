'use client'

import { useState, useEffect } from 'react'

interface Props {
  subtotal: number
  value: number
  onChange: (discountAmount: number) => void
}

const PRESET_PERCENTS = [0, 5, 10, 15, 20]

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

export function QuickDiscountPanel({ subtotal, value, onChange }: Props) {
  const [manualInput, setManualInput] = useState('')
  const [selectedPercent, setSelectedPercent] = useState<number | null>(0)

  // Keep manual input in sync when value is reset externally (e.g. after checkout)
  useEffect(() => {
    if (value === 0) {
      setManualInput('')
      setSelectedPercent(0)
    }
  }, [value])

  const applyPercent = (percent: number) => {
    setSelectedPercent(percent)
    const amount = Math.round((subtotal * percent) / 100)
    onChange(amount)
    setManualInput(amount > 0 ? String(amount) : '')
  }

  const handleManualChange = (raw: string) => {
    setManualInput(raw)
    setSelectedPercent(null)
    const num = parseFloat(raw)
    if (!isNaN(num) && num >= 0) {
      const capped = Math.min(num, subtotal)
      onChange(capped)
    } else if (raw === '' || raw === '0') {
      onChange(0)
    }
  }

  return (
    <div className="bg-white border-2 border-gray-200 rounded-2xl p-5 space-y-4">
      <h3 className="text-xl font-bold text-gray-700">🏷️ Diskon</h3>

      {/* Preset % buttons */}
      <div className="flex flex-wrap gap-2">
        {PRESET_PERCENTS.map((pct) => (
          <button
            key={pct}
            type="button"
            onClick={() => applyPercent(pct)}
            className={`px-4 py-2 rounded-xl text-xl font-semibold transition ${
              selectedPercent === pct
                ? 'bg-yellow-400 text-black shadow-sm'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            {pct}%
          </button>
        ))}
      </div>

      {/* Manual input */}
      <div>
        <label className="block text-xl font-semibold text-gray-700 mb-2">
          Nominal Diskon (Rp)
        </label>
        <input
          type="number"
          value={manualInput}
          onChange={(e) => handleManualChange(e.target.value)}
          className="w-full text-2xl border-2 border-gray-300 rounded-xl px-5 py-3 focus:outline-none focus:border-yellow-400 transition"
          placeholder="0"
          min="0"
          max={subtotal}
        />
        {value > subtotal && (
          <p className="text-lg text-red-500 mt-1">
            ⚠️ Diskon tidak boleh melebihi subtotal ({formatRupiah(subtotal)})
          </p>
        )}
      </div>

      {/* Active discount display */}
      {value > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-xl text-red-600 font-medium">Diskon aktif:</span>
          <span className="text-2xl font-bold text-red-600">− {formatRupiah(value)}</span>
        </div>
      )}
    </div>
  )
}

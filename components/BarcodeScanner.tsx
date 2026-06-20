'use client'

import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/library'

interface Props {
  onDetected: (code: string) => void
  onClose: () => void
}

export function BarcodeScanner({ onDetected, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<BrowserMultiFormatReader | null>(null)
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)
  // Track whether a detection has fired to avoid duplicate callbacks
  const detectedRef = useRef(false)

  useEffect(() => {
    const reader = new BrowserMultiFormatReader()
    readerRef.current = reader
    detectedRef.current = false

    ;(async () => {
      try {
        const devices = await reader.listVideoInputDevices()
        if (devices.length === 0) {
          setPermissionError('Tidak ada kamera yang ditemukan pada perangkat ini.')
          return
        }

        // Prefer rear camera
        const backCamera = devices.find((d) =>
          /back|rear|environment/i.test(d.label)
        )
        const deviceId = backCamera?.deviceId ?? devices[0].deviceId

        if (!videoRef.current) return
        setIsReady(true)

        await reader.decodeFromVideoDevice(deviceId, videoRef.current, (result, err) => {
          if (result && !detectedRef.current) {
            detectedRef.current = true
            reader.reset()
            onDetected(result.getText())
          }
          // Suppress noisy "not found in frame" errors
          void err
        })
      } catch (err: unknown) {
        const message =
          err instanceof Error && /permission|denied/i.test(err.message)
            ? 'Akses kamera ditolak. Izinkan akses kamera di pengaturan browser Anda.'
            : 'Gagal mengakses kamera. Pastikan browser mendukung akses kamera.'
        setPermissionError(message)
      }
    })()

    return () => {
      reader.reset()
    }
  }, [onDetected])

  return (
    <div className="bg-gray-900 border-2 border-gray-700 rounded-2xl overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 bg-gray-800">
        <p className="text-xl font-semibold text-white">📷 Scanner Barcode</p>
        <button
          type="button"
          onClick={onClose}
          className="text-2xl text-gray-300 hover:text-white transition"
          aria-label="Tutup scanner"
        >
          ✕
        </button>
      </div>

      {permissionError ? (
        <div className="text-center py-10 px-6">
          <p className="text-5xl mb-4">📵</p>
          <p className="text-xl text-red-400">{permissionError}</p>
          <button
            onClick={onClose}
            className="mt-6 bg-yellow-400 text-black text-xl font-bold px-6 py-3 rounded-2xl hover:bg-yellow-500 transition"
          >
            Tutup
          </button>
        </div>
      ) : (
        <div className="relative">
          <video
            ref={videoRef}
            className="w-full max-h-64 object-cover"
            autoPlay
            muted
            playsInline
          />

          {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
              <p className="text-2xl text-white animate-pulse">⏳ Memuat kamera...</p>
            </div>
          )}

          {/* Scan target overlay */}
          {isReady && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-52 h-36 border-4 border-yellow-400 rounded-xl opacity-80" />
            </div>
          )}
        </div>
      )}

      {!permissionError && (
        <div className="text-center py-3 bg-gray-900">
          <p className="text-lg text-gray-400">Arahkan kamera ke barcode produk</p>
        </div>
      )}
    </div>
  )
}

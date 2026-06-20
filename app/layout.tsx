import type { Metadata } from 'next'
import './globals.css'
import { Providers } from '@/components/Providers'
import { ToastNotification } from '@/components/ToastNotification'

export const metadata: Metadata = {
  title: 'POS Toko Material Ci Ali',
  description: 'Aplikasi kasir dan manajemen toko material bangunan',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Providers>
          {children}
          <ToastNotification />
        </Providers>
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import './globals.css'
import { ToastProvider } from './components/ui/ToastContainer'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Civic - The Digital Town Hall',
  description: 'Report and track civic issues with transparency and community impact tracking.',
  openGraph: {
    title: 'Civic',
    description: 'Report and track civic issues with transparency and community impact tracking.',
    url: 'https://civicpulse.app',
    siteName: 'Civic',
    type: 'website',
  },
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90" font-weight="bold" fill="%23003364">C</text></svg>',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" style={{ backgroundColor: '#f8f9fb' }}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="bg-surface text-on-surface" style={{ backgroundColor: '#f8f9fb' }}>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  )
}

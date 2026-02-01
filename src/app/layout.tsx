import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CBS Classmates',
  description: 'Find which classes your friends are taking at Columbia Business School',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  )
}

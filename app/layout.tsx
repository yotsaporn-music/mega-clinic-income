import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MEGA CLINIC — รายได้พนักงาน',
  description: 'ระบบตรวจสอบรายได้อื่น ๆ MEGA CLINIC',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  )
}

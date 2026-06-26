import { NextResponse } from 'next/server'
import { clearCookies } from '@/lib/auth'

export async function POST() {
  clearCookies()
  return NextResponse.json({ ok: true })
}

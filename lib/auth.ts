import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-dev-secret-change-in-production'
)

export type EmployeeSession = { type: 'employee'; code: string }
export type AdminSession = { type: 'admin'; username: string }
export type Session = EmployeeSession | AdminSession

const COOKIE_EMPLOYEE = 'mc_employee_session'
const COOKIE_ADMIN = 'mc_admin_session'

export async function signSession(payload: Session): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('8h')
    .sign(secret)
}

export async function verifySession(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, secret)
    return payload as unknown as Session
  } catch {
    return null
  }
}

export async function getEmployeeSession(): Promise<EmployeeSession | null> {
  const token = cookies().get(COOKIE_EMPLOYEE)?.value
  if (!token) return null
  const session = await verifySession(token)
  if (!session || session.type !== 'employee') return null
  return session
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const token = cookies().get(COOKIE_ADMIN)?.value
  if (!token) return null
  const session = await verifySession(token)
  if (!session || session.type !== 'admin') return null
  return session
}

export function setEmployeeCookie(token: string) {
  cookies().set(COOKIE_EMPLOYEE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: '/',
  })
}

export function setAdminCookie(token: string) {
  cookies().set(COOKIE_ADMIN, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 8,
    path: '/',
  })
}

export function clearCookies() {
  cookies().delete(COOKIE_EMPLOYEE)
  cookies().delete(COOKIE_ADMIN)
}

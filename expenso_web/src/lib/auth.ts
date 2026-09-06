export interface AuthUser {
  id: number
  name: string
  email: string
  role: 'admin' | 'user'
  is_active: boolean
  created_at: string
}

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export function getUser(): AuthUser | null {
  const raw = localStorage.getItem('user')
  return raw ? (JSON.parse(raw) as AuthUser) : null
}

export function getToken(): string | null {
  return localStorage.getItem('token')
}

export function isAdmin(): boolean {
  return getUser()?.role === 'admin'
}

export function isLoggedIn(): boolean {
  return !!getToken()
}

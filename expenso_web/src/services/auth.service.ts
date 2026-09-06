import { api } from '../lib/api'
import { saveSession, clearSession } from '../lib/auth'
import type { User } from '../types'

export async function login(email: string, password: string, deviceName = 'Web Browser') {
  const { data } = await api.post('/auth/login', { email, password, device_name: deviceName })
  saveSession(data.data.token, data.data.user)
  return data.data as { token: string; user: User }
}

export async function register(name: string, email: string, password: string, passwordConfirmation: string) {
  const { data } = await api.post('/auth/register', {
    name, email, password,
    password_confirmation: passwordConfirmation,
    device_name: 'Web Browser',
  })
  return data.data as { token: string; user: User }
}

export async function logout() {
  try { await api.post('/auth/logout') } catch (_) {}
  clearSession()
}

export async function getProfile() {
  const { data } = await api.get('/user/profile')
  return data.data as User
}

export async function updateProfile(payload: {
  name?: string
  current_password?: string
  password?: string
  password_confirmation?: string
}) {
  const { data } = await api.put('/user/profile', payload)
  return data.data as User
}

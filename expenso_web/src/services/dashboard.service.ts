import { api } from '../lib/api'
import type { DashboardData } from '../types'

export async function getDashboard() {
  const { data } = await api.get('/dashboard')
  return data.data as DashboardData
}

import { api } from '../lib/api'
import type { Category } from '../types'

export async function getCategories(isActive?: boolean) {
  const params = isActive !== undefined ? { is_active: isActive ? 1 : 0 } : {}
  const { data } = await api.get('/categories', { params })
  return data.data as Category[]
}

export async function createCategory(payload: { name: string; icon: string; color: string }) {
  const { data } = await api.post('/categories', payload)
  return data.data as Category
}

export async function updateCategory(id: number, payload: Partial<{ name: string; icon: string; color: string }>) {
  const { data } = await api.put(`/categories/${id}`, payload)
  return data.data as Category
}

export async function deleteCategory(id: number) {
  await api.delete(`/categories/${id}`)
}

export async function toggleCategory(id: number) {
  const { data } = await api.patch(`/categories/${id}/toggle`)
  return data.data as Category
}

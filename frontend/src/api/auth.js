import apiClient from './client'

export async function register(email, password, fullName, role = 'feldsher') {
  const { data } = await apiClient.post('/auth/register', {
    email,
    password,
    full_name: fullName,
    role,
  })
  return data
}

export async function login(email, password) {
  const { data } = await apiClient.post('/auth/login', { email, password })
  localStorage.setItem('access_token', data.access_token)
  localStorage.setItem('user_role', data.role)
  if (data.full_name) {
    localStorage.setItem('user_full_name', data.full_name)
  } else {
    localStorage.removeItem('user_full_name')
  }
  return data
}

export async function getCurrentUser() {
  const { data } = await apiClient.get('/users/me')
  return data
}

export function logout() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('user_role')
  localStorage.removeItem('user_full_name')
}

// Роль текущего пользователя, взятая из localStorage без похода на сервер —
// используется для мгновенного скрытия/показа разделов сайта в навигации.
export function getStoredRole() {
  return localStorage.getItem('user_role')
}

export function getStoredFullName() {
  return localStorage.getItem('user_full_name')
}

export const ROLE_FELDSHER = 'feldsher'
export const ROLE_DOCTOR = 'doctor'

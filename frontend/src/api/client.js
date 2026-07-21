import axios from 'axios'

// В деве прокси Vite перенаправляет /api на localhost:8000 (см. vite.config.js).
// В проде (Vercel) нужно явно указать адрес задеплоенного бэкенда через
// переменную окружения VITE_API_URL, например: https://feldsher-backend.onrender.com/api
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// Автоматически добавляем токен авторизации, если он есть
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Если сервер отвечает 401 (токен истёк/невалиден) — чистим локальный токен
// и уводим на /login, а не показываем пользователю сырую ошибку API.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user_role')
      localStorage.removeItem('user_full_name')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default apiClient

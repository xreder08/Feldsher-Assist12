import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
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

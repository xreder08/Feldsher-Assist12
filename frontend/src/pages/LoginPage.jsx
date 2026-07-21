import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import AuthLayout from '../components/AuthLayout'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError('Неверный email или пароль')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Feldsher Assist"
      title="Второе мнение врача — в кармане у фельдшера"
      description="Триаж по клиническим протоколам для тех, кто принимает решения там, где до ближайшей больницы 400 километров."
      stats={[
        { value: '7.5 млн', label: 'человек в сельской местности РК' },
        { value: '<6 / км²', label: 'плотность населения' },
      ]}
    >
      <p className="eyebrow">Вход</p>
      <h2>С возвращением</h2>
      <p className="subtitle">Войдите в кабинет — фельдшера или врача-куратора — чтобы продолжить работу.</p>

      <form onSubmit={handleSubmit}>
        <div className="field-row">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field-row">
          <label htmlFor="password">Пароль</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Входим…' : 'Войти'}
        </button>

        {error && <p className="error">{error}</p>}
      </form>

      <p className="switch-link">
        Ещё нет кабинета? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </AuthLayout>
  )
}

export default LoginPage

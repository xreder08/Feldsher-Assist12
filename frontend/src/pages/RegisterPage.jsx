import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import AuthLayout from '../components/AuthLayout'
import { useI18n } from '../i18n/I18nContext'

function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('feldsher')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { t } = useI18n()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(email, password, fullName, role)
      navigate('/login')
    } catch (err) {
      setError('Не удалось зарегистрироваться. Возможно, email уже занят.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Feldsher Assist"
      title="Триаж по протоколам Минздрава, а не по догадке"
      description="Кабинет фельдшера: быстрая оценка неотложных состояний и журнал обращений в одном месте."
      stats={[
        { value: '6', label: 'клинических протоколов на старте' },
        { value: '< 1 мин', label: 'на оценку одного случая' },
      ]}
    >
      <p className="eyebrow">Регистрация</p>
      <h2>Создать кабинет</h2>
      <p className="subtitle">Укажите имя, email и роль — начнём работу за минуту.</p>

      <form onSubmit={handleSubmit}>
        <div className="field-row">
          <label>{t('role_field_label')}</label>
          <div className="role-picker" role="radiogroup" aria-label={t('role_field_label')}>
            <label className={`role-option${role === 'feldsher' ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="feldsher"
                checked={role === 'feldsher'}
                onChange={() => setRole('feldsher')}
              />
              <span className="role-option-title">{t('role_feldsher_option')}</span>
              <span className="role-option-hint">{t('role_feldsher_hint')}</span>
            </label>
            <label className={`role-option${role === 'doctor' ? ' is-selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="doctor"
                checked={role === 'doctor'}
                onChange={() => setRole('doctor')}
              />
              <span className="role-option-title">{t('role_doctor_option')}</span>
              <span className="role-option-hint">{t('role_doctor_hint')}</span>
            </label>
          </div>
        </div>

        <div className="field-row">
          <label htmlFor="fullName">Имя</label>
          <input
            id="fullName"
            type="text"
            placeholder="Айгуль Сериковна"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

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
            placeholder="Минимум 8 символов"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Создаём…' : 'Зарегистрироваться'}
        </button>

        {error && <p className="error">{error}</p>}
      </form>

      <p className="switch-link">
        Уже есть кабинет? <Link to="/login">Войти</Link>
      </p>
    </AuthLayout>
  )
}

export default RegisterPage

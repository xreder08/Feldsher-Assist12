import { Routes, Route, Link, NavLink, Navigate, useNavigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import TriagePage from './pages/TriagePage'
import HospitalDashboardPage from './pages/HospitalDashboardPage'
import PatientsPage from './pages/PatientsPage'
import PatientDetailPage from './pages/PatientDetailPage'
import ConsultationsPage from './pages/ConsultationsPage'
import DoctorDashboardPage from './pages/DoctorDashboardPage'
import ChronicPage from './pages/ChronicPage'
import PulseMark from './components/PulseMark'
import { logout, getStoredRole, getStoredFullName, ROLE_DOCTOR, ROLE_FELDSHER } from './api/auth'
import { useI18n, LanguageSwitcher } from './i18n/I18nContext'

function isAuthed() {
  return Boolean(localStorage.getItem('access_token'))
}

function RequireAuth({ children }) {
  return isAuthed() ? children : <Navigate to="/login" replace />
}

/** Пропускает дальше только пользователей с нужной ролью. Неавторизованных
 * отправляет на /login, авторизованных не с той ролью — на страницу
 * "доступ ограничен" вместо чужого раздела сайта. */
function RequireRole({ role, children }) {
  const { t } = useI18n()
  if (!isAuthed()) return <Navigate to="/login" replace />
  if (getStoredRole() !== role) {
    return (
      <div className="access-denied-page">
        <div className="card result-placeholder">
          <h2>{t('access_denied_title')}</h2>
          <p>{role === ROLE_DOCTOR ? t('access_denied_doctor') : t('access_denied_feldsher')}</p>
          <Link to="/" className="switch-link">{t('access_denied_back')}</Link>
        </div>
      </div>
    )
  }
  return children
}

function App() {
  const navigate = useNavigate()
  const authed = isAuthed()
  const role = getStoredRole()
  const fullName = getStoredFullName()
  const isFeldsher = authed && role === ROLE_FELDSHER
  const isDoctor = authed && role === ROLE_DOCTOR
  const { t } = useI18n()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="app">
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <PulseMark color="#4de3f0" />
          {t('brand')}
        </Link>

        <div className="navbar-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
            {t('nav_home')}
          </NavLink>
          {isFeldsher && (
            <NavLink to="/triage" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_triage')}
            </NavLink>
          )}
          {isFeldsher && (
            <NavLink to="/patients" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_patients')}
            </NavLink>
          )}
          {isFeldsher && (
            <NavLink to="/chronic" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_chronic')}
            </NavLink>
          )}
          {isFeldsher && (
            <NavLink to="/consultations" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_consultations')}
            </NavLink>
          )}
          {isDoctor && (
            <NavLink to="/hospital" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_hospital')}
            </NavLink>
          )}
          {isDoctor && (
            <NavLink to="/doctor" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
              {t('nav_doctor')}
            </NavLink>
          )}
          {authed ? (
            <>
              <span className={`role-badge is-${role}`}>
                {role === ROLE_DOCTOR ? t('role_badge_doctor') : t('role_badge_feldsher')}
                {fullName ? ` · ${fullName}` : ''}
              </span>
              <button className="secondary nav-logout" onClick={handleLogout}>
                {t('nav_logout')}
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                {t('nav_login')}
              </NavLink>
              <Link to="/register" className="nav-cta">{t('nav_register')}</Link>
            </>
          )}
          <LanguageSwitcher />
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/triage"
          element={
            <RequireRole role={ROLE_FELDSHER}>
              <TriagePage />
            </RequireRole>
          }
        />
        <Route
          path="/hospital"
          element={
            <RequireRole role={ROLE_DOCTOR}>
              <HospitalDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="/doctor"
          element={
            <RequireRole role={ROLE_DOCTOR}>
              <DoctorDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="/patients"
          element={
            <RequireRole role={ROLE_FELDSHER}>
              <PatientsPage />
            </RequireRole>
          }
        />
        <Route
          path="/patients/:id"
          element={
            <RequireRole role={ROLE_FELDSHER}>
              <PatientDetailPage />
            </RequireRole>
          }
        />
        <Route
          path="/chronic"
          element={
            <RequireRole role={ROLE_FELDSHER}>
              <ChronicPage />
            </RequireRole>
          }
        />
        <Route
          path="/consultations"
          element={
            <RequireRole role={ROLE_FELDSHER}>
              <ConsultationsPage />
            </RequireRole>
          }
        />
      </Routes>

      <footer className="app-footer">
        <div className="app-footer-left">
          <span>© {new Date().getFullYear()} Feldsher Assist</span>
          <span className="app-footer-divider">|</span>
          <span>Хакатон eHealth</span>
        </div>
        <span className="app-footer-status">Работает офлайн</span>
      </footer>
    </div>
  )
}

export default App

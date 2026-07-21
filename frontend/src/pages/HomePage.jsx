import { Link } from 'react-router-dom'
import SeverityIcon from '../components/SeverityIcon'
import { getStoredRole, ROLE_DOCTOR } from '../api/auth'

function HomePage() {
  const isDoctor = Boolean(localStorage.getItem('access_token')) && getStoredRole() === ROLE_DOCTOR
  const primaryTo = isDoctor ? '/doctor' : '/triage'
  const primaryLabel = isDoctor ? 'Вопросы фельдшеров' : 'Начать триаж'
  const secondaryTo = isDoctor ? '/hospital' : '/patients'
  const secondaryLabel = isDoctor ? 'Приёмный покой' : 'Реестр пациентов'

  return (
    <>
      <section className="home-hero">
        <p className="eyebrow">Офлайн-ядро активно</p>
        <h1>Триаж-помощник<br />для фельдшера ФАП</h1>
        <p className="lead">
          Фельдшер в селе часто принимает решения один, без врача рядом и без связи
          с ближайшей больницей за 400–500 км. Feldsher Assist переводит клинические
          протоколы Минздрава в понятную оценку по трём цветам — и подсказывает,
          что делать дальше.
        </p>
        <div className="home-hero-actions">
          <Link to={primaryTo} className="btn-primary" style={{ textDecoration: 'none' }}>
            {primaryLabel}
          </Link>
          <Link to={secondaryTo} className="btn-outline" style={{ textDecoration: 'none' }}>
            {secondaryLabel}
          </Link>
        </div>
      </section>

      <div className="home-cards">
        <div className="home-card corner-card is-red">
          <div className="home-card-meta">
            <span>ЖИЗНЕУГРОЖАЮЩИЙ</span>
            <span>R-01</span>
          </div>
          <h3><SeverityIcon level="red" /> Красный</h3>
          <p>Угроза жизни — немедленная эвакуация, чёткий чек-лист действий до приезда бригады.</p>
          <div className="home-card-bar"><span /></div>
          <Link to={primaryTo} className="home-card-link">Открыть протокол →</Link>
        </div>
        <div className="home-card corner-card is-yellow">
          <div className="home-card-meta">
            <span>ТРЕБУЕТ ВНИМАНИЯ</span>
            <span>Y-02</span>
          </div>
          <h3><SeverityIcon level="yellow" /> Жёлтый</h3>
          <p>Требует внимания — конкретные шаги наблюдения и срок повторной оценки.</p>
          <div className="home-card-bar"><span /></div>
          <Link to={primaryTo} className="home-card-link">Открыть протокол →</Link>
        </div>
        <div className="home-card corner-card is-green">
          <div className="home-card-meta">
            <span>СТАБИЛЬНО</span>
            <span>G-03</span>
          </div>
          <h3><SeverityIcon level="green" /> Зелёный</h3>
          <p>Можно вести на месте — стандартная схема и признаки для повторного обращения.</p>
          <div className="home-card-bar"><span /></div>
          <Link to={primaryTo} className="home-card-link">Открыть протокол →</Link>
        </div>
      </div>

      <div className="home-features">
        <div className="home-feature corner-card">
          <div className="home-feature-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3v12M12 15l-4-4M12 15l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="home-feature-label">Офлайн-режим</p>
            <h3>Работает без связи</h3>
          </div>
          <p>
            Протоколы и движок триажа хранятся локально на устройстве фельдшера
            и работают полностью офлайн. Экстренные вызовы встают в очередь и уходят,
            как только появляется связь.
          </p>
          <div className="home-feature-stats">
            <div>
              <span className="stat-value">7</span>
              <span className="stat-label">Протоколов офлайн</span>
            </div>
            <div>
              <span className="stat-value">RU / KK</span>
              <span className="stat-label">Языка интерфейса</span>
            </div>
          </div>
        </div>

        <div className="home-feature corner-card is-accent">
          <div className="home-feature-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <p className="home-feature-label">Голосовой ввод</p>
            <h3>Диктовка симптомов</h3>
          </div>
          <p>
            Заполняйте ФИО и список симптомов голосом — фраза автоматически
            сопоставляется с чекбоксами протокола, руки остаются свободными
            для осмотра пациента.
          </p>
          <div className="home-feature-stats">
            <div>
              <span className="stat-value">2</span>
              <span className="stat-label">Поля с диктовкой</span>
            </div>
            <div>
              <span className="stat-value">Web Speech</span>
              <span className="stat-label">Требует сеть браузера</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default HomePage

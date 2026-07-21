import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPatients } from '../api/patients'
import SeverityIcon from '../components/SeverityIcon'

export default function PatientsPage() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    listPatients()
      .then(setPatients)
      .catch(() => setError('Не удалось загрузить список пациентов.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="triage-page">
      <div className="triage-header">
        <span className="eyebrow">Пациенты</span>
        <h1>Мои пациенты</h1>
        <p className="lead">История осмотров по каждому пациенту.</p>
      </div>

      {loading && <p className="hint">Загрузка...</p>}
      {error && <div className="error">{error}</div>}

      {!loading && patients.length === 0 && (
        <div className="card result-placeholder"><p>Пока нет ни одного пациента. Он появится здесь после первого триажа.</p></div>
      )}

      <div className="calls-list">
        {patients.map((p) => (
          <Link to={`/patients/${p.id}`} key={p.id} className="card call-card patient-row">
            <div className="call-card-header">
              {p.last_level ? (
                <div className={`badge is-${p.last_level}`}>
                  <SeverityIcon level={p.last_level} size={14} />
                  последний осмотр
                </div>
              ) : (
                <span className="hint">осмотров ещё не было</span>
              )}
              <span className="call-time">{p.encounters_count} осмотр(ов)</span>
            </div>
            <h2>{p.full_name}</h2>
            <p className="call-meta">
              {p.age ? `${p.age} лет · ` : ''}
              {p.village || 'село не указано'}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}

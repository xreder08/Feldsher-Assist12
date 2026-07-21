import { useEffect, useRef, useState } from 'react'
import { getHospitalCalls, updateCallStatus } from '../api/emergency'
import SeverityIcon from '../components/SeverityIcon'

const STATUS_LABELS = {
  sent: 'Новый вызов',
  accepted: 'Принят',
  en_route: 'Бригада в пути',
  arrived: 'Бригада на месте',
  cancelled: 'Отменён',
}

const NEXT_STATUS = {
  sent: { next: 'accepted', label: 'Принять вызов' },
  accepted: { next: 'en_route', label: 'Бригада выехала' },
  en_route: { next: 'arrived', label: 'Прибыли на место' },
}

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'только что'
  if (mins < 60) return `${mins} мин назад`
  const hours = Math.floor(mins / 60)
  return `${hours} ч ${mins % 60} мин назад`
}

export default function HospitalDashboardPage() {
  const [calls, setCalls] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const timerRef = useRef(null)

  async function fetchCalls() {
    try {
      const data = await getHospitalCalls()
      setCalls(data)
      setError('')
    } catch (err) {
      setError('Не удалось загрузить вызовы. Проверьте, что бэкенд запущен.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCalls()
    timerRef.current = setInterval(fetchCalls, 4000)
    return () => clearInterval(timerRef.current)
  }, [])

  async function handleAdvance(call) {
    const step = NEXT_STATUS[call.status]
    if (!step) return
    setUpdatingId(call.id)
    try {
      await updateCallStatus(call.id, step.next)
      await fetchCalls()
    } catch (err) {
      setError('Не удалось обновить статус вызова.')
    } finally {
      setUpdatingId(null)
    }
  }

  const activeCalls = calls.filter((c) => c.status !== 'arrived')
  const arrivedCalls = calls.filter((c) => c.status === 'arrived')

  return (
    <div className="hospital-page">
      <div className="triage-header">
        <span className="eyebrow">Приёмный покой</span>
        <h1>Экстренные вызовы</h1>
        <p className="lead">
          Список обновляется автоматически каждые несколько секунд. Красные вызовы — угроза
          жизни, требуют немедленной реакции бригады.
        </p>
      </div>

      {loading && <p className="hint">Загрузка вызовов...</p>}
      {error && <div className="error">{error}</div>}

      {!loading && activeCalls.length === 0 && (
        <div className="card result-placeholder">
          <p>Активных вызовов нет.</p>
        </div>
      )}

      <div className="calls-list">
        {activeCalls.map((call) => (
          <div key={call.id} className={`card call-card is-${call.level}`}>
            <div className="call-card-header">
              <div className={`badge is-${call.level}`}>
                <SeverityIcon level={call.level} size={14} />
                {STATUS_LABELS[call.status] || call.status}
              </div>
              <span className="call-time">{timeAgo(call.created_at)}</span>
            </div>

            <h2>{call.patient_name}</h2>
            <p className="call-meta">
              {call.patient_age ? `${call.patient_age} лет · ` : ''}
              {call.village || 'село не указано'} · {call.protocol_name}
            </p>

            {call.reasons?.length > 0 && (
              <ul className="call-reasons">
                {call.reasons.map((reason, i) => (
                  <li key={i}>{reason}</li>
                ))}
              </ul>
            )}

            {call.prep_checklist?.length > 0 && (
              <div className="prep-block">
                <h4>Подготовить пока едет бригада:</h4>
                <ul className="prep-checklist">
                  {call.prep_checklist.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {NEXT_STATUS[call.status] && (
              <button
                type="button"
                onClick={() => handleAdvance(call)}
                disabled={updatingId === call.id}
              >
                {updatingId === call.id ? 'Обновляем...' : NEXT_STATUS[call.status].label}
              </button>
            )}
          </div>
        ))}
      </div>

      {arrivedCalls.length > 0 && (
        <>
          <h3 className="calls-archive-title">Завершённые</h3>
          <div className="calls-list is-archive">
            {arrivedCalls.map((call) => (
              <div key={call.id} className="card call-card is-archived">
                <div className="call-card-header">
                  <div className="badge is-green">{STATUS_LABELS[call.status]}</div>
                  <span className="call-time">{timeAgo(call.created_at)}</span>
                </div>
                <h2>{call.patient_name}</h2>
                <p className="call-meta">{call.village || 'село не указано'} · {call.protocol_name}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

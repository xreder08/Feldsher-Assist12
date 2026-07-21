import { useEffect, useState } from 'react'
import { getDoctorConsultations, answerConsultation } from '../api/consultations'

export default function DoctorDashboardPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [drafts, setDrafts] = useState({})
  const [sendingId, setSendingId] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      setItems(await getDoctorConsultations())
      setError('')
    } catch {
      setError('Не удалось загрузить вопросы. Проверьте, что бэкенд запущен и обновлён.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [])

  async function handleAnswer(id) {
    const answer = (drafts[id] || '').trim()
    if (!answer) return
    setSendingId(id)
    try {
      await answerConsultation(id, { answer })
      setDrafts((prev) => ({ ...prev, [id]: '' }))
      await load()
    } finally {
      setSendingId(null)
    }
  }

  const pending = items.filter((i) => i.status === 'pending')
  const answered = items.filter((i) => i.status === 'answered')

  return (
    <div className="triage-page">
      <div className="triage-header">
        <span className="eyebrow">Врач-куратор</span>
        <h1>Вопросы от фельдшеров</h1>
        <p className="lead">Отвечайте, когда есть возможность — фельдшер увидит ответ, не дожидаясь его в моменте.</p>
      </div>

      {loading && <p className="hint">Загрузка...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && pending.length === 0 && (
        <div className="card result-placeholder"><p>Новых вопросов нет.</p></div>
      )}

      <div className="calls-list">
        {pending.map((c) => (
          <div key={c.id} className="card call-card is-yellow">
            <div className="call-card-header">
              <div className="badge is-yellow">Ожидает ответа</div>
              <span className="call-time">{new Date(c.created_at).toLocaleString('ru-RU')}</span>
            </div>
            <h2>{c.patient_name}</h2>
            <p className="call-meta">{c.protocol_name || ''}</p>
            <p><strong>Вопрос:</strong> {c.question}</p>
            {c.photo_base64 && <img src={c.photo_base64} alt="Фото от фельдшера" className="consultation-photo" />}
            <div className="field-row">
              <textarea
                rows={3}
                value={drafts[c.id] || ''}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                placeholder="Ваш ответ..."
              />
              <button type="button" onClick={() => handleAnswer(c.id)} disabled={sendingId === c.id}>
                {sendingId === c.id ? 'Отправляем...' : 'Отправить ответ'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {answered.length > 0 && (
        <>
          <h3 className="calls-archive-title">Отвеченные</h3>
          <div className="calls-list is-archive">
            {answered.map((c) => (
              <div key={c.id} className="card call-card is-archived">
                <h2>{c.patient_name}</h2>
                <p><strong>Вопрос:</strong> {c.question}</p>
                {c.photo_base64 && <img src={c.photo_base64} alt="Фото от фельдшера" className="consultation-photo" />}
                <p><strong>Ответ:</strong> {c.answer}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

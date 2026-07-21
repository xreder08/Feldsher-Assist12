import { useEffect, useState } from 'react'
import { getMyConsultations } from '../api/consultations'

export default function ConsultationsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    try {
      setItems(await getMyConsultations())
      setError('')
    } catch {
      setError('Не удалось загрузить вопросы врачу. Проверьте, что бэкенд запущен и обновлён.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="triage-page">
      <div className="triage-header">
        <span className="eyebrow">Второе мнение</span>
        <h1>Мои вопросы врачу</h1>
        <p className="lead">Асинхронно — не нужно ждать ответа, чтобы продолжать работать.</p>
      </div>

      {loading && <p className="hint">Загрузка...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && items.length === 0 && (
        <div className="card result-placeholder"><p>Вопросов пока нет. Задать можно со страницы пациента.</p></div>
      )}

      <div className="calls-list">
        {items.map((c) => (
          <div key={c.id} className="card call-card">
            <div className="call-card-header">
              <div className={`badge ${c.status === 'answered' ? 'is-green' : 'is-yellow'}`}>
                {c.status === 'answered' ? 'Отвечено' : 'Ожидает ответа'}
              </div>
              <span className="call-time">{new Date(c.created_at).toLocaleString('ru-RU')}</span>
            </div>
            <h2>{c.patient_name}</h2>
            <p className="call-meta">{c.protocol_name || ''}</p>
            <p><strong>Вопрос:</strong> {c.question}</p>
            {c.photo_base64 && <img src={c.photo_base64} alt="Фото, отправленное врачу" className="consultation-photo" />}
            {c.answer && (
              <div className="prep-block">
                <h4>Ответ врача{c.doctor_name ? ` (${c.doctor_name})` : ''}:</h4>
                <p>{c.answer}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

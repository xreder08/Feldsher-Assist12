import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPatientDetail } from '../api/patients'
import { askConsultation } from '../api/consultations'
import SeverityIcon from '../components/SeverityIcon'
import PhotoCapture from '../components/PhotoCapture'

export default function PatientDetailPage() {
  const { id } = useParams()
  const [patient, setPatient] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const [askingEncounterId, setAskingEncounterId] = useState(null)
  const [question, setQuestion] = useState('')
  const [photo, setPhoto] = useState(null)
  const [sending, setSending] = useState(false)
  const [sentIds, setSentIds] = useState({})

  useEffect(() => {
    getPatientDetail(id)
      .then(setPatient)
      .catch(() => setError('Не удалось загрузить карточку пациента.'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleAsk(encounterId) {
    if (!question.trim()) return
    setSending(true)
    try {
      await askConsultation({ patientId: Number(id), encounterId, question: question.trim(), photoBase64: photo })
      setSentIds((prev) => ({ ...prev, [encounterId]: true }))
      setAskingEncounterId(null)
      setQuestion('')
      setPhoto(null)
    } catch {
      setError('Не удалось отправить вопрос врачу.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <p className="hint">Загрузка...</p>
  if (error) return <div className="error">{error}</div>
  if (!patient) return null

  return (
    <div className="triage-page">
      <Link to="/patients" className="hint">← ко всем пациентам</Link>
      <div className="triage-header">
        <span className="eyebrow">Пациент</span>
        <h1>{patient.full_name}</h1>
        <p className="lead">
          {patient.age ? `${patient.age} лет · ` : ''}
          {patient.village || 'село не указано'}
        </p>
      </div>

      <h3 className="calls-archive-title">История осмотров</h3>

      {patient.encounters.length === 0 && (
        <div className="card result-placeholder"><p>Осмотров пока не было.</p></div>
      )}

      <div className="calls-list">
        {patient.encounters.map((enc) => (
          <div key={enc.id} className={`card call-card is-${enc.level}`}>
            <div className="call-card-header">
              <div className={`badge is-${enc.level}`}>
                <SeverityIcon level={enc.level} size={14} />
                {enc.level_label}
              </div>
              <span className="call-time">{new Date(enc.created_at).toLocaleString('ru-RU')}</span>
            </div>
            <h2>{enc.protocol_name}</h2>

            {enc.reasons?.length > 0 && (
              <ul className="call-reasons">
                {enc.reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            )}

            <div className="prep-block">
              {sentIds[enc.id] ? (
                <p className="hint">✅ Вопрос отправлен врачу, ответ появится в разделе «Консультации».</p>
              ) : askingEncounterId === enc.id ? (
                <div className="field-row">
                  <textarea
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Что смущает в этом случае? Опишите вопрос для врача..."
                  />
                  <PhotoCapture value={photo} onChange={setPhoto} />
                  <div className="triage-actions">
                    <button type="button" onClick={() => handleAsk(enc.id)} disabled={sending}>
                      {sending ? 'Отправляем...' : 'Отправить врачу'}
                    </button>
                    <button type="button" className="secondary" onClick={() => { setAskingEncounterId(null); setPhoto(null) }}>
                      Отмена
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="secondary" onClick={() => setAskingEncounterId(enc.id)}>
                  🩺 Спросить второе мнение у врача
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

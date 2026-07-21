import { useEffect, useState } from 'react'
import { listChronic, createChronic, markChecked } from '../api/chronic'
import { listPatients } from '../api/patients'

function daysUntil(dateStr) {
  const diff = new Date(dateStr).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export default function ChronicPage() {
  const [items, setItems] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [patientId, setPatientId] = useState('')
  const [condition, setCondition] = useState('')
  const [notes, setNotes] = useState('')
  const [nextDate, setNextDate] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    try {
      const [chronicList, patientList] = await Promise.all([listChronic(), listPatients()])
      setItems(chronicList)
      setPatients(patientList)
    } catch {
      setError('Не удалось загрузить реестр.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e) {
    e.preventDefault()
    if (!patientId || !condition.trim() || !nextDate) return
    setSubmitting(true)
    try {
      await createChronic({
        patientId: Number(patientId),
        conditionName: condition.trim(),
        notes: notes.trim() || null,
        nextCheckupAt: new Date(nextDate).toISOString(),
      })
      setPatientId('')
      setCondition('')
      setNotes('')
      setNextDate('')
      setShowForm(false)
      await load()
    } catch {
      setError('Не удалось добавить запись.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleChecked(id) {
    const next = new Date()
    next.setDate(next.getDate() + 30) // по умолчанию следующий визит через месяц
    await markChecked(id, next.toISOString())
    await load()
  }

  return (
    <div className="triage-page">
      <div className="triage-header">
        <span className="eyebrow">Реестр</span>
        <h1>Хронические больные</h1>
        <p className="lead">Чтобы диабетики и гипертоники не выпадали из вида между обострениями.</p>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <p className="hint">Загрузка...</p>}

      {!showForm && (
        <button type="button" onClick={() => setShowForm(true)} style={{ marginBottom: 'var(--space-4)' }}>
          + Добавить в реестр
        </button>
      )}

      {showForm && (
        <form className="card triage-form" onSubmit={handleCreate} style={{ marginBottom: 'var(--space-6)' }}>
          <div className="field-row">
            <label>Пациент</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
              <option value="">— выберите пациента —</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>
          </div>
          <div className="field-row">
            <label>Диагноз</label>
            <input value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="Сахарный диабет 2 типа" />
          </div>
          <div className="field-row">
            <label>Заметка</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="необязательно" />
          </div>
          <div className="field-row">
            <label>Дата следующего визита</label>
            <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
          </div>
          <div className="triage-actions">
            <button type="submit" disabled={submitting}>{submitting ? 'Сохраняем...' : 'Сохранить'}</button>
            <button type="button" className="secondary" onClick={() => setShowForm(false)}>Отмена</button>
          </div>
        </form>
      )}

      {!loading && items.length === 0 && (
        <div className="card result-placeholder"><p>Реестр пуст.</p></div>
      )}

      <div className="calls-list">
        {items.map((item) => {
          const days = daysUntil(item.next_checkup_at)
          const overdue = days < 0
          return (
            <div key={item.id} className={`card call-card ${overdue ? 'is-red' : days <= 3 ? 'is-yellow' : 'is-green'}`}>
              <div className="call-card-header">
                <div className={`badge ${overdue ? 'is-red' : days <= 3 ? 'is-yellow' : 'is-green'}`}>
                  {overdue ? `Просрочено на ${Math.abs(days)} дн.` : `Через ${days} дн.`}
                </div>
                <span className="call-time">{new Date(item.next_checkup_at).toLocaleDateString('ru-RU')}</span>
              </div>
              <h2>{item.patient_name}</h2>
              <p className="call-meta">{item.condition_name}{item.notes ? ` · ${item.notes}` : ''}</p>
              <button type="button" onClick={() => handleChecked(item.id)}>✅ Визит состоялся</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

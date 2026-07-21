import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { runAssessment } from '../api/triage'
import { createPatient } from '../api/patients'
import { createEmergencyCall } from '../api/emergency'
import SeverityIcon from '../components/SeverityIcon'
import { listProtocols, getProtocolDetailLocal, getPrepChecklist } from '../offline/protocols'
import { assessLocal } from '../offline/triageEngine'
import { enqueue, trySync, isOnline, getQueueSize } from '../offline/queue'
import DosageCalculator from '../components/DosageCalculator'
import VoiceButton from '../components/VoiceButton'
import SpeakButton from '../components/SpeakButton'
import { matchSymptoms } from '../voice/symptomMatcher'
import { useI18n } from '../i18n/I18nContext'

// Метаданные протоколов (названия/подписи) всегда берём из локального
// словаря offline/protocols.js — он единственный источник переводов (ru/kk)
// и, по договорённости в комментариях самого файла, держится в синхронизации
// с бэкендом вручную. Это не про офлайн-режим отдельно: так форма всегда
// показывает корректный язык, а не сваливается обратно в русский, когда есть
// сеть. Сама отправка оценки (runAssessment) всё равно идёт на бэкенд по id.

// Синк офлайн-очереди: досоздаёт пациента -> осмотр -> (если нужно) вызов больницы.
async function syncTriageEpisode(payload) {
  const patient = await createPatient({ fullName: payload.fullName, village: payload.village })
  const data = await runAssessment({
    protocolId: payload.protocolId,
    symptoms: payload.symptoms,
    vitals: payload.vitals,
    patientId: patient.id,
  })
  if (payload.wantsEmergencyCall) {
    await createEmergencyCall({ patientId: patient.id, encounterId: data.encounter_id })
  }
}

export default function TriagePage() {
  const { t, lang } = useI18n()
  const [protocols, setProtocols] = useState([])
  const [protocolId, setProtocolId] = useState('')
  const [protocol, setProtocol] = useState(null)

  const [symptoms, setSymptoms] = useState({})
  const [vitals, setVitals] = useState({})

  const [patientName, setPatientName] = useState('')
  const [village, setVillage] = useState('')
  const [patientId, setPatientId] = useState(null)

  const [loadingProtocols, setLoadingProtocols] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [isOfflineResult, setIsOfflineResult] = useState(false)

  const [emergencyStatus, setEmergencyStatus] = useState(null) // null | 'sending' | 'sent' | 'error' | 'queued'
  const [radioSummary, setRadioSummary] = useState(null)

  const [online, setOnline] = useState(isOnline())
  const [queueSize, setQueueSize] = useState(getQueueSize())

  function refreshQueueSize() {
    setQueueSize(getQueueSize())
  }

  async function syncNow() {
    const res = await trySync({ triage_episode: syncTriageEpisode })
    refreshQueueSize()
    return res
  }

  useEffect(() => {
    function handleOnline() {
      setOnline(true)
      syncNow()
    }
    function handleOffline() {
      setOnline(false)
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    if (isOnline()) syncNow()
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    // Список протоколов и их подписи всегда локальные (см. комментарий выше
    // про источник переводов) — не нужен запрос, форма готова мгновенно.
    setProtocols(listProtocols(lang))
    setLoadingProtocols(false)
  }, [lang])

  // Если сменили язык интерфейса прямо во время заполнения формы — обновляем
  // подписи текущего протокола, не сбрасывая уже введённые значения.
  useEffect(() => {
    if (protocolId) {
      setProtocol(getProtocolDetailLocal(protocolId, lang))
    }
  }, [lang, protocolId])

  function handleProtocolChange(id) {
    setProtocolId(id)
    setResult(null)
    setError('')
    setSymptoms({})
    setVitals({})
    setVoiceMatchedIds([])
    if (!id) {
      setProtocol(null)
      return
    }
    const detail = getProtocolDetailLocal(id, lang)
    setProtocol(detail)
    const initialVitals = {}
    Object.keys(detail?.vitals || {}).forEach((key) => {
      initialVitals[key] = ''
    })
    setVitals(initialVitals)
  }

  // Голосовой ввод симптомов: сопоставляем продиктованную фразу с подписями
  // симптомов текущего протокола и включаем совпавшие чекбоксы.
  const [voiceMatchedIds, setVoiceMatchedIds] = useState([])
  function handleSymptomsVoiceResult(text) {
    if (!protocol?.symptoms) return
    const matchedIds = matchSymptoms(text, protocol.symptoms)
    if (matchedIds.length === 0) {
      setVoiceMatchedIds([])
      return
    }
    setSymptoms((prev) => {
      const next = { ...prev }
      matchedIds.forEach((id) => {
        next[id] = true
      })
      return next
    })
    setVoiceMatchedIds(matchedIds)
  }

  function toggleSymptom(id) {
    setSymptoms((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function updateVital(id, value) {
    setVitals((prev) => ({ ...prev, [id]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    setEmergencyStatus(null)
    setRadioSummary(null)
    setIsOfflineResult(false)

    if (!protocolId) {
      setError(t('err_choose_protocol'))
      return
    }

    if (!patientName.trim()) {
      setError(t('err_need_name'))
      return
    }

    const selectedSymptoms = Object.entries(symptoms)
      .filter(([, checked]) => checked)
      .map(([id]) => id)

    const cleanVitals = {}
    Object.entries(vitals).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        const n = Number(value)
        cleanVitals[key] = Number.isNaN(n) ? value : n
      }
    })

    setSubmitting(true)

    // Нет сети — сразу считаем локально, ничего на сервер не шлём.
    if (!isOnline()) {
      const data = assessLocal(protocolId, selectedSymptoms, cleanVitals, protocol?.name || protocolId)
      setResult(data)
      setIsOfflineResult(true)
      setSubmitting(false)
      return
    }

    try {
      let currentPatientId = patientId
      if (!currentPatientId) {
        const patient = await createPatient({ fullName: patientName.trim(), village: village.trim() || null })
        currentPatientId = patient.id
        setPatientId(patient.id)
      }

      const data = await runAssessment({
        protocolId,
        symptoms: selectedSymptoms,
        vitals: cleanVitals,
        patientId: currentPatientId,
      })
      setResult(data)
    } catch (err) {
      // Запрос не прошёл (сеть моргнула прямо во время отправки) — считаем локально
      // и кладём в очередь на досинк, вместо того чтобы просто показать ошибку.
      const data = assessLocal(protocolId, selectedSymptoms, cleanVitals, protocol?.name || protocolId)
      setResult(data)
      setIsOfflineResult(true)
    } finally {
      setSubmitting(false)
    }
  }

  function queueCurrentEpisode(wantsEmergencyCall) {
    const selectedSymptoms = Object.entries(symptoms)
      .filter(([, checked]) => checked)
      .map(([id]) => id)
    const cleanVitals = {}
    Object.entries(vitals).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        const n = Number(value)
        cleanVitals[key] = Number.isNaN(n) ? value : n
      }
    })
    enqueue({
      type: 'triage_episode',
      payload: {
        fullName: patientName.trim(),
        village: village.trim() || null,
        protocolId,
        symptoms: selectedSymptoms,
        vitals: cleanVitals,
        wantsEmergencyCall,
      },
    })
    refreshQueueSize()
  }

  function buildRadioSummary() {
    const lines = [
      `ФИО: ${patientName.trim()}`,
      village.trim() ? `Село: ${village.trim()}` : null,
      `Протокол: ${result.protocol_name}`,
      `Уровень: ${result.level_label}`,
      'Обоснование:',
      ...result.reasons.map((r) => `— ${r}`),
    ].filter(Boolean)
    return lines.join('\n')
  }

  async function handleEmergencyCall() {
    if (!result) return

    if (!isOnline()) {
      // Сети нет — не притворяемся, что вызов ушёл. Готовим текст для рации/телефона
      // и кладём весь эпизод в очередь, чтобы досинкнуть вызов сам, как появится связь.
      queueCurrentEpisode(true)
      setRadioSummary(buildRadioSummary())
      setEmergencyStatus('queued')
      return
    }

    if (!patientId) {
      // Пациент был оценён офлайн и ещё не создан на сервере — досоздаём сейчас.
      setEmergencyStatus('sending')
      try {
        const patient = await createPatient({ fullName: patientName.trim(), village: village.trim() || null })
        setPatientId(patient.id)
        await createEmergencyCall({ patientId: patient.id, encounterId: result.encounter_id })
        setEmergencyStatus('sent')
      } catch (err) {
        queueCurrentEpisode(true)
        setRadioSummary(buildRadioSummary())
        setEmergencyStatus('queued')
      }
      return
    }

    setEmergencyStatus('sending')
    try {
      await createEmergencyCall({ patientId, encounterId: result.encounter_id })
      setEmergencyStatus('sent')
    } catch (err) {
      queueCurrentEpisode(true)
      setRadioSummary(buildRadioSummary())
      setEmergencyStatus('queued')
    }
  }

  function handleReset() {
    setResult(null)
    setSymptoms({})
    setPatientName('')
    setVillage('')
    setPatientId(null)
    setEmergencyStatus(null)
    setRadioSummary(null)
    setIsOfflineResult(false)
    const resetVitals = {}
    Object.keys(protocol?.vitals || {}).forEach((key) => {
      resetVitals[key] = ''
    })
    setVitals(resetVitals)
  }

  return (
    <div className="triage-page">
      <div className="triage-header">
        <span className="eyebrow">{t('triage_eyebrow')}</span>
        <h1>{t('triage_title')}</h1>
        <p className="lead">{t('triage_lead')}</p>
      </div>

      {!online && (
        <div className="offline-banner">
          {t('offline_banner')}
          {queueSize > 0 && ` ${t('offline_queue_suffix')} ${queueSize}.`}
        </div>
      )}
      {online && queueSize > 0 && (
        <div className="offline-banner is-syncing">
          {t('syncing_banner')} ({queueSize})
        </div>
      )}

      <div className="triage-layout">
        <form className="triage-form card" onSubmit={handleSubmit}>
          <div className="field-row">
            <label htmlFor="patient-name">{t('field_patient_name')}</label>
            <div className="input-with-voice">
              <input
                id="patient-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Иванов Иван Иванович"
                disabled={Boolean(patientId)}
              />
              {!patientId && (
                <VoiceButton onFinalResult={(text) => setPatientName((prev) => (prev ? `${prev} ${text}` : text))} />
              )}
            </div>
          </div>

          <div className="field-row">
            <label htmlFor="patient-village">{t('field_village')}</label>
            <div className="input-with-voice">
              <input
                id="patient-village"
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder={t('field_village_optional')}
                disabled={Boolean(patientId)}
              />
              {!patientId && (
                <VoiceButton onFinalResult={(text) => setVillage((prev) => (prev ? `${prev} ${text}` : text))} />
              )}
            </div>
          </div>

          <div className="field-row">
            <label htmlFor="protocol-select">{t('field_protocol')}</label>
            <select
              id="protocol-select"
              value={protocolId}
              onChange={(e) => handleProtocolChange(e.target.value)}
              disabled={loadingProtocols}
            >
              <option value="">
                {loadingProtocols ? t('loading') : t('protocol_placeholder')}
              </option>
              {protocols.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {protocol && <p className="protocol-description">{protocol.description}</p>}
          </div>

          {loadingDetail && <p className="hint">{t('loading_protocol_fields')}</p>}

          {protocol && !loadingDetail && (
            <>
              {Object.keys(protocol.vitals || {}).length > 0 && (
                <fieldset className="vitals-group">
                  <legend>{t('vitals_legend')}</legend>
                  <div className="vitals-grid">
                    {Object.entries(protocol.vitals).map(([key, meta]) => (
                      <div className="field-row" key={key}>
                        <label htmlFor={`vital-${key}`}>
                          {meta.label} {meta.unit ? `(${meta.unit})` : ''}
                        </label>
                        <input
                          id={`vital-${key}`}
                          type="number"
                          step="any"
                          value={vitals[key] ?? ''}
                          onChange={(e) => updateVital(key, e.target.value)}
                          placeholder={meta.unit || ''}
                        />
                      </div>
                    ))}
                  </div>
                </fieldset>
              )}

              {protocol.symptoms?.length > 0 && (
                <fieldset className="symptoms-group">
                  <div className="symptoms-legend-row">
                    <legend>{t('symptoms_legend')}</legend>
                    <VoiceButton onFinalResult={handleSymptomsVoiceResult} className="voice-btn-inline" />
                  </div>
                  <p className="hint voice-hint">{t('voice_symptoms_hint')}</p>
                  {voiceMatchedIds.length > 0 && (
                    <p className="voice-matched-note">
                      {t('voice_matched')}{' '}
                      {voiceMatchedIds
                        .map((id) => protocol.symptoms.find((s) => s.id === id)?.label)
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  <div className="symptoms-list">
                    {protocol.symptoms.map((s) => (
                      <label
                        className={`symptom-check${voiceMatchedIds.includes(s.id) ? ' is-voice-matched' : ''}`}
                        key={s.id}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(symptoms[s.id])}
                          onChange={() => toggleSymptom(s.id)}
                        />
                        <span>{s.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {protocolId === 'child_fever' && <DosageCalculator />}

              <div className="triage-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? t('btn_assessing') : t('btn_assess')}
                </button>
                <button type="button" className="secondary" onClick={handleReset} disabled={submitting}>
                  {t('btn_reset')}
                </button>
              </div>
            </>
          )}

          {error && <div className="error">{error}</div>}
        </form>

        <div className="triage-result-panel">
          {!result && (
            <div className="result-placeholder card">
              <p>{t('result_placeholder')}</p>
            </div>
          )}

          {result && (
            <div className={`verdict-card card is-${result.level}`}>
              {isOfflineResult && (
                <div className="offline-tag">{t('offline_computed')}</div>
              )}
              <div className="verdict-badge-row">
                <div className={`badge is-${result.level} verdict-badge`}>
                  <SeverityIcon level={result.level} size={15} />
                  {t(`level_${result.level}`)}
                </div>
                <div className="verdict-actions">
                  <SpeakButton
                    text={[
                      `${t(`level_${result.level}`)}. ${protocol?.name || result.protocol_name}.`,
                      ...(result.reasons || []),
                      ...(result.recommendations || []),
                    ].join('. ')}
                  />
                  {patientId && (
                    <Link to={`/patients/${patientId}`} className="ask-doctor-link">
                      🩺 {t('ask_doctor_link')}
                    </Link>
                  )}
                </div>
              </div>
              <h2>{protocol?.name || result.protocol_name}</h2>

              {lang === 'kk' && (result.reasons?.length > 0 || result.recommendations?.length > 0) && (
                <p className="clinical-lang-note">{t('clinical_text_ru_only')}</p>
              )}

              {result.reasons?.length > 0 && (
                <div className="verdict-section">
                  <h3>{t('reasons_title')}</h3>
                  <ul>
                    {result.reasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.recommendations?.length > 0 && (
                <div className="verdict-section">
                  <h3>{t('recommendations_title')}</h3>
                  <ul>
                    {result.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.level === 'red' && (
                <div className="emergency-section">
                  {emergencyStatus === 'sent' && (
                    <>
                      <div className="emergency-sent">{t('emergency_sent')}</div>
                      <ul className="prep-checklist">
                        {getPrepChecklist(protocolId, lang).map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </>
                  )}

                  {emergencyStatus === 'queued' && (
                    <>
                      <div className="emergency-queued">{t('emergency_queued')}</div>
                      <pre className="radio-summary">{radioSummary}</pre>
                    </>
                  )}

                  {(emergencyStatus === null || emergencyStatus === 'sending' || emergencyStatus === 'error') && (
                    <button
                      type="button"
                      className="emergency-button"
                      onClick={handleEmergencyCall}
                      disabled={emergencyStatus === 'sending'}
                    >
                      {emergencyStatus === 'sending' ? t('emergency_sending') : t('emergency_button')}
                    </button>
                  )}
                  {emergencyStatus === 'error' && (
                    <div className="error">{t('emergency_error')}</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

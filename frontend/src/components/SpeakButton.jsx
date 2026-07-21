import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

// Озвучка вердикта триажа (Web Speech Synthesis). Актуально когда руки заняты
// (перчатки, давящая повязка, за рулём) — фельдшер слушает вместо чтения.
// Работает офлайн в большинстве браузеров (голос уже установлен в ОС),
// поэтому это не дубликат VoiceButton (тот — ввод речи, этот — вывод).
function supported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export default function SpeakButton({ text, className = '' }) {
  const { t, bcp47 } = useI18n()
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  if (!supported()) return null

  function toggle() {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    if (!text) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = bcp47
    utter.rate = 0.95
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utter)
    setSpeaking(true)
  }

  return (
    <button
      type="button"
      className={`voice-btn speak-btn${speaking ? ' is-listening' : ''} ${className}`}
      onClick={toggle}
      title={speaking ? t('speak_stop') : t('speak_start')}
      aria-label={speaking ? t('speak_stop') : t('speak_start')}
    >
      {speaking ? '⏹️' : '🔊'}
    </button>
  )
}

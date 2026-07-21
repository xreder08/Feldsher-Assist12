import { useVoiceInput } from '../voice/useVoiceInput'
import { useI18n } from '../i18n/I18nContext'

const ERROR_KEY = {
  not_supported: 'voice_not_supported',
  permission_denied: 'voice_permission_denied',
  no_speech: null, // тишина — не ошибка, ничего не показываем
  recognition_error: 'voice_error_generic',
}

// Кнопка-микрофон. onFinalResult(text) вызывается, когда распознавание
// фразы завершено. Если браузер не поддерживает Web Speech API, кнопка не
// исчезает молча — остаётся видимой, но неактивной, с подсказкой почему
// (иначе непонятно, куда делась ожидаемая функция).
export default function VoiceButton({ onFinalResult, className = '' }) {
  const { t, bcp47 } = useI18n()
  const { listening, error, transcript, start, stop, supported } = useVoiceInput({
    lang: bcp47,
    onResult: (text, isFinal) => {
      if (isFinal && text) onFinalResult?.(text)
    },
  })

  const errorKey = ERROR_KEY[error]
  const title = !supported
    ? t('voice_not_supported')
    : listening
      ? t('voice_listening')
      : errorKey
        ? t(errorKey)
        : t('voice_start')

  return (
    <div className={`voice-btn-wrap ${className}`}>
      <button
        type="button"
        className={`voice-btn${listening ? ' is-listening' : ''}${!supported ? ' is-disabled' : ''}`}
        onClick={supported ? (listening ? stop : start) : undefined}
        disabled={!supported}
        title={title}
        aria-label={title}
      >
        {listening ? '🔴' : '🎙️'}
        {errorKey && <span className="voice-error-dot" />}
      </button>
      {errorKey && <span className="voice-error-text">{t(errorKey)}</span>}
      {!errorKey && (listening || transcript) && (
        <span className="voice-transcript-text">
          {listening ? `${t('voice_hearing')} ${transcript || '…'}` : transcript}
        </span>
      )}
    </div>
  )
}

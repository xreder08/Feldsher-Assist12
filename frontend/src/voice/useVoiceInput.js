import { useCallback, useEffect, useRef, useState } from 'react'

// Обёртка над Web Speech API (SpeechRecognition / webkitSpeechRecognition).
// ВАЖНО: это браузерная функция, а не офлайн-фича — в Chrome распознавание
// уходит на сервера Google, то есть без интернета микрофон работать не будет.
// Поэтому кнопка голосового ввода — опциональное удобство поверх обычных
// полей/чекбоксов, а не замена им: форму всегда можно заполнить руками.

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function isVoiceInputSupported() {
  return Boolean(getRecognitionCtor())
}

// onResult(transcript, isFinal) вызывается по мере распознавания.
export function useVoiceInput({ lang = 'ru-RU', onResult } = {}) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const [transcript, setTranscript] = useState('')
  const recognitionRef = useRef(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
    }
  }, [])

  const start = useCallback(() => {
    // Защита от повторного запуска, если предыдущая сессия ещё не закрылась
    // (например, двойной клик) — иначе браузер бросает InvalidStateError.
    if (recognitionRef.current && listening) return

    const Ctor = getRecognitionCtor()
    if (!Ctor) {
      setError('not_supported')
      return
    }
    setError('')
    setTranscript('')
    const recognition = new Ctor()
    recognition.lang = lang
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.continuous = false

    recognition.onresult = (event) => {
      let transcriptText = ''
      let isFinal = false
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcriptText += event.results[i][0].transcript
        if (event.results[i].isFinal) isFinal = true
      }
      // Показываем распознанный текст всегда, даже если он ни с чем не
      // совпал по смыслу дальше — иначе непонятно, услышал ли микрофон
      // что-то вообще, или просто не сработало сопоставление.
      setTranscript(transcriptText.trim())
      onResultRef.current?.(transcriptText.trim(), isFinal)
    }
    recognition.onerror = (event) => {
      // 'no-speech' — не ошибка по сути (пауза/тишина), не пугаем фельдшера
      // тем же сообщением, что при отказе в доступе к микрофону.
      setError(event?.error === 'not-allowed' ? 'permission_denied' : event?.error === 'no-speech' ? 'no_speech' : 'recognition_error')
      setListening(false)
      recognitionRef.current = null
    }
    recognition.onend = () => {
      setListening(false)
      recognitionRef.current = null
    }

    recognitionRef.current = recognition
    setListening(true)
    try {
      recognition.start()
    } catch {
      // InvalidStateError и т.п. — сессия не запустилась, откатываем состояние,
      // чтобы кнопка не осталась залипшей в режиме "слушаю".
      setListening(false)
      recognitionRef.current = null
      setError('recognition_error')
    }
  }, [lang, listening])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
    setListening(false)
  }, [])

  return { listening, error, transcript, start, stop, supported: isVoiceInputSupported() }
}

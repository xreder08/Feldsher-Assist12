import { useRef } from 'react'
import { useI18n } from '../i18n/I18nContext'

const MAX_DIM = 1000 // сжимаем перед base64 — иначе фото с камеры телефона весит по 3-5МБ

function downscale(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()
    reader.onload = () => { img.src = reader.result }
    reader.onerror = reject
    img.onload = () => {
      const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.7))
    }
    img.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Фото прямо с камеры (capture="environment" открывает камеру на телефоне,
// а не только галерею) — прикладывается к вопросу врачу: рана, сыпь, ЭКГ-лента,
// упаковка препарата. Сжимается на устройстве, чтобы не заваливать канал в
// сёлах со слабой связью.
export default function PhotoCapture({ value, onChange }) {
  const { t } = useI18n()
  const inputRef = useRef(null)

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      onChange(await downscale(file))
    } catch {
      // тихо игнорируем — фото необязательное поле
    }
    e.target.value = ''
  }

  return (
    <div className="photo-attach-row">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFile}
      />
      {value ? (
        <div className="photo-preview-wrap">
          <img src={value} alt="" className="photo-preview" />
          <button type="button" className="photo-remove-btn" onClick={() => onChange(null)} title={t('photo_remove')}>×</button>
        </div>
      ) : (
        <button type="button" className="secondary" onClick={() => inputRef.current?.click()}>
          📷 {t('photo_attach')}
        </button>
      )}
      {!value && <span className="photo-attach-hint">{t('photo_hint')}</span>}
    </div>
  )
}

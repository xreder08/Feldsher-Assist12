import { createContext, useContext, useEffect, useState } from 'react'
import { LANGS, translate } from './translations'

const STORAGE_KEY = 'feldsher_lang'
const I18nContext = createContext(null)

function readInitialLang() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && LANGS[saved]) return saved
  return 'ru'
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(readInitialLang)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang)
    document.documentElement.setAttribute('lang', lang)
  }, [lang])

  function t(key) {
    return translate(lang, key)
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t, bcp47: LANGS[lang].bcp47 }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n должен использоваться внутри I18nProvider')
  return ctx
}

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="lang-switch" title={t('lang_switch')} role="group" aria-label={t('lang_switch')}>
      {Object.values(LANGS).map((l) => (
        <button
          key={l.code}
          type="button"
          className={`lang-switch-btn${lang === l.code ? ' is-active' : ''}`}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

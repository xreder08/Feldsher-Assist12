// Простое сопоставление продиктованного текста с симптомами протокола по
// ключевым словам. Это не NLP и не медицинский классификатор — эвристика
// «есть ли в фразе значимые слова из подписи симптома», рассчитанная на то,
// что фельдшер говорит фразами, близкими к формулировкам протокола
// ("холодный пот", "суық тер" и т.п.). Ложные срабатывания фельдшер видит
// сразу — все совпадения подсвечиваются и чекбоксы можно снять/добавить руками.

const STOP_WORDS = new Set([
  // русский
  'и', 'в', 'на', 'с', 'по', 'не', 'или', 'без', 'при', 'от', 'до', 'из', 'за',
  'более', 'менее', 'после', 'только',
  // казахский (частицы/послелоги, которые не несут смысла для сопоставления)
  'мен', 'пен', 'бен', 'да', 'де', 'та', 'те', 'бар', 'жоқ', 'кейін', 'дейін',
])

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[.,!?;:()«»"']/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
}

// Возвращает id симптомов, чьи подписи достаточно пересекаются со словами
// в transcript.
export function matchSymptoms(transcript, symptoms) {
  const spoken = new Set(normalize(transcript))
  if (spoken.size === 0) return []

  const matches = []
  for (const symptom of symptoms) {
    const labelWords = normalize(symptom.label)
    if (labelWords.length === 0) continue
    let hits = 0
    for (const w of labelWords) {
      // частичное совпадение слова (учитывает падежные окончания в ru/kk)
      const found = [...spoken].some((sw) => sw.startsWith(w.slice(0, Math.max(4, w.length - 2))) || w.startsWith(sw.slice(0, Math.max(4, sw.length - 2))))
      if (found) hits += 1
    }
    const ratio = hits / labelWords.length
    if (hits > 0 && (ratio >= 0.5 || hits >= 2)) {
      matches.push(symptom.id)
    }
  }
  return matches
}

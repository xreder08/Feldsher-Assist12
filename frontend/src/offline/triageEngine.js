// Локальная копия app/services/triage_engine.py. Та же rule-based логика,
// без ИИ и без сети — работает полностью офлайн на устройстве фельдшера.

const LEVEL_LABELS = {
  red: 'Красный — угроза жизни',
  yellow: 'Жёлтый — требует внимания',
  green: 'Зелёный — можно вести на месте',
}

const ORDER = { green: 0, yellow: 1, red: 2 }

function has(s, ...ids) {
  return ids.some((id) => s.has(id))
}

function num(v, key) {
  const val = v[key]
  return typeof val === 'number' ? val : null
}

export function assessLocal(protocolId, symptoms, vitals, protocolName) {
  const s = new Set(symptoms)
  const v = vitals || {}
  const reasons = []
  const recs = []
  let level = 'green'

  function escalate(newLevel, reason) {
    if (ORDER[newLevel] > ORDER[level]) level = newLevel
    reasons.push(reason)
  }

  if (protocolId === 'chest_pain') {
    if (has(s, 'pain_over_20min', 'radiates_arm_jaw', 'sweating')) {
      escalate('red', 'Боль >20 мин с иррадиацией и/или холодным потом — классика ОКС')
    }
    if (has(s, 'shortness_of_breath')) {
      escalate('red', 'Одышка в покое на фоне боли в груди')
    }
    const spo2 = num(v, 'spo2')
    if (spo2 !== null && spo2 < 94) escalate('red', `Сатурация ${spo2}% ниже нормы`)
    const sbp = num(v, 'systolic_bp')
    if (sbp !== null && sbp < 90) escalate('red', `Систолическое давление ${sbp} — признак шока`)
    if (level === 'red') {
      recs.push(
        'Немедленно вызвать скорую / организовать эвакуацию',
        'Обеспечить покой, не давать двигаться самостоятельно',
        'Постоянно наблюдать за сознанием и дыханием до приезда бригады'
      )
    } else if (has(s, 'history_cardiac', 'nausea') && !has(s, 'pain_on_exertion_only')) {
      escalate('yellow', 'Есть кардиологический анамнез или тошнота без явных red flags')
      recs.push('Связаться со специалистом для консультации в течение часа', 'Контролировать давление и пульс каждые 15-20 минут')
    } else {
      recs.push('Наблюдение на месте, повторная оценка при усилении боли', 'Обучить пациента когда немедленно обращаться повторно')
    }
  } else if (protocolId === 'stroke') {
    const fastSigns = has(s, 'face_droop', 'arm_weakness', 'speech_slurred')
    if (fastSigns && has(s, 'sudden_onset')) {
      escalate('red', 'Положительный FAST-тест с внезапным началом — подозрение на инсульт')
      recs.push(
        'Немедленная эвакуация в стационар с возможностью КТ — счёт идёт на минуты',
        'Зафиксировать точное время начала симптомов — критично для лечения',
        'Не давать есть и пить (риск нарушения глотания)'
      )
    } else if (fastSigns) {
      escalate('red', 'Есть признаки FAST, время начала неизвестно/отдалённое — всё равно эвакуация')
      recs.push('Экстренная эвакуация в стационар', 'Зафиксировать все наблюдаемые симптомы')
    } else if (has(s, 'severe_headache', 'vision_loss')) {
      escalate('yellow', 'Внезапная сильная головная боль или потеря зрения без явного FAST')
      recs.push('Срочная консультация специалиста', 'Наблюдать за появлением новых неврологических симптомов')
    } else {
      recs.push('Наблюдение, повторная оценка по FAST при любых изменениях')
    }
  } else if (protocolId === 'child_fever') {
    if (has(s, 'unable_to_drink', 'vomits_everything', 'convulsions', 'lethargic', 'stiff_neck', 'rash_not_fading')) {
      escalate('red', 'Есть общий опасный признак по критериям ВОЗ (IMCI) — угроза жизни')
    }
    if (has(s, 'difficulty_breathing')) escalate('red', 'Затруднённое дыхание у ребёнка')
    if (has(s, 'age_under_3m')) escalate('red', 'Возраст младше 3 месяцев с лихорадкой — всегда экстренная эвакуация')
    const temp = num(v, 'temperature')
    if (temp !== null && temp >= 39.5) escalate('yellow', `Температура ${temp}°C — высокая лихорадка`)
    if (level === 'red') {
      recs.push(
        'Экстренная эвакуация ребёнка в стационар',
        'Не давать никаких лекарств без консультации, кроме жаропонижающего по весу',
        'Контролировать дыхание и сознание постоянно до приезда бригады'
      )
    } else if (level === 'yellow') {
      recs.push('Обильное питьё, физическое охлаждение, жаропонижающее по возрасту/весу', 'Повторный осмотр через 4-6 часов или раньше при ухудшении')
    } else {
      recs.push('Стандартный уход при лихорадке на дому', 'Обучить родителей опасным признакам для повторного обращения')
    }
  } else if (protocolId === 'pregnancy_danger') {
    if (has(s, 'vaginal_bleeding', 'convulsions_pregnant', 'severe_abdominal_pain', 'reduced_fetal_movement')) {
      escalate('red', 'Один из ключевых danger signs ВОЗ для беременных')
    }
    if (has(s, 'severe_headache_vision', 'severe_swelling')) {
      escalate('red', 'Признаки, подозрительные на преэклампсию (головная боль/зрение/отёк)')
    }
    const sbp = num(v, 'systolic_bp')
    const dbp = num(v, 'diastolic_bp')
    if ((sbp !== null && sbp >= 140) || (dbp !== null && dbp >= 90)) {
      escalate('red', `Давление ${sbp}/${dbp} — подозрение на гипертензию беременных`)
    }
    if (has(s, 'labor_signs') && has(s, 'gestation_weeks_lt37')) {
      escalate('red', 'Признаки родов при сроке менее 37 недель — преждевременные роды')
    } else if (has(s, 'labor_signs')) {
      escalate('yellow', 'Признаки начала родов при доношенном сроке')
    }
    if (level === 'red') {
      recs.push(
        'Немедленная эвакуация в акушерский стационар / вызов санавиации',
        'Уложить на левый бок, контролировать давление каждые 15 минут',
        'Подготовить данные: срок беременности, число беременностей/родов, аллергии'
      )
    } else if (level === 'yellow') {
      recs.push('Срочная консультация акушера в ближайшие часы', 'Наблюдение за динамикой симптомов')
    } else {
      recs.push('Плановое наблюдение по графику женской консультации')
    }
  } else if (protocolId === 'trauma_bleeding') {
    if (has(s, 'heavy_bleeding_uncontrolled', 'penetrating_wound', 'pale_cold_skin')) {
      escalate('red', 'Неконтролируемое кровотечение / проникающее ранение / признаки шока')
    }
    if (has(s, 'head_injury_loc', 'difficulty_breathing_trauma')) {
      escalate('red', 'Травма головы с потерей сознания или нарушение дыхания')
    }
    if (has(s, 'open_fracture', 'high_energy_mechanism')) {
      escalate('yellow', 'Открытый перелом или высокоэнергетический механизм травмы')
    }
    const sbp = num(v, 'systolic_bp')
    if (sbp !== null && sbp < 90) escalate('red', `Давление ${sbp} — признак травматического шока`)
    if (level === 'red') {
      recs.push(
        'Немедленная эвакуация, экстренный вызов скорой/санавиации',
        'Остановить кровотечение давящей повязкой/жгутом по протоколу, зафиксировать время наложения',
        'Не поить, не кормить, минимизировать перемещение при подозрении на травму позвоночника'
      )
    } else if (level === 'yellow') {
      recs.push('Иммобилизация повреждённой конечности', 'Организовать транспортировку в ближайшие часы')
    } else {
      recs.push('Обработка раны на месте по стандартной схеме', 'Наблюдение за признаками инфицирования')
    }
  } else if (protocolId === 'adult_infection') {
    const redFlags = has(s, 'new_confusion', 'not_passed_urine', 'mottled_skin', 'breathless_at_rest', 'feels_like_dying')
    if (redFlags) escalate('red', 'Присутствует sepsis red flag — высокий риск тяжёлой инфекции/сепсиса')
    const temp = num(v, 'temperature')
    const rr = num(v, 'resp_rate')
    const hr = num(v, 'heart_rate')
    const sbp = num(v, 'systolic_bp')
    const spo2 = num(v, 'spo2')
    if (temp !== null && (temp >= 39.5 || temp < 36) && ((rr !== null && rr >= 25) || (hr !== null && hr >= 130) || (sbp !== null && sbp <= 90))) {
      escalate('red', 'Сочетание температурной реакции с нарушением витальных показателей')
    }
    if (spo2 !== null && spo2 < 92) escalate('red', `Сатурация ${spo2}% — дыхательная недостаточность`)
    if (level !== 'red' && has(s, 'rigors', 'localized_infection_signs') && has(s, 'immunocompromised')) {
      escalate('yellow', 'Признаки очаговой инфекции у пациента группы риска')
    }
    if (level === 'red') {
      recs.push('Экстренная эвакуация — подозрение на сепсис, счёт идёт на часы', 'Контроль давления, пульса, температуры каждые 15-30 минут до эвакуации')
    } else if (level === 'yellow') {
      recs.push('Консультация специалиста в течение дня', 'Повторная оценка витальных показателей через 4-6 часов')
    } else {
      recs.push('Симптоматическое лечение на месте', 'Обучить пациента признакам ухудшения для повторного обращения')
    }
  }

  if (reasons.length === 0) reasons.push('Явных опасных признаков по протоколу не выявлено')

  return {
    protocol_id: protocolId,
    protocol_name: protocolName,
    level,
    level_label: LEVEL_LABELS[level],
    reasons,
    recommendations: recs,
    encounter_id: null, // офлайн-результат ещё не сохранён на сервере
  }
}

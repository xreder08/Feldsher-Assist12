"""
Rule-based движок триажа.

Намеренно НЕ используется LLM для принятия решения об уровне срочности —
логика полностью детерминирована и прослеживается до конкретного
клинического ориентира (red flag). Это осознанный архитектурный выбор:
для медицинского триажа воспроизводимость и объяснимость важнее гибкости
свободной генерации. LLM в этом продукте (опционально) может использоваться
только для того, чтобы помочь фельдшеру переформулировать жалобы в
структурированный ввод — не для самого решения.

Уровни:
  red    — угроза жизни, эвакуация/скорая немедленно
  yellow — требует внимания и конкретных действий, наблюдение
  green  — можно вести на месте по стандартной схеме
"""

from dataclasses import dataclass, field

from app.core.protocols import get_protocol


@dataclass
class TriageResult:
    level: str  # "red" | "yellow" | "green"
    level_label: str
    reasons: list[str] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)
    protocol_id: str = ""
    protocol_name: str = ""


LEVEL_LABELS = {
    "red": "Красный — угроза жизни",
    "yellow": "Жёлтый — требует внимания",
    "green": "Зелёный — можно вести на месте",
}


def _has(symptoms: set[str], *ids: str) -> bool:
    return any(s in symptoms for s in ids)


def _num(vitals: dict, key: str):
    val = vitals.get(key)
    return val if isinstance(val, (int, float)) else None


def assess(protocol_id: str, symptoms: list[str], vitals: dict) -> TriageResult:
    protocol = get_protocol(protocol_id)
    if protocol is None:
        raise ValueError(f"Неизвестный протокол: {protocol_id}")

    s = set(symptoms)
    v = vitals or {}
    reasons: list[str] = []
    recs: list[str] = []
    level = "green"

    def escalate(new_level: str, reason: str):
        nonlocal level
        order = {"green": 0, "yellow": 1, "red": 2}
        if order[new_level] > order[level]:
            level = new_level
        reasons.append(reason)

    # ------------------------------------------------------------------
    if protocol_id == "chest_pain":
        if _has(s, "pain_over_20min", "radiates_arm_jaw", "sweating"):
            escalate("red", "Боль >20 мин с иррадиацией и/или холодным потом — классика ОКС")
        if _has(s, "shortness_of_breath"):
            escalate("red", "Одышка в покое на фоне боли в груди")
        spo2 = _num(v, "spo2")
        if spo2 is not None and spo2 < 94:
            escalate("red", f"Сатурация {spo2}% ниже нормы")
        sbp = _num(v, "systolic_bp")
        if sbp is not None and sbp < 90:
            escalate("red", f"Систолическое давление {sbp} — признак шока")
        if level == "red":
            recs += [
                "Немедленно вызвать скорую / организовать эвакуацию",
                "Обеспечить покой, не давать двигаться самостоятельно",
                "Постоянно наблюдать за сознанием и дыханием до приезда бригады",
            ]
        elif _has(s, "history_cardiac", "nausea") and not _has(s, "pain_on_exertion_only"):
            escalate("yellow", "Есть кардиологический анамнез или тошнота без явных red flags")
            recs += [
                "Связаться со специалистом для консультации в течение часа",
                "Контролировать давление и пульс каждые 15-20 минут",
            ]
        else:
            recs += [
                "Наблюдение на месте, повторная оценка при усилении боли",
                "Обучить пациента когда немедленно обращаться повторно",
            ]

    # ------------------------------------------------------------------
    elif protocol_id == "stroke":
        fast_signs = _has(s, "face_droop", "arm_weakness", "speech_slurred")
        if fast_signs and _has(s, "sudden_onset"):
            escalate("red", "Положительный FAST-тест с внезапным началом — подозрение на инсульт")
            recs += [
                "Немедленная эвакуация в стационар с возможностью КТ — счёт идёт на минуты",
                "Зафиксировать точное время начала симптомов — критично для лечения",
                "Не давать есть и пить (риск нарушения глотания)",
            ]
        elif fast_signs:
            escalate("red", "Есть признаки FAST, время начала неизвестно/отдалённое — всё равно эвакуация")
            recs += ["Экстренная эвакуация в стационар", "Зафиксировать все наблюдаемые симптомы"]
        elif _has(s, "severe_headache", "vision_loss"):
            escalate("yellow", "Внезапная сильная головная боль или потеря зрения без явного FAST")
            recs += ["Срочная консультация специалиста", "Наблюдать за появлением новых неврологических симптомов"]
        else:
            recs += ["Наблюдение, повторная оценка по FAST при любых изменениях"]

    # ------------------------------------------------------------------
    elif protocol_id == "child_fever":
        if _has(s, "unable_to_drink", "vomits_everything", "convulsions", "lethargic", "stiff_neck", "rash_not_fading"):
            escalate("red", "Есть общий опасный признак по критериям ВОЗ (IMCI) — угроза жизни")
        if _has(s, "difficulty_breathing"):
            escalate("red", "Затруднённое дыхание у ребёнка")
        if _has(s, "age_under_3m"):
            escalate("red", "Возраст младше 3 месяцев с лихорадкой — всегда экстренная эвакуация")
        temp = _num(v, "temperature")
        if temp is not None and temp >= 39.5:
            escalate("yellow", f"Температура {temp}°C — высокая лихорадка")
        if level == "red":
            recs += [
                "Экстренная эвакуация ребёнка в стационар",
                "Не давать никаких лекарств без консультации, кроме жаропонижающего по весу",
                "Контролировать дыхание и сознание постоянно до приезда бригады",
            ]
        elif level == "yellow":
            recs += [
                "Обильное питьё, физическое охлаждение, жаропонижающее по возрасту/весу",
                "Повторный осмотр через 4-6 часов или раньше при ухудшении",
            ]
        else:
            recs += ["Стандартный уход при лихорадке на дому", "Обучить родителей опасным признакам для повторного обращения"]

    # ------------------------------------------------------------------
    elif protocol_id == "pregnancy_danger":
        if _has(s, "vaginal_bleeding", "convulsions_pregnant", "severe_abdominal_pain", "reduced_fetal_movement"):
            escalate("red", "Один из ключевых danger signs ВОЗ для беременных")
        if _has(s, "severe_headache_vision", "severe_swelling"):
            escalate("red", "Признаки, подозрительные на преэклампсию (головная боль/зрение/отёк)")
        sbp = _num(v, "systolic_bp")
        dbp = _num(v, "diastolic_bp")
        if (sbp is not None and sbp >= 140) or (dbp is not None and dbp >= 90):
            escalate("red", f"Давление {sbp}/{dbp} — подозрение на гипертензию беременных")
        if _has(s, "labor_signs") and _has(s, "gestation_weeks_lt37"):
            escalate("red", "Признаки родов при сроке менее 37 недель — преждевременные роды")
        elif _has(s, "labor_signs"):
            escalate("yellow", "Признаки начала родов при доношенном сроке")
        if level == "red":
            recs += [
                "Немедленная эвакуация в акушерский стационар / вызов санавиации",
                "Уложить на левый бок, контролировать давление каждые 15 минут",
                "Подготовить данные: срок беременности, число беременностей/родов, аллергии",
            ]
        elif level == "yellow":
            recs += ["Срочная консультация акушера в ближайшие часы", "Наблюдение за динамикой симптомов"]
        else:
            recs += ["Плановое наблюдение по графику женской консультации"]

    # ------------------------------------------------------------------
    elif protocol_id == "trauma_bleeding":
        if _has(s, "heavy_bleeding_uncontrolled", "penetrating_wound", "pale_cold_skin"):
            escalate("red", "Неконтролируемое кровотечение / проникающее ранение / признаки шока")
        if _has(s, "head_injury_loc", "difficulty_breathing_trauma"):
            escalate("red", "Травма головы с потерей сознания или нарушение дыхания")
        if _has(s, "open_fracture", "high_energy_mechanism"):
            escalate("yellow", "Открытый перелом или высокоэнергетический механизм травмы")
        sbp = _num(v, "systolic_bp")
        if sbp is not None and sbp < 90:
            escalate("red", f"Давление {sbp} — признак травматического шока")
        if level == "red":
            recs += [
                "Немедленная эвакуация, экстренный вызов скорой/санавиации",
                "Остановить кровотечение давящей повязкой/жгутом по протоколу, зафиксировать время наложения",
                "Не поить, не кормить, минимизировать перемещение при подозрении на травму позвоночника",
            ]
        elif level == "yellow":
            recs += ["Иммобилизация повреждённой конечности", "Организовать транспортировку в ближайшие часы"]
        else:
            recs += ["Обработка раны на месте по стандартной схеме", "Наблюдение за признаками инфицирования"]

    # ------------------------------------------------------------------
    elif protocol_id == "adult_infection":
        red_flags = _has(
            s,
            "new_confusion",
            "not_passed_urine",
            "mottled_skin",
            "breathless_at_rest",
            "feels_like_dying",
        )
        if red_flags:
            escalate("red", "Присутствует sepsis red flag — высокий риск тяжёлой инфекции/сепсиса")
        temp = _num(v, "temperature")
        rr = _num(v, "resp_rate")
        hr = _num(v, "heart_rate")
        sbp = _num(v, "systolic_bp")
        spo2 = _num(v, "spo2")
        if (temp is not None and (temp >= 39.5 or temp < 36)) and (
            (rr is not None and rr >= 25) or (hr is not None and hr >= 130) or (sbp is not None and sbp <= 90)
        ):
            escalate("red", "Сочетание температурной реакции с нарушением витальных показателей")
        if spo2 is not None and spo2 < 92:
            escalate("red", f"Сатурация {spo2}% — дыхательная недостаточность")
        if level != "red" and _has(s, "rigors", "localized_infection_signs") and _has(s, "immunocompromised"):
            escalate("yellow", "Признаки очаговой инфекции у пациента группы риска")
        if level == "red":
            recs += [
                "Экстренная эвакуация — подозрение на сепсис, счёт идёт на часы",
                "Контроль давления, пульса, температуры каждые 15-30 минут до эвакуации",
            ]
        elif level == "yellow":
            recs += ["Консультация специалиста в течение дня", "Повторная оценка витальных показателей через 4-6 часов"]
        else:
            recs += ["Симптоматическое лечение на месте", "Обучить пациента признакам ухудшения для повторного обращения"]

    if not reasons:
        reasons.append("Явных опасных признаков по протоколу не выявлено")

    return TriageResult(
        level=level,
        level_label=LEVEL_LABELS[level],
        reasons=reasons,
        recommendations=recs,
        protocol_id=protocol["id"],
        protocol_name=protocol["name"],
    )

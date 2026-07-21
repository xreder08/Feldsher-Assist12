from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr

# Роль выбирается при регистрации и определяет доступные разделы сайта:
# "feldsher" — триаж, пациенты, хроники, вопросы врачу, экстренные вызовы (создание);
# "doctor"   — дашборд приёмного покоя и ответы на вопросы фельдшеров.
UserRole = Literal["feldsher", "doctor"]


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str | None = None
    role: UserRole = "feldsher"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str | None = None
    role: UserRole = "feldsher"

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole = "feldsher"
    full_name: str | None = None


# ---------------------------------------------------------------------------
# Триаж
# ---------------------------------------------------------------------------

class TriageRequest(BaseModel):
    protocol_id: str
    symptoms: list[str] = []
    vitals: dict[str, float | int | str | None] = {}
    patient_id: int | None = None  # если указан — результат сохранится в журнал пациента


class TriageResponse(BaseModel):
    protocol_id: str
    protocol_name: str
    level: str
    level_label: str
    reasons: list[str]
    recommendations: list[str]
    encounter_id: int | None = None


class ProtocolSummary(BaseModel):
    id: str
    name: str
    description: str


class ProtocolDetail(ProtocolSummary):
    vitals: dict
    symptoms: list[dict]


# ---------------------------------------------------------------------------
# Пациенты и журнал обращений
# ---------------------------------------------------------------------------

class PatientCreate(BaseModel):
    full_name: str
    age: int | None = None
    gender: str | None = None
    village: str | None = None
    note: str | None = None


class PatientOut(BaseModel):
    id: int
    full_name: str
    age: int | None = None
    gender: str | None = None
    village: str | None = None
    note: str | None = None
    created_at: datetime
    last_level: str | None = None
    encounters_count: int = 0

    class Config:
        from_attributes = True


class EncounterOut(BaseModel):
    id: int
    patient_id: int
    protocol_id: str
    protocol_name: str
    symptoms: list[str]
    vitals: dict
    level: str
    level_label: str
    reasons: list[str]
    recommendations: list[str]
    created_at: datetime

    class Config:
        from_attributes = True


class PatientDetail(PatientOut):
    encounters: list[EncounterOut] = []


# ---------------------------------------------------------------------------
# Экстренный вызов
# ---------------------------------------------------------------------------

class EmergencyCallCreate(BaseModel):
    patient_id: int
    encounter_id: int | None = None


class EmergencyCallOut(BaseModel):
    id: int
    patient_id: int
    encounter_id: int | None = None
    patient_name: str
    patient_age: int | None = None
    village: str | None = None
    protocol_id: str
    protocol_name: str
    level: str
    reasons: list[str]
    vitals: dict
    status: str
    prep_checklist: list[str] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class EmergencyStatusUpdate(BaseModel):
    status: str  # sent | accepted | en_route | arrived | cancelled


# ---------------------------------------------------------------------------
# Консультация с врачом ("второе мнение")
# ---------------------------------------------------------------------------

class ConsultationCreate(BaseModel):
    patient_id: int
    encounter_id: int | None = None
    question: str
    photo_base64: str | None = None


class ConsultationAnswer(BaseModel):
    answer: str
    doctor_name: str | None = None


class ConsultationOut(BaseModel):
    id: int
    patient_id: int
    encounter_id: int | None = None
    patient_name: str
    protocol_name: str | None = None
    question: str
    photo_base64: str | None = None
    answer: str | None = None
    doctor_name: str | None = None
    status: str
    created_at: datetime
    answered_at: datetime | None = None

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Реестр хронических больных
# ---------------------------------------------------------------------------

class ChronicCreate(BaseModel):
    patient_id: int
    condition_name: str
    notes: str | None = None
    next_checkup_at: datetime


class ChronicCheckupDone(BaseModel):
    next_checkup_at: datetime


class ChronicOut(BaseModel):
    id: int
    patient_id: int
    patient_name: str
    condition_name: str
    notes: str | None = None
    next_checkup_at: datetime
    last_checked_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


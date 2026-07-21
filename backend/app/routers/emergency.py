from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_doctor, require_feldsher
from app.core.protocols import get_prep_checklist
from app.models.emergency import EmergencyCall
from app.models.patient import Encounter, Patient
from app.models.user import User
from app.schemas import EmergencyCallCreate, EmergencyCallOut, EmergencyStatusUpdate

router = APIRouter()

ALLOWED_STATUSES = {"sent", "accepted", "en_route", "arrived", "cancelled"}


@router.post("", response_model=EmergencyCallOut, status_code=201)
def create_emergency_call(
    payload: EmergencyCallCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    """Фельдшер жмёт 'Экстренный вызов' — вызов уходит в общий список больницы."""
    patient = (
        db.query(Patient)
        .filter(Patient.id == payload.patient_id, Patient.feldsher_id == current_user.id)
        .first()
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Пациент не найден")

    level = "red"
    protocol_id = ""
    protocol_name = ""
    reasons: list[str] = []
    vitals: dict = {}

    if payload.encounter_id is not None:
        encounter = (
            db.query(Encounter)
            .filter(Encounter.id == payload.encounter_id, Encounter.patient_id == patient.id)
            .first()
        )
        if encounter is None:
            raise HTTPException(status_code=404, detail="Осмотр не найден")
        level = encounter.level
        protocol_id = encounter.protocol_id
        protocol_name = encounter.protocol_name
        reasons = encounter.reasons
        vitals = encounter.vitals
    elif patient.encounters:
        latest = patient.encounters[0]
        level = latest.level
        protocol_id = latest.protocol_id
        protocol_name = latest.protocol_name
        reasons = latest.reasons
        vitals = latest.vitals

    call = EmergencyCall(
        patient_id=patient.id,
        encounter_id=payload.encounter_id,
        feldsher_id=current_user.id,
        patient_name=patient.full_name,
        patient_age=patient.age,
        village=patient.village,
        protocol_id=protocol_id,
        protocol_name=protocol_name,
        level=level,
        reasons=reasons,
        vitals=vitals,
        status="sent",
    )
    db.add(call)
    db.commit()
    db.refresh(call)
    call.prep_checklist = get_prep_checklist(call.protocol_id)
    return call


@router.get("/mine", response_model=list[EmergencyCallOut])
def list_my_calls(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    """Фельдшер видит статус своих вызовов (для поллинга на TriagePage)."""
    calls = (
        db.query(EmergencyCall)
        .filter(EmergencyCall.feldsher_id == current_user.id)
        .order_by(EmergencyCall.created_at.desc())
        .all()
    )
    for c in calls:
        c.prep_checklist = get_prep_checklist(c.protocol_id)
    return calls


# ---------------------------------------------------------------------------
# Дашборд приёмного покоя — доступен только пользователям с ролью "врач".
# ---------------------------------------------------------------------------

@router.get("/hospital", response_model=list[EmergencyCallOut])
def list_active_calls_for_hospital(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor),
):
    """Список активных вызовов для дашборда приёмного покоя. Только для роли врача."""
    calls = (
        db.query(EmergencyCall)
        .filter(EmergencyCall.status != "cancelled")
        .order_by(EmergencyCall.created_at.desc())
        .all()
    )
    for c in calls:
        c.prep_checklist = get_prep_checklist(c.protocol_id)
    return calls


@router.patch("/{call_id}/status", response_model=EmergencyCallOut)
def update_call_status(
    call_id: int,
    payload: EmergencyStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor),
):
    """Диспетчер больницы меняет статус вызова. Только для роли врача."""
    if payload.status not in ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Недопустимый статус")

    call = db.query(EmergencyCall).filter(EmergencyCall.id == call_id).first()
    if call is None:
        raise HTTPException(status_code=404, detail="Вызов не найден")

    call.status = payload.status
    db.commit()
    db.refresh(call)
    call.prep_checklist = get_prep_checklist(call.protocol_id)
    return call

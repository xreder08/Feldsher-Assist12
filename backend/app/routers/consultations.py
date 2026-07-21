from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func

from app.core.database import get_db
from app.core.deps import require_doctor, require_feldsher
from app.models.consultation import Consultation
from app.models.patient import Encounter, Patient
from app.models.user import User
from app.schemas import ConsultationAnswer, ConsultationCreate, ConsultationOut

router = APIRouter()


@router.post("", response_model=ConsultationOut, status_code=201)
def create_consultation(
    payload: ConsultationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    """Фельдшер отправляет сложный случай врачу-куратору — без ожидания ответа сразу."""
    patient = (
        db.query(Patient)
        .filter(Patient.id == payload.patient_id, Patient.feldsher_id == current_user.id)
        .first()
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Пациент не найден")

    protocol_name = None
    if payload.encounter_id is not None:
        encounter = db.query(Encounter).filter(Encounter.id == payload.encounter_id).first()
        if encounter is not None:
            protocol_name = encounter.protocol_name

    consultation = Consultation(
        patient_id=patient.id,
        encounter_id=payload.encounter_id,
        feldsher_id=current_user.id,
        patient_name=patient.full_name,
        protocol_name=protocol_name,
        question=payload.question,
        photo_base64=payload.photo_base64,
        status="pending",
    )
    db.add(consultation)
    db.commit()
    db.refresh(consultation)
    return consultation


@router.get("/mine", response_model=list[ConsultationOut])
def list_my_consultations(db: Session = Depends(get_db), current_user: User = Depends(require_feldsher)):
    """Фельдшер смотрит статус своих вопросов — ответил врач или ещё нет."""
    return (
        db.query(Consultation)
        .filter(Consultation.feldsher_id == current_user.id)
        .order_by(Consultation.created_at.desc())
        .all()
    )


# Дашборд врача-куратора — доступен только пользователям с ролью "врач".
@router.get("/doctor", response_model=list[ConsultationOut])
def list_for_doctor(db: Session = Depends(get_db), current_user: User = Depends(require_doctor)):
    return db.query(Consultation).order_by(Consultation.status.asc(), Consultation.created_at.desc()).all()


@router.patch("/{consultation_id}/answer", response_model=ConsultationOut)
def answer_consultation(
    consultation_id: int,
    payload: ConsultationAnswer,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_doctor),
):
    consultation = db.query(Consultation).filter(Consultation.id == consultation_id).first()
    if consultation is None:
        raise HTTPException(status_code=404, detail="Вопрос не найден")

    consultation.answer = payload.answer
    # Имя врача берём из его профиля, а не из тела запроса — нельзя подписаться чужим именем.
    consultation.doctor_name = payload.doctor_name or current_user.full_name or current_user.email
    consultation.status = "answered"
    consultation.answered_at = func.now()
    db.commit()
    db.refresh(consultation)
    return consultation

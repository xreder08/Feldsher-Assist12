from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_feldsher
from app.models.chronic import ChronicCondition
from app.models.patient import Patient
from app.models.user import User
from app.schemas import ChronicCheckupDone, ChronicCreate, ChronicOut

router = APIRouter()


@router.post("", response_model=ChronicOut, status_code=201)
def create_chronic(
    payload: ChronicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    patient = (
        db.query(Patient)
        .filter(Patient.id == payload.patient_id, Patient.feldsher_id == current_user.id)
        .first()
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Пациент не найден")

    entry = ChronicCondition(
        patient_id=patient.id,
        feldsher_id=current_user.id,
        patient_name=patient.full_name,
        condition_name=payload.condition_name,
        notes=payload.notes,
        next_checkup_at=payload.next_checkup_at,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("", response_model=list[ChronicOut])
def list_chronic(db: Session = Depends(get_db), current_user: User = Depends(require_feldsher)):
    """Список хроников фельдшера — просроченные визиты первыми."""
    return (
        db.query(ChronicCondition)
        .filter(ChronicCondition.feldsher_id == current_user.id)
        .order_by(ChronicCondition.next_checkup_at.asc())
        .all()
    )


@router.patch("/{entry_id}/checked", response_model=ChronicOut)
def mark_checked(
    entry_id: int,
    payload: ChronicCheckupDone,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    """Отметить, что визит состоялся, и назначить следующий."""
    entry = (
        db.query(ChronicCondition)
        .filter(ChronicCondition.id == entry_id, ChronicCondition.feldsher_id == current_user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    entry.last_checked_at = datetime.utcnow()
    entry.next_checkup_at = payload.next_checkup_at
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=204)
def delete_chronic(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    entry = (
        db.query(ChronicCondition)
        .filter(ChronicCondition.id == entry_id, ChronicCondition.feldsher_id == current_user.id)
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    db.delete(entry)
    db.commit()

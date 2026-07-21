from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_feldsher
from app.models.patient import Encounter, Patient
from app.models.user import User
from app.schemas import PatientCreate, PatientDetail, PatientOut

router = APIRouter()


def _to_patient_out(patient: Patient) -> PatientOut:
    last_level = patient.encounters[0].level if patient.encounters else None
    return PatientOut(
        id=patient.id,
        full_name=patient.full_name,
        age=patient.age,
        gender=patient.gender,
        village=patient.village,
        note=patient.note,
        created_at=patient.created_at,
        last_level=last_level,
        encounters_count=len(patient.encounters),
    )


@router.get("", response_model=list[PatientOut])
def list_patients(db: Session = Depends(get_db), current_user: User = Depends(require_feldsher)):
    patients = (
        db.query(Patient)
        .filter(Patient.feldsher_id == current_user.id)
        .order_by(Patient.created_at.desc())
        .all()
    )
    return [_to_patient_out(p) for p in patients]


@router.post("", response_model=PatientOut, status_code=201)
def create_patient(
    payload: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    patient = Patient(feldsher_id=current_user.id, **payload.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return _to_patient_out(patient)


@router.get("/{patient_id}", response_model=PatientDetail)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    patient = (
        db.query(Patient)
        .filter(Patient.id == patient_id, Patient.feldsher_id == current_user.id)
        .first()
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Пациент не найден")

    base = _to_patient_out(patient)
    return PatientDetail(**base.model_dump(), encounters=patient.encounters)

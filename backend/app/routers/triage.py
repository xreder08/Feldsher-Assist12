from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_feldsher
from app.core.protocols import PROTOCOLS, get_protocol, list_protocols
from app.models.patient import Encounter, Patient
from app.models.user import User
from app.schemas import ProtocolDetail, ProtocolSummary, TriageRequest, TriageResponse
from app.services.triage_engine import assess

router = APIRouter()


@router.get("/protocols", response_model=list[ProtocolSummary])
def get_protocols():
    """Список доступных клинических протоколов для селектора на фронтенде."""
    return list_protocols()


@router.get("/protocols/{protocol_id}", response_model=ProtocolDetail)
def get_protocol_detail(protocol_id: str):
    """Поля (симптомы + витальные показатели), которые нужно собрать для протокола."""
    protocol = get_protocol(protocol_id)
    if protocol is None:
        raise HTTPException(status_code=404, detail="Протокол не найден")
    return protocol


@router.post("/assess", response_model=TriageResponse)
def run_assessment(
    payload: TriageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_feldsher),
):
    if payload.protocol_id not in PROTOCOLS:
        raise HTTPException(status_code=404, detail="Протокол не найден")

    result = assess(payload.protocol_id, payload.symptoms, payload.vitals)

    encounter_id = None
    if payload.patient_id is not None:
        patient = (
            db.query(Patient)
            .filter(Patient.id == payload.patient_id, Patient.feldsher_id == current_user.id)
            .first()
        )
        if patient is None:
            raise HTTPException(status_code=404, detail="Пациент не найден")

        encounter = Encounter(
            patient_id=patient.id,
            feldsher_id=current_user.id,
            protocol_id=result.protocol_id,
            protocol_name=result.protocol_name,
            symptoms=payload.symptoms,
            vitals=payload.vitals,
            level=result.level,
            level_label=result.level_label,
            reasons=result.reasons,
            recommendations=result.recommendations,
        )
        db.add(encounter)
        db.commit()
        db.refresh(encounter)
        encounter_id = encounter.id

    return TriageResponse(
        protocol_id=result.protocol_id,
        protocol_name=result.protocol_name,
        level=result.level,
        level_label=result.level_label,
        reasons=result.reasons,
        recommendations=result.recommendations,
        encounter_id=encounter_id,
    )

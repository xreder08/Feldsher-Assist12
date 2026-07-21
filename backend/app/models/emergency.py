from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func

from app.core.database import Base


class EmergencyCall(Base):
    """Экстренный вызов, который фельдшер отправляет в больницу при red-триаже."""

    __tablename__ = "emergency_calls"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    encounter_id = Column(Integer, ForeignKey("encounters.id"), nullable=True)
    feldsher_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    patient_name = Column(String, nullable=False)
    patient_age = Column(Integer, nullable=True)
    village = Column(String, nullable=True)

    protocol_id = Column(String, nullable=False)
    protocol_name = Column(String, nullable=False)
    level = Column(String, nullable=False)  # практически всегда "red"
    reasons = Column(JSON, nullable=False, default=list)
    vitals = Column(JSON, nullable=False, default=dict)

    # sent -> accepted -> en_route -> arrived (можно отменить -> cancelled)
    status = Column(String, nullable=False, default="sent")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

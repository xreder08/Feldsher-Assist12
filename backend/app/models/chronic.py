from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.sql import func

from app.core.database import Base


class ChronicCondition(Base):
    """Запись в реестре хронических больных — чтобы не терять их из виду между обострениями."""

    __tablename__ = "chronic_conditions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    feldsher_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    patient_name = Column(String, nullable=False)
    condition_name = Column(String, nullable=False)  # напр. "Сахарный диабет 2 типа"
    notes = Column(Text, nullable=True)

    next_checkup_at = Column(DateTime(timezone=True), nullable=False)
    last_checked_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

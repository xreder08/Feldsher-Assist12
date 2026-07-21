from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.sql import func

from app.core.database import Base


class Consultation(Base):
    """Асинхронный вопрос фельдшера врачу-куратору по сложному случаю."""

    __tablename__ = "consultations"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    encounter_id = Column(Integer, ForeignKey("encounters.id"), nullable=True)
    feldsher_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    patient_name = Column(String, nullable=False)
    protocol_name = Column(String, nullable=True)
    question = Column(Text, nullable=False)
    photo_base64 = Column(Text, nullable=True)  # data:image/jpeg;base64,... — фото раны/сыпи/упаковки препарата
    answer = Column(Text, nullable=True)
    doctor_name = Column(String, nullable=True)

    status = Column(String, nullable=False, default="pending")  # pending | answered

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    answered_at = Column(DateTime(timezone=True), nullable=True)

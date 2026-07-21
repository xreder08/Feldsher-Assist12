from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    feldsher_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    full_name = Column(String, nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(String, nullable=True)  # "m" | "f"
    village = Column(String, nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    encounters = relationship("Encounter", back_populates="patient", order_by="Encounter.created_at.desc()")


class Encounter(Base):
    """Один эпизод обращения пациента — результат прогона через триаж-движок."""

    __tablename__ = "encounters"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    feldsher_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    protocol_id = Column(String, nullable=False)
    protocol_name = Column(String, nullable=False)
    symptoms = Column(JSON, nullable=False, default=list)
    vitals = Column(JSON, nullable=False, default=dict)

    level = Column(String, nullable=False)  # red | yellow | green
    level_label = Column(String, nullable=False)
    reasons = Column(JSON, nullable=False, default=list)
    recommendations = Column(JSON, nullable=False, default=list)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="encounters")

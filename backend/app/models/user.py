from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.sql import func

from app.core.database import Base

# Роли пользователей системы. Разные роли видят разные разделы сайта
# и имеют разные права на бэкенде (см. app.core.deps.require_role).
ROLE_FELDSHER = "feldsher"
ROLE_DOCTOR = "doctor"
VALID_ROLES = {ROLE_FELDSHER, ROLE_DOCTOR}


class User(Base):
    """Пользователь системы — фельдшер ФАП или врач-куратор."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    # "feldsher" — работает в поле: пациенты, триаж, вызовы, вопросы врачу.
    # "doctor" — врач-куратор: отвечает на вопросы, ведёт приёмный покой.
    role = Column(String, nullable=False, server_default=ROLE_FELDSHER, default=ROLE_FELDSHER)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

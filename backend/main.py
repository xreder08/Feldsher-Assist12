import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth, users, triage, patients, emergency, consultations, chronic
from app.core.database import engine, Base, run_light_automigrations
from app.models import user, patient, emergency as emergency_model, consultation as consultation_model, chronic as chronic_model  # noqa: F401

# Создаём таблицы в БД при старте (для хакатона — ок, в проде нужны миграции alembic)
Base.metadata.create_all(bind=engine)
# ...а для УЖЕ существующих таблиц (старая .db) доливаем недостающие колонки —
# иначе например photo_base64 в consultations не появится и фичи молча ломаются.
run_light_automigrations()

app = FastAPI(title="Feldsher Assist — AI-триаж для фельдшера ФАП", version="0.1.0")

# CORS — чтобы фронтенд на другом порту/домене мог стучаться в бэк.
# На проде задай FRONTEND_ORIGINS в переменных окружения, например:
# FRONTEND_ORIGINS=https://feldsher-assist.vercel.app,https://mydomain.com
_origins_env = os.getenv("FRONTEND_ORIGINS", "*")
_origins = ["*"] if _origins_env == "*" else [o.strip() for o in _origins_env.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=_origins != ["*"],  # с credentials=True нельзя allow_origins=["*"] по спеке CORS
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(triage.router, prefix="/api/triage", tags=["triage"])
app.include_router(patients.router, prefix="/api/patients", tags=["patients"])
app.include_router(emergency.router, prefix="/api/emergency", tags=["emergency"])
app.include_router(consultations.router, prefix="/api/consultations", tags=["consultations"])
app.include_router(chronic.router, prefix="/api/chronic", tags=["chronic"])


@app.get("/")
def root():
    return {"status": "ok", "message": "Feldsher Assist API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}

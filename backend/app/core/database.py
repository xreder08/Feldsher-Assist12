import os

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

# Для хакатона используем SQLite — ноль внешних зависимостей, работает "из коробки".
# Файл базы данных создаётся рядом с backend/ при первом запуске.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./feldsher_assist.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_light_automigrations():
    """create_all() создаёт только новые таблицы, но НЕ добавляет колонки
    в уже существующие (например, photo_base64 в старой consultations,
    если база была создана до этой фичи). Для хакатона без alembic —
    сверяем модели с реальной БД и доливаем недостающие колонки сами,
    чтобы старая .db не ломала новые фичи молча."""
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    with engine.begin() as conn:
        for table_name, table in Base.metadata.tables.items():
            if table_name not in existing_tables:
                continue  # новую таблицу create_all() уже создал
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            for column in table.columns:
                if column.name in existing_cols:
                    continue
                col_type = column.type.compile(engine.dialect)
                conn.execute(text(f'ALTER TABLE "{table_name}" ADD COLUMN "{column.name}" {col_type}'))

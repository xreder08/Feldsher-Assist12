# Feldsher Assist

AI-триаж для фельдшера ФАП. React (Vite) фронтенд + FastAPI бэкенд.

## Структура

```
feldsher/
├── frontend/   # React + Vite
└── backend/    # FastAPI + SQLAlchemy
```

## Деплой

Проект готов к деплою: фронтенд — на Vercel, бэкенд — на Render (или Railway).

### 1. GitHub

```bash
cd feldsher
git remote add origin https://github.com/ТВОЙ_НИК/feldsher-assist.git
git branch -M main
git push -u origin main
```

### 2. Бэкенд → Render

1. https://dashboard.render.com → **New → Blueprint**
2. Выбери этот репозиторий — Render сам подхватит `backend/render.yaml`
   (создаст веб-сервис + бесплатную Postgres-базу, сгенерирует `SECRET_KEY`)
3. После деплоя скопируй URL сервиса, например `https://feldsher-backend.onrender.com`

Либо руками, без Blueprint: **New → Web Service** → Root Directory `backend`,
Build Command `pip install -r requirements.txt`,
Start Command `uvicorn main:app --host 0.0.0.0 --port $PORT`,
и добавь Postgres базу + переменные из `backend/.env.example`.

### 3. Фронтенд → Vercel

1. https://vercel.com → **Add New → Project** → импортируй репозиторий
2. Root Directory: `frontend`
3. Framework Preset: Vite (определится сам), Build Command `npm run build`, Output `dist`
4. Environment Variables → добавь `VITE_API_URL` = `https://feldsher-backend.onrender.com/api`
   (URL бэкенда из шага 2, обязательно с `/api` на конце)
5. Deploy

### 4. Связать CORS

В настройках бэкенда на Render добавь/обнови переменную:

```
FRONTEND_ORIGINS=https://твой-проект.vercel.app
```

и передеплой бэкенд, чтобы он принимал запросы именно с этого домена.

## Локальный запуск

```bash
# backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload

# frontend (в отдельном терминале)
cd frontend
npm install
npm run dev
```

# STORYVERSE — Royal Chronicles & Storytelling Platform

A full-stack cinematic medieval royal novel & serialized storytelling platform built with **React, Vite, Tailwind CSS, Framer Motion, TipTap**, and **Python Flask + SQLAlchemy**.

## Visual Identity
- **Palette**: Deep Obsidian (`#100F0D`), Dark Charcoal (`#1B1916`), Antique Gold (`#C5A15A`), Muted Bronze (`#80663C`), Deep Burgundy (`#4A171D`), Warm Parchment (`#E9DCC2`).
- **Typography**: `Cinzel` for royal headings, `Cormorant Garamond` for literary prose, `Inter` for clean studio controls.

## Project Structure
- `backend/` — Flask REST API, JWT authentication, SQLAlchemy models (SQLite by default, PostgreSQL/Supabase via `DATABASE_URL`), media/audio uploads, PDF & DOCX export, and initial database seed.
- `frontend/` — React + Vite SPA with Landing Page, Novel Library, Season/Episode Chronicles, Dark Royal & Ancient Parchment Reader, Background Music Player, and Admin Writing Studio.

## Local Setup & Running

### 1. Backend (Flask)
```bash
cd backend
pip install -r requirements.txt
# Optional: copy .env.example to .env and customize secrets or DATABASE_URL
python app.py
```
The API runs on `http://127.0.0.1:5000` and automatically initializes & seeds `storyverse.db` on first run.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api` requests to the Flask backend.

## Default Seeded Credentials
- **Admin (Royal Chronicler)**: `admin@storyverse.com` / `RoyalCrown2026!`
- **Reader**: `reader@storyverse.com` / `Reader123!`

*(Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before deploying to production.)*

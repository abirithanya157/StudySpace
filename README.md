# StudySpace

A modular study platform starter project.

## Architecture
- `frontend/`: HTML, CSS and JavaScript UI
- `backend/`: FastAPI application and API routes
- `database/`: Supabase/PostgreSQL schema
- `pdf_engine/`: PDF extraction and indexing (next development stage)
- `answer_engine/`: source-grounded answer retrieval (next development stage)
- `tests/`: future automated tests

## Run the frontend
Open `frontend/index.html` in a browser.

## Run the backend
1. Create a Python virtual environment.
2. Install dependencies: `pip install -r backend/requirements.txt`
3. Run: `uvicorn app.main:app --reload --app-dir backend`
4. Open `http://127.0.0.1:8000/docs`

The current version is a starter scaffold. PDF uploads, authentication, persistent storage,
notifications and answer generation will be implemented and tested in later modules.
Do not put Supabase keys or other secrets in frontend JavaScript.

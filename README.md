# 📚 StudySpace – Smart Self-Learning Platform

**An AI-Assisted Digital Learning Platform for Organized and Efficient Student Learning.**

## 🔍 Overview

StudySpace is a modular, web-based self-learning platform designed to help students organize academic resources, manage subjects and units, access study materials, and improve their learning experience.

It aims to provide a centralized environment for academic resource management and intelligent, material-based answer assistance.

## ✨ Key Features

- 📚 **Subject & Unit Management** – Organize subjects and learning units.
- 📂 **Study Materials** – Upload and manage PDF and PPT resources.
- 🤖 **AI-Based Answer Assistance** – Retrieve relevant answers from study materials.
- 📁 **Personal Library** – Store and organize personal academic documents.
- ⏰ **Task Management** – Manage daily study tasks and reminders.
- 🔐 **User Authentication** – Support secure individual access.

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | Supabase, PostgreSQL |
| Authentication & Storage | Supabase |
| PDF Processing | Python |
| Development Tools | VS Code, Git, GitHub |
| AI Assistance | AI Development Tools |

## 📁 Repository Structure

```text
StudySpace/
├── frontend/       # HTML, CSS, JavaScript UI
├── backend/        # FastAPI application and API routes
├── database/       # Supabase/PostgreSQL schema
├── pdf_engine/     # PDF extraction and indexing
├── answer_engine/  # Source-grounded answer retrieval
├── tests/          # Automated tests
└── README.md
```

## 🚀 Getting Started

**Prerequisites:** Python, VS Code, Git, and a modern web browser.

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/StudySpace.git
cd StudySpace
```

### 2. Run the Frontend

Open `frontend/index.html` in a browser.

### 3. Run the Backend

```bash
python -m venv venv
pip install -r backend/requirements.txt
uvicorn app.main:app --reload --app-dir backend
```

Open `http://127.0.0.1:8000/docs` to access the API documentation.

## 🏗️ Architecture & Development Status

StudySpace follows a modular architecture with separate frontend, backend, database, PDF processing, and answer retrieval components.

The current version provides a starter scaffold. PDF uploads, authentication, persistent storage, notifications, and answer generation are planned for implementation and testing in subsequent development stages.

**Security:** Supabase keys and other sensitive credentials must never be exposed in frontend JavaScript.

## 🤖 AI-Assisted Development

StudySpace was developed with the assistance of AI tools for code generation, UI design, debugging, problem-solving, and feature implementation, combined with human planning, guidance, testing, and refinement.

## 🗺️ Future Enhancements

- Advanced AI-powered question answering.
- Improved PDF processing and indexing.
- Personalized learning recommendations.
- Study progress tracking.
- Enhanced mobile experience.

## 👩‍💻 Developer

**Abirithanya RVJ**  
B.E. – Electronics and Communication Engineering  
Velalar College of Engineering and Technology

## 📄 License

Developed for educational and academic purposes.

## 🏷️ Tags

`StudySpace` `AI-Assisted` `Smart-Education` `Self-Learning` `FastAPI` `Python` `Supabase` `PostgreSQL` `Web-Development`

---

**StudySpace – Learn Smarter. Stay Organized. Achieve More.**

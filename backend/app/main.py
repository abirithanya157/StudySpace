
import os
import io
import base64
import asyncio
import logging
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types

from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Preformatted
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib import colors
from reportlab.lib.units import mm
from xml.sax.saxutils import escape


# ==========================================
# STUDYSPACE BACKEND CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env", override=True)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("StudySpace")

app = FastAPI(
    title="StudySpace API",
    description="AI answer generation using selected Unit materials",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = None

if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "project": "StudySpace",
        "provider": "Google Gemini",
        "model": GEMINI_MODEL,
        "api_key_configured": bool(GEMINI_API_KEY)
    }


@app.get("/api/modules")
async def modules():
    return {
        "project": "StudySpace",
        "modules": [
            "Subject Management",
            "Unit Materials",
            "AI Answer Generation",
            "PDF Download"
        ]
    }


# ==========================================
# FILE PROCESSING
# ==========================================

async def read_upload(upload: UploadFile):
    data = await upload.read()

    if not data:
        raise HTTPException(
            status_code=400,
            detail=f"Empty file: {upload.filename}"
        )

    filename = upload.filename or "uploaded_file"
    extension = Path(filename).suffix.lower()

    mime_types = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ".txt": "text/plain",
        ".csv": "text/csv",
        ".json": "application/json",
        ".html": "text/html",
        ".xml": "application/xml",
        ".md": "text/plain"
    }

    mime_type = mime_types.get(extension)

    if not mime_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {extension}"
        )

    return filename, data, mime_type


def make_file_part(filename, data, mime_type):
    extension = Path(filename).suffix.lower()

    if extension in [".txt", ".csv", ".json", ".html", ".xml", ".md"]:
        try:
            content = data.decode("utf-8")
        except UnicodeDecodeError:
            content = data.decode("utf-8", errors="replace")

        return types.Part.from_text(
            text=f"\nFILE: {filename}\n{content}\n"
        )

    return types.Part.from_bytes(
        data=data,
        mime_type=mime_type
    )


# ==========================================
# PDF GENERATION
# ==========================================

def create_answer_pdf(answer_text: str) -> str:
    buffer = io.BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title="StudySpace AI Answers"
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "StudySpaceTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=24,
        textColor=colors.HexColor("#8052B8"),
        alignment=TA_LEFT,
        spaceAfter=18
    )

    body_style = ParagraphStyle(
        "StudySpaceBody",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        spaceAfter=8,
        wordWrap="CJK"
    )

    heading_style = ParagraphStyle(
        "StudySpaceHeading",
        parent=body_style,
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=17,
        textColor=colors.HexColor("#8052B8"),
        spaceBefore=10,
        spaceAfter=7
    )

    story = [
        Paragraph("StudySpace - AI Generated Answers", title_style),
        Spacer(1, 5)
    ]

    for line in answer_text.splitlines():
        line = line.strip()

        if not line:
            story.append(Spacer(1, 6))
            continue

        if line.startswith("#"):
            heading = line.lstrip("#").strip()
            story.append(
                Paragraph(escape(heading), heading_style)
            )

        elif line.startswith("**") and line.endswith("**"):
            heading = line.strip("*").strip()
            story.append(
                Paragraph(escape(heading), heading_style)
            )

        else:
            cleaned = line.replace("**", "").replace("__", "")
            cleaned = cleaned.replace("`", "")
            story.append(
                Paragraph(escape(cleaned), body_style)
            )

    document.build(story)

    pdf_bytes = buffer.getvalue()
    buffer.close()

    return base64.b64encode(pdf_bytes).decode("utf-8")


# ==========================================
# AI ANSWER GENERATION
# ==========================================

@app.post("/api/answer-questions")
async def answer_questions(
    question_files: List[UploadFile] = File(...),
    reference_files: List[UploadFile] = File(...)
):

    if not GEMINI_API_KEY or not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not question_files:
        raise HTTPException(
            status_code=400,
            detail="Upload at least one question paper."
        )

    if not reference_files:
        raise HTTPException(
            status_code=400,
            detail="Upload reference materials from the selected Unit."
        )

    try:
        contents = []

        system_instruction = """
You are the StudySpace AI exam answer assistant.

STRICT RULES:

1. Answer questions ONLY using the uploaded reference materials.
2. Do not use outside knowledge.
3. Do not invent or guess answers.
4. If an answer is not available in the uploaded materials,
   write exactly:
   Not found in the selected Unit's uploaded materials.
5. Answer every question that can be answered from the materials.
6. Keep the original question numbering.
7. Organize answers clearly by section.
8. Use simple, understandable English.
9. Include relevant definitions, explanations and examples
   only when supported by the uploaded materials.
10. Do not claim that information is present when it is not.
"""

        contents.append(
            types.Part.from_text(
                text="QUESTION PAPERS:\n"
            )
        )

        question_names = []

        for upload in question_files:
            filename, data, mime_type = await read_upload(upload)
            question_names.append(filename)

            contents.append(
                types.Part.from_text(
                    text=f"\nQUESTION PAPER: {filename}\n"
                )
            )

            contents.append(
                make_file_part(filename, data, mime_type)
            )

        contents.append(
            types.Part.from_text(
                text="\nREFERENCE MATERIALS FROM THE SELECTED UNIT:\n"
            )
        )

        for upload in reference_files:
            filename, data, mime_type = await read_upload(upload)

            contents.append(
                types.Part.from_text(
                    text=f"\nREFERENCE FILE: {filename}\n"
                )
            )

            contents.append(
                make_file_part(filename, data, mime_type)
            )

        contents.append(
            types.Part.from_text(
                text=(
                    "\nNow answer all questions in the question paper "
                    "using only the reference materials above."
                )
            )
        )

        response = await asyncio.wait_for(
            asyncio.to_thread(
                client.models.generate_content,
                model=GEMINI_MODEL,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.2,
                    max_output_tokens=4500
                )
            ),
            timeout=180
        )

        answers = response.text

        if not answers or not answers.strip():
            raise HTTPException(
                status_code=502,
                detail="Gemini returned an empty answer."
            )

        answer_pdf_base64 = await asyncio.to_thread(
            create_answer_pdf,
            answers
        )

        return {
            "status": "success",
            "answers": answers,
            "question_files": question_names,
            "reference_file_count": len(reference_files),
            "answer_pdf_base64": answer_pdf_base64
        }

    except HTTPException:
        raise

    except asyncio.TimeoutError:
        logger.exception("Gemini request timed out")
        raise HTTPException(
            status_code=504,
            detail="AI request timed out. Please try again."
        )

    except Exception as error:
        logger.exception("Answer generation failed")
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

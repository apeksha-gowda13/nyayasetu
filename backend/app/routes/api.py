import json
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel, Field
from app.services.guidance import SCENARIOS, build_guidance
from app.services.documents import explain, extract_pdf, MAX_CHARS

router = APIRouter(prefix="/api")
DATA = Path(__file__).resolve().parents[1] / "data" / "articles.json"

class GuidanceRequest(BaseModel):
    scenario: str
    answers: dict[str, str] = Field(default_factory=dict)

class TextRequest(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_CHARS)

@router.get("/health")
def health(): return {"status": "ok"}

@router.get("/articles")
def articles():
    return json.loads(DATA.read_text(encoding="utf-8"))

@router.post("/guidance")
def guidance(payload: GuidanceRequest):
    if payload.scenario not in SCENARIOS:
        raise HTTPException(status_code=422, detail="Choose one of the supported guidance topics.")
    allowed = {"location", "duration", "proof", "contacted", "notice", "deadline"}
    answers = {k: v[:150] for k, v in payload.answers.items() if k in allowed and isinstance(v, str)}
    return build_guidance(payload.scenario, answers)

@router.post("/documents/explain-text")
def explain_text(payload: TextRequest):
    try: return explain(payload.text)
    except ValueError as e: raise HTTPException(status_code=422, detail=str(e))

@router.post("/documents/explain")
async def explain_file(file: UploadFile = File(...)):
    if file.content_type != "application/pdf" and not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Only PDF files are supported.")
    contents = await file.read(8 * 1024 * 1024 + 1)
    if len(contents) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds the 8 MB upload limit.")
    try: return explain(extract_pdf(contents))
    except ValueError as e: raise HTTPException(status_code=422, detail=str(e))
    except Exception: raise HTTPException(status_code=422, detail="This file could not be read as a PDF.")

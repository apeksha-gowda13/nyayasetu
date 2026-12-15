import json
import os
import asyncio
from collections import defaultdict, deque
from pathlib import Path
from time import monotonic
from urllib.parse import unquote
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from app.services.guidance import SCENARIOS, build_guidance
from app.services.documents import explain_with_optional_gemini, extract_pdf, gemini_status, MAX_CHARS, SCANNED_PDF_MESSAGE

router = APIRouter(prefix="/api")
DATA = Path(__file__).resolve().parents[1] / "data" / "articles.json"
try:
    MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "5"))
    if MAX_UPLOAD_MB < 1:
        raise ValueError
except ValueError as exc:
    raise RuntimeError("MAX_UPLOAD_MB must be a positive integer.") from exc
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
RATE_LIMIT = 10
RATE_WINDOW_SECONDS = 60
_request_times: dict[str, deque[float]] = defaultdict(deque)
_rate_lock = asyncio.Lock()

class GuidanceRequest(BaseModel):
    scenario: str
    answers: dict[str, str] = Field(default_factory=dict)

class TextRequest(BaseModel):
    text: str = Field(default="", max_length=MAX_CHARS)


class TopicGuidanceRequest(BaseModel):
    topic_id: str = Field(min_length=1, max_length=80)
    answers: dict[str, str] = Field(default_factory=dict)


async def _enforce_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = monotonic()
    async with _rate_lock:
        for ip, old_hits in list(_request_times.items()):
            while old_hits and now - old_hits[0] >= RATE_WINDOW_SECONDS:
                old_hits.popleft()
            if not old_hits:
                _request_times.pop(ip, None)
        hits = _request_times[client_ip]
        if len(hits) >= RATE_LIMIT:
            raise HTTPException(status_code=429, detail="Please wait a minute and try again.")
        hits.append(now)


async def _read_pdf_body(request: Request) -> bytes:
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail=f"This file is too large. The maximum PDF size is {MAX_UPLOAD_MB} MB.")
    return bytes(body)

@router.get("/health")
def health(): return {"status": "ok"}


def _read_topics() -> dict:
    topic_path = Path(__file__).resolve().parents[1] / "data" / "topics.json"
    return json.loads(topic_path.read_text(encoding="utf-8"))


def _read_dlsa_contacts() -> dict:
    contacts_path = Path(__file__).resolve().parents[1] / "data" / "dlsa_contacts.json"
    return json.loads(contacts_path.read_text(encoding="utf-8"))


@router.get("/topics")
def topics():
    return _read_topics()


@router.get("/dlsa-contacts")
def dlsa_contacts():
    return _read_dlsa_contacts()


@router.post("/topic-guidance")
def topic_guidance(payload: TopicGuidanceRequest):
    data = _read_topics()
    if payload.topic_id == "other-disputes":
        other = data["other_disputes"]
        guidance_fields = {"possibly_relevant", "next_steps", "documents_to_gather", "who_can_help", "see_a_lawyer_now_if", "what_we_cannot_tell_from_your_answers"}
        topic = {"title": other["title"], "guidance": {key: other[key] for key in guidance_fields}}
        answers = {}
    else:
        topic = next((item for item in data["topics"] if item["id"] == payload.topic_id), None)
        if topic is None:
            raise HTTPException(status_code=422, detail="Choose one of the listed topics.")
        answers = {key: value[:100] for key, value in payload.answers.items() if isinstance(value, str)}

    guidance = json.loads(json.dumps(topic["guidance"]))
    for variant in topic.get("guidance_variants", []):
        if all(answers.get(key) == value for key, value in variant["when"].items()):
            for key, value in variant["overrides"].items():
                if key == "next_steps":
                    guidance[key].update(value)
                else:
                    guidance[key] = value
            break

    contact_index = data["contacts"]
    guidance["who_can_help"] = [
        {"name": contact_index[contact_id]["name"], "what_they_do": contact_index[contact_id]["what_they_do"],
         "phone": contact_index[contact_id]["phone"], "verified": contact_index[contact_id]["verified"],
         "verification_label": contact_index[contact_id]["verification_label"]}
        for contact_id in guidance["who_can_help"] if contact_id in contact_index
    ]
    title = topic["title"]
    guidance["what_you_told_us"] = f"You chose {title}. The answers you selected help shape these general next steps; they do not establish which rule applies."
    guidance["topic_id"] = payload.topic_id
    guidance["topic_title"] = title
    guidance["disclaimer"] = "General information, not legal advice. A lawyer or legal aid can confirm what may relate to your situation. Contact numbers are marked TODO: verify."
    return guidance

@router.get("/ai-status")
def ai_status(): return gemini_status()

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
async def explain_text(payload: TextRequest, request: Request):
    await _enforce_rate_limit(request)
    if not payload.text.strip():
        raise HTTPException(status_code=422, detail="Please paste document text or choose a PDF first.")
    try:
        return await explain_with_optional_gemini(payload.text)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        raise HTTPException(status_code=500, detail="The document could not be explained. Please try again.")

@router.post("/documents/explain")
async def explain_file(request: Request):
    await _enforce_rate_limit(request)
    filename = unquote(request.headers.get("x-filename", ""))
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().casefold()
    if not filename.casefold().endswith(".pdf") or content_type != "application/pdf":
        raise HTTPException(status_code=415, detail="Choose a PDF file. Other file types are not supported.")
    contents = await _read_pdf_body(request)
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="This file is not a readable PDF. Please choose a PDF file.")
    try:
        extracted_text = extract_pdf(contents)
        return await explain_with_optional_gemini(extracted_text)
    except ValueError as exc:
        if str(exc) == SCANNED_PDF_MESSAGE:
            raise HTTPException(status_code=422, detail=SCANNED_PDF_MESSAGE) from exc
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        raise HTTPException(status_code=422, detail="This PDF could not be processed. Please try another file.")

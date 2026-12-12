import re
from pypdf import PdfReader
from io import BytesIO

MAX_CHARS = 30000
TERM_MAP = {
    "hereinafter": "from this point onward in the document",
    "indemnify": "to cover specified losses or claims",
    "jurisdiction": "the authority or area where a case may be handled",
    "whereas": "a statement introducing background or reasons",
    "notwithstanding": "despite another stated rule or condition",
    "prima facie": "based on an initial review; subject to fuller examination",
    "arbitration": "a process where a neutral person decides a dispute outside court",
    "termination": "ending an agreement or relationship",
    "breach": "failure to meet a duty or agreement",
    "liable": "legally responsible in the context described"
}

def extract_pdf(raw: bytes) -> str:
    reader = PdfReader(BytesIO(raw))
    if reader.is_encrypted:
        raise ValueError("This PDF is password-protected. Please provide an unlocked copy.")
    text = "\n".join((page.extract_text() or "") for page in reader.pages[:60])
    if not text.strip():
        raise ValueError("No selectable text was found. This PDF may be a scan; OCR is not available in this MVP.")
    return text[:MAX_CHARS]

def explain(text: str) -> dict:
    clean = re.sub(r"\s+", " ", text).strip()[:MAX_CHARS]
    if len(clean) < 40:
        raise ValueError("Please provide at least a few lines of document text.")
    sentences = re.split(r"(?<=[.!?])\s+", clean)
    summary = " ".join(sentences[:4])
    if len(summary) > 700:
        summary = summary[:697].rsplit(" ", 1)[0] + "…"
    dates = re.findall(r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4})\b", clean, re.I)
    points = []
    for sentence in sentences:
        if re.search(r"\b(pay|payment|reply|respond|appear|attend|submit|vacate|deliver|within|by\s+\d|deadline|notice|required to)\b", sentence, re.I):
            points.append(sentence[:300])
        if len(points) >= 8: break
    for date in dates[:8]:
        if not any(date.lower() in p.lower() for p in points): points.append(f"Date found in document: {date}")
    terms = [f"{word.title()}: {definition}" for word, definition in TERM_MAP.items() if re.search(rf"\b{re.escape(word)}\b", clean, re.I)][:8]
    return {"summary": summary, "important_points": points, "terms": terms, "questions": ["What does this document ask me to do, and by when?", "What could happen if I do not respond or act by the date shown?", "Does this document affect any rights or options I may have?", "What should I keep or send in response?"], "disclaimer": "This is an automated reading aid, not a legally verified interpretation. Text extraction can miss formatting, handwritten notes, tables or scanned content. Check the original document and ask a qualified advocate before acting, especially if it includes a deadline."}

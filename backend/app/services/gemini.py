import os
from google import genai

def simplify_guidance(guidance: dict) -> str | None:
    """Optionally restate deterministic guidance without adding legal claims."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    context = "\n".join([
        f"Category: {guidance['category']}",
        f"Approved explanation: {guidance['explanation']}",
        "Approved next steps: " + "; ".join(guidance['next_steps']),
        "Official sources: " + "; ".join(f"{x['title']} ({x['url']})" for x in guidance['resources']),
    ])
    prompt = (
        "Rewrite only the approved explanation below in simple, respectful English for a general audience. "
        "Use only facts stated in the supplied material. Do not add laws, sections, deadlines, eligibility decisions, "
        "legal conclusions, predictions, or advice. Do not alter or invent source links. Say applicability depends "
        "on the facts. Return only 1-3 short sentences.\n\n" + context
    )
    try:
        client = genai.Client(api_key=api_key)
        result = client.models.generate_content(model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"), contents=prompt)
        text = (result.text or "").strip()
        return text if text and len(text) <= 900 else None
    except Exception:
        return None

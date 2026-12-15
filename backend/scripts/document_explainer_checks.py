"""Manual integration checks using fictional documents only.

Run from backend with: .venv\\Scripts\\python.exe scripts\\document_explainer_checks.py
The script prints explanation JSON for the fictional termination letter only.
"""

import asyncio
import io
import json
import os
import re
import sys
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from pypdf import PdfWriter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.main import app  # Loads backend/.env without printing its values.
from app.routes.api import MAX_UPLOAD_BYTES, _request_times
from app.services import documents


FAKE_DOCUMENTS = {
    "termination": (
        "TO: Fictional Employee\nDear Ms. Rao,\nFrom: Example Employer\nRef: EMP-01\n"
        "This letter dated 1 June 2024 confirms that Example Employer terminates your employment. "
        "Your January and February salary is pending in the amount of Rs. 30,000. "
        "Please return the company laptop by 20 February 2026. The stated notice period is 30 days. "
        "If you fail to return the laptop, the company says it may deduct the replacement cost from your settlement. "
        "The terms indemnify and jurisdiction appear in the letter."
    ),
    "rental": (
        "This fictional rental notice is dated 4 April 2026. It says Rs. 24,000 in rent arrears is pending. "
        "Please vacate within 15 days and reply on or before 19 April 2026. "
        "If you fail to reply, the sender says it may contact you again."
    ),
    "consumer": (
        "This fictional refund rejection letter is dated 5 May 2026. It concerns a product priced at Rs. 12,000. "
        "The seller states a 7-day replacement policy and a 1-year warranty. "
        "Please reply within 15 days, on or before 20 May 2026."
    ),
}
REQUIRED_FIELDS = {
    "summary", "important_dates", "money_items", "actions_required",
    "consequences_if_not_complied", "unfamiliar_terms", "questions_for_lawyer",
    "uncertainties", "document_truncated", "disclaimer", "ai_generated",
}


def check_output(name: str, result: dict, source: str) -> None:
    assert REQUIRED_FIELDS <= result.keys(), f"{name}: missing response fields"
    assert len(result["questions_for_lawyer"]) == 5, f"{name}: expected five questions"
    assert all("date" in item and "label" in item for item in result["important_dates"])
    assert all("amount" in item and "relates_to" in item for item in result["money_items"])
    assert not re.search(r"\b(?:Act|Section)\s+\d+", json.dumps(result), re.I), f"{name}: an Act/section number appeared"
    for date in re.findall(r"\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b", source, re.I):
        assert any(date.casefold() in item["date"].casefold() for item in result["important_dates"]), f"{name}: missed {date}"
    amounts = re.findall(r"\bRs\.?\s?[\d,]+", source, re.I)
    for amount in amounts:
        assert any(amount.casefold().replace(" ", "") in item["amount"].casefold().replace(" ", "") for item in result["money_items"]), f"{name}: missed {amount}"


class _FakeModels:
    async def generate_content(self, **_kwargs):
        return type("Response", (), {"text": "not valid JSON"})()


class _FakeEmptyMoneyModels:
    async def generate_content(self, **_kwargs):
        response = {
            "summary": "The letter describes a fictional employment issue. It refers to salary and laptop return details. It does not explain every point.",
            "important_dates": [],
            "money_items": [],
            "actions_required": [],
            "consequences_if_not_complied": [],
            "unfamiliar_terms": [],
            "questions_for_lawyer": ["Question one?", "Question two?", "Question three?", "Question four?", "Question five?"],
            "uncertainties": [],
        }
        return type("Response", (), {"text": json.dumps(response)})()


class _FakeClient:
    def __init__(self, **_kwargs):
        self.aio = self
        self.models = _FakeModels()

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args):
        return False

    def close(self):
        pass


class _FakeEmptyMoneyClient(_FakeClient):
    def __init__(self, **_kwargs):
        self.aio = self
        self.models = _FakeEmptyMoneyModels()


async def main() -> None:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Set GEMINI_API_KEY in backend/.env before running the Gemini integration checks.")

    original_key = os.environ.get("GEMINI_API_KEY")
    ai_results = {}
    ai_failures = {}
    try:
        for name, source in FAKE_DOCUMENTS.items():
            result = await documents.explain_with_optional_gemini(source)
            check_output(name, result, source)
            if not result["ai_generated"]:
                ai_failures[name] = result.get("debug_error", "Gemini call failed; no development detail was returned.")
            ai_results[name] = result

        os.environ["GEMINI_API_KEY"] = ""
        fallback_results = {}
        for name, source in FAKE_DOCUMENTS.items():
            result = await documents.explain_with_optional_gemini(source)
            check_output(name, result, source)
            assert result["ai_generated"] is False
            fallback_results[name] = result
        if documents._debug_enabled():
            assert "debug_error" in fallback_results["termination"]

        os.environ["GEMINI_API_KEY"] = "safe-test-placeholder"
        with patch("google.genai.Client", _FakeEmptyMoneyClient):
            empty_ai_money = await documents.explain_with_optional_gemini(FAKE_DOCUMENTS["termination"])
        assert empty_ai_money["ai_generated"] is True
        assert any(item["amount"] == "Rs. 30,000" for item in empty_ai_money["money_items"])

        with patch("google.genai.Client", _FakeClient):
            invalid_json = await documents.explain_with_optional_gemini(FAKE_DOCUMENTS["termination"])
        assert invalid_json["ai_generated"] is False
        assert "debug_error" in invalid_json if documents._debug_enabled() else "debug_error" not in invalid_json

        async def fail_wait(coroutine, timeout=None):
            coroutine.close()
            raise asyncio.TimeoutError

        with patch("google.genai.Client", _FakeClient), patch.object(documents.asyncio, "wait_for", side_effect=fail_wait):
            timed_out = await documents.explain_with_optional_gemini(FAKE_DOCUMENTS["termination"])
        assert timed_out["ai_generated"] is False

        os.environ["GEMINI_API_KEY"] = ""
        gibberish = await documents.explain_with_optional_gemini("qzxv 9281 blorf no readable details xyzzy.")
        assert gibberish["ai_generated"] is False and gibberish["uncertainties"]
        previous_environment = documents.ENVIRONMENT
        documents.ENVIRONMENT = "production"
        production_fallback = await documents.explain_with_optional_gemini(FAKE_DOCUMENTS["termination"])
        assert "debug_error" not in production_fallback
        documents.ENVIRONMENT = previous_environment

        client = TestClient(app)
        empty_response = client.post("/api/documents/explain-text", json={"text": ""})
        jpg_response = client.post("/api/documents/explain", headers={"Content-Type": "image/jpeg", "X-Filename": "photo.jpg"}, content=b"\xff\xd8\xff")
        big_response = client.post("/api/documents/explain", headers={"Content-Type": "application/pdf", "X-Filename": "large.pdf"}, content=b"%PDF-" + b"x" * MAX_UPLOAD_BYTES)
        pdf_buffer = io.BytesIO()
        writer = PdfWriter()
        writer.add_blank_page(width=200, height=200)
        writer.write(pdf_buffer)
        scanned_response = client.post("/api/documents/explain", headers={"Content-Type": "application/pdf", "X-Filename": "scan.pdf"}, content=pdf_buffer.getvalue())
        assert empty_response.status_code == 422
        assert jpg_response.status_code == 415
        assert big_response.status_code == 413
        assert scanned_response.status_code == 422 and "OCR is not supported yet" in scanned_response.json()["detail"]

        _request_times.clear()
        first_ten = [client.post("/api/documents/explain-text", json={"text": ""}).status_code for _ in range(10)]
        rate_limited = client.post("/api/documents/explain-text", json={"text": ""})
        assert first_ten == [422] * 10 and rate_limited.status_code == 429

        split = documents.split_sentences("Mr. Rao told Ms. Sen that Rs. 5,000 was due. No. 4 is the reference. Dr. Iyer replied. 1. Return the laptop. 2. Reply by 20 February 2026.")
        assert len(split) == 5 and not any(item.startswith(("1.", "2.")) for item in split)
        assert any("20 February 2026" in item for item in split)

        print("AI_TERMINATION_OUTPUT")
        print(json.dumps(ai_results["termination"], ensure_ascii=False, indent=2))
        print("FALLBACK_TERMINATION_OUTPUT")
        print(json.dumps(fallback_results["termination"], ensure_ascii=False, indent=2))
        print("SCENARIO_CHECKS")
        print(json.dumps({name: {"ai_generated": ai_results[name]["ai_generated"], "gemini_error": ai_failures.get(name), "fallback_generated": not fallback_results[name]["ai_generated"], "dates": ai_results[name]["important_dates"], "money_items": ai_results[name]["money_items"], "question_count": len(ai_results[name]["questions_for_lawyer"])} for name in FAKE_DOCUMENTS}, ensure_ascii=False, indent=2))
        print("NEGATIVE_CASES")
        print(json.dumps({"empty_text": {"status": empty_response.status_code, **empty_response.json()}, "jpg": {"status": jpg_response.status_code, **jpg_response.json()}, "oversized_pdf": {"status": big_response.status_code, **big_response.json()}, "scanned_pdf": {"status": scanned_response.status_code, **scanned_response.json()}, "gibberish_has_uncertainties": bool(gibberish["uncertainties"]), "ai_empty_money_uses_heuristic_amount": any(item["amount"] == "Rs. 30,000" for item in empty_ai_money["money_items"]), "invalid_json_falls_back": not invalid_json["ai_generated"], "timeout_falls_back": not timed_out["ai_generated"], "debug_hidden_in_production": "debug_error" not in production_fallback, "rate_limit_first_10_statuses": first_ten, "rate_limit_11th": {"status": rate_limited.status_code, **rate_limited.json()}, "abbreviation_date_splitting": split}, ensure_ascii=False, indent=2))
        if ai_failures:
            raise SystemExit(2)
    finally:
        if original_key is None:
            os.environ.pop("GEMINI_API_KEY", None)
        else:
            os.environ["GEMINI_API_KEY"] = original_key


if __name__ == "__main__":
    asyncio.run(main())

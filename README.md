# NyayaSetu

A responsive legal-information MVP for India, with plain-language rights guides, a guided issue navigator, in-memory document explanation, legal preparation notes and official legal-aid links. This is general information, not legal advice.

## Project structure

```text
frontend/                 React, Vite, React Router, Tailwind CSS
  src/components/         Shared navigation, disclaimer and UI elements
  src/pages/              Home, rights, navigator, document, preparation, legal help
  src/services/           FastAPI client
  src/data/               Category metadata
backend/app/
  routes/                 FastAPI endpoints
  services/               Guidance rules and PDF/document processing
  data/articles.json      Source-linked legal article metadata
```

## Run locally

Requirements: Node.js 20+, npm, Python 3.11+.

Run these commands in **two separate PowerShell terminals**, starting from the project folder. Copy each example environment file only the first time; keep real `.env` files out of Git.

Frontend terminal:

```powershell
cd "C:\Users\SuperAdmin\OneDrive\Desktop\community proj\frontend"
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Backend terminal:

```powershell
cd "C:\Users\SuperAdmin\OneDrive\Desktop\community proj\backend"
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Frontend runs at http://localhost:5173; API docs at http://localhost:8000/docs. The navigator uses keyword rules and deterministic guidance. Gemini is optional and used only by the Document Explainer when `GEMINI_API_KEY` is set. In that case, extracted document text (up to 12,000 characters) and the approved glossary are sent to Google Gemini. NyayaSetu processes the request in memory and does not write document text to files or a database; if Gemini is unavailable, times out or returns invalid output, a rule-based explanation is used. The model is read from `GEMINI_MODEL` in the local backend environment file (the example is `gemini-3.5-flash-lite`).

The Get Guidance page loads its ten grouped topics from `GET /api/topics`. Safety keyword checks happen locally in the browser before ordinary topic matching. The browser sends only the selected topic ID and optional answer choices to `POST /api/topic-guidance`; the typed description is not sent to the backend. Safety contact numbers in this guidance are marked `Not yet verified` until checked by the project owner.

Run the fictional Document Explainer integration checks from the backend folder after setting `GEMINI_API_KEY` in `backend/.env`:

```powershell
.venv\Scripts\python.exe scripts\document_explainer_checks.py
```

The script makes three live Gemini calls using fictional letters, repeats the letters with the key blank to verify the rule-based fallback, checks invalid-JSON and timeout fallback behavior, and checks empty text, a `.jpg`, an oversized PDF and a PDF with no extractable text. It prints the full AI and fallback results for the fictional termination letter. It does not print the API key or write test documents to disk.

## Environment variables

Frontend (`frontend/.env`): `VITE_API_BASE_URL` (API base URL; defaults to `http://localhost:8000`).

Backend (`backend/.env`): `FRONTEND_ORIGINS` (comma-separated CORS origins), `MAX_UPLOAD_MB` (positive integer upload limit in MiB; defaults to 5), `GEMINI_API_KEY` (optional; leave blank to use the rule-based explanation), `GEMINI_MODEL` (model name), and `ENVIRONMENT` (`development` shows provider errors in the local UI; set `production` for deployment).

## Deploy

**Vercel:** Import the repo, set Root Directory to `frontend`, build command `npm run build`, output directory `dist`; set `VITE_API_BASE_URL` to the deployed Render API URL.

**Render:** Create a Python Web Service with Root Directory `backend`, build command `pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `FRONTEND_ORIGINS` to the Vercel origin. Free-tier cold starts may take time.

## Content and safety notes

- Rights guide pages are editorially written and link to primary government or legal-service sources. They are not a substitute for qualified legal review; have local counsel review text and current applicability before a public launch.
- Karnataka district contact details are linked to the KSLSA directory rather than copied, because details can change.
- Pasted text and PDF bytes are processed in request memory; no document endpoint writes uploaded content or extracted text to disk or a database. When Gemini is enabled, up to 12,000 extracted characters are sent to Google. PDF text extraction only: scanned-image OCR is not included. File size defaults to 5 MB and is configurable with `MAX_UPLOAD_MB`; extracted text is capped at 30,000 characters. Explain endpoints allow 10 requests per IP in each 60-second window.
- The document explainer falls back to deterministic text heuristics when Gemini is disabled, times out, fails or returns invalid data. It may miss formatting, tables, handwriting, dates and legal significance. Review the original document with a qualified advocate before acting on a deadline.
- Do not commit `.env` files, private legal documents or real personal data. Use synthetic or redacted material for any checks.
- No authentication, database, analytics, tracking or admin dashboard is included.

## External source links

All external application URLs and their verification status are maintained in `frontend/src/data/sources.json`. For Act links that now point to the India Code homepage, use the link's “Search for” text to find the Act.

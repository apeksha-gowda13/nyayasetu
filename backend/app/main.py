import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
from app.routes.api import router

origins = [origin.strip() for origin in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",") if origin.strip()]
app = FastAPI(title="NyayaSetu API", version="1.0.0", description="General legal information and document reading aid. Not legal advice.")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type", "X-Filename"])
app.include_router(router)

@app.get("/")
def root(): return {"name": "NyayaSetu API", "health": "/api/health", "disclaimer": "General information only; not legal advice."}

import os
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.services.log_analyzer import preprocess, reduction_stats
from app.services.llm import analyze

MAX_BYTES = int(os.getenv("MAX_LOG_BYTES", "2000000"))
app = FastAPI(title="RootAura", version="1.0.0")
origins = [v.strip() for v in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if v.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class LogBody(BaseModel):
    text: str = Field(max_length=2_000_000)

def result(raw):
    processed = preprocess(raw); condensed = processed.pop("condensed")
    return {**processed, "stats": reduction_stats(raw, condensed), "condensed": condensed}

@app.get("/api/health")
def health(): return {"status":"ok"}

@app.post("/api/analyze")
async def analyze_text(body: LogBody):
    if not body.text.strip(): raise HTTPException(400, "Provide non-empty log text.")
    if len(body.text.encode("utf-8")) > MAX_BYTES: raise HTTPException(413, "Log input exceeds the configured size limit.")
    data = result(body.text); analysis, source = await analyze(data)
    data["analysis"] = analysis; data["analysis_source"] = source
    return data

@app.post("/api/analyze-file")
async def analyze_file(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith((".log", ".txt")): raise HTTPException(415, "Upload a .log or .txt file.")
    content = await file.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES: raise HTTPException(413, "Log file exceeds the configured size limit.")
    try: raw = content.decode("utf-8-sig")
    except UnicodeDecodeError: raise HTTPException(400, "Log file must be UTF-8 text.")
    if not raw.strip(): raise HTTPException(400, "Log file is empty.")
    data = result(raw); data["analysis"], data["analysis_source"] = await analyze(data)
    return data

import asyncio
from pathlib import Path
import pytest
from pydantic import ValidationError
from app.services.llm import Analysis, analyze, fallback
from app.services.log_analyzer import preprocess

def test_invalid_analysis_is_rejected():
    with pytest.raises(ValidationError):
        Analysis.model_validate({"summary": "missing required fields"})

def test_missing_key_uses_labeled_fallback(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    data = preprocess("ERROR database connection pool exhausted")
    result, source = asyncio.run(analyze(data))
    assert source == "fallback"
    assert "fallback" in result["summary"].lower()

@pytest.mark.parametrize(("filename", "expected"), [
    ("db_pool.log", "Database connection"),
    ("slow_query.log", "database query"),
    ("retry_storm.log", "Upstream API"),
])
def test_planted_sample_root_cause_leads(filename, expected):
    path = Path(__file__).parents[1] / "sample_logs" / filename
    result = fallback(preprocess(path.read_text(encoding="utf-8")))
    assert expected.lower() in result["hypotheses"][0]["title"].lower()
    assert result["hypotheses"][0]["evidence"]

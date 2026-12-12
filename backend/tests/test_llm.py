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
    assert source == "heuristic_fallback"
    assert "fallback" in result["incident_summary"].lower()

def test_gemini_failure_uses_labeled_fallback(monkeypatch):
    import app.services.llm as llm
    secret = "AIza" + "Z" * 35
    monkeypatch.setenv("GEMINI_API_KEY", secret)
    async def fail(_data):
        raise RuntimeError(f"provider rejected key {secret}; Authorization: Bearer private-token")
    monkeypatch.setattr(llm, "_gemini", fail)
    result, source = asyncio.run(llm.analyze(preprocess("ERROR database query timeout")))
    assert source == "heuristic_fallback"
    assert "fallback" in result["uncertainties"][0].lower()


def test_gemini_diagnostic_redacts_credentials(monkeypatch, caplog):
    import app.services.llm as llm
    secret = "AIza" + "X" * 35
    monkeypatch.setenv("GEMINI_API_KEY", secret)
    async def fail(_data):
        raise RuntimeError(f"request failed for {secret}; Authorization: Bearer private-token")
    monkeypatch.setattr(llm, "_gemini", fail)
    with caplog.at_level("WARNING", logger="app.services.llm"):
        asyncio.run(llm.analyze(preprocess("ERROR query timeout")))
    assert "RuntimeError" in caplog.text
    assert "request failed" in caplog.text
    assert secret not in caplog.text
    assert "private-token" not in caplog.text
    assert "[REDACTED]" in caplog.text


def test_response_schema_uses_gemini_compatible_typed_timeline():
    schema = Analysis.model_json_schema()
    assert "additionalProperties" not in str(schema)
    event = Analysis.model_validate({
        "incident_summary": "Investigate timeout",
        "severity": "ERROR",
        "timeline": [{"timestamp": None, "description": "timeout", "severity": "ERROR", "pattern": "timeout", "count": 1, "line": 1}],
        "root_causes": [], "next_steps": [], "immediate_mitigation": [], "uncertainties": [],
    })
    assert event.timeline[0].description == "timeout"

@pytest.mark.parametrize(("filename", "expected"), [
    ("db_pool.log", "Database connection"),
    ("slow_query.log", "database query"),
    ("retry_storm.log", "Upstream API"),
])
def test_planted_sample_root_cause_leads(filename, expected):
    path = Path(__file__).parents[1] / "sample_logs" / filename
    result = fallback(preprocess(path.read_text(encoding="utf-8")))
    assert expected.lower() in result["root_causes"][0]["title"].lower()
    assert result["root_causes"][0]["evidence"]

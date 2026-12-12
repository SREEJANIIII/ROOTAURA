from app.services.log_analyzer import preprocess, reduction_stats

def test_groups_duplicates_and_time_bounds():
    d = preprocess("2025-01-01T00:00:00Z ERROR connection pool exhausted\n2025-01-01T00:01:00Z ERROR connection pool exhausted")
    assert d["line_count"] == 2 and d["unique_error_patterns"] == 1
    assert d["patterns"][0]["count"] == 2
    assert d["patterns"][0]["first_seen"].startswith("2025-01-01T00:00")
    assert d["patterns"][0]["last_seen"].startswith("2025-01-01T00:01")

def test_missing_timestamps_and_stack_lines():
    d = preprocess("ERROR request failed\nTraceback (most recent call last):\n  File \"app.py\", line 8\nValueError: invalid input")
    assert d["timeline"][0]["timestamp"] is None
    assert d["patterns"][0]["stack"]

def test_empty_and_token_reduction():
    assert preprocess("")["line_count"] == 0
    assert reduction_stats("abcde", "abc")["reduction_percent"] == 50.0

def test_three_sample_sets_are_grouped():
    from pathlib import Path
    root = Path(__file__).parents[1] / "sample_logs"
    for name in ("db_pool.log", "slow_query.log", "retry_storm.log"):
        result = preprocess((root / name).read_text())
        assert result["line_count"] >= 5
        assert result["unique_error_patterns"] >= 1

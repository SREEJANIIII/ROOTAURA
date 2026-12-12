"""Deterministic log preprocessing. Raw content is never interpreted as instructions."""
from collections import Counter, defaultdict
from datetime import datetime
import re

TIMESTAMP = re.compile(r"(?P<ts>\d{4}-\d{2}-\d{2}[T ][0-9:.+-]+Z?|\d{4}/\d{2}/\d{2}[ T][0-9:.,]+|\[[0-3]\d/[A-Za-z]{3}/\d{4}:[^]]+\]|\d{2}/\d{2}/\d{4}[ T][0-9:.,]+)")
LEVEL = re.compile(r"\b(CRITICAL|FATAL|ERROR|ERR|WARNING|WARN|INFO|DEBUG)\b", re.I)
STACK = re.compile(r"^(?:\s+(?:File \"|at |\^|\w+Error:)|Traceback \(most recent call last\))")
VOLATILE = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b|\b[0-9a-f]{8,}\b|\b\d{2,}\b|/[\w./-]+", re.I)

def _parse_time(value):
    if not value: return None
    candidate = value.strip("[]")
    for fmt in ("%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d %H:%M:%S,%f", "%Y-%m-%d %H:%M:%S", "%Y/%m/%d %H:%M:%S", "%d/%b/%Y:%H:%M:%S %z", "%m/%d/%Y %H:%M:%S"):
        try: return datetime.strptime(candidate, fmt).isoformat()
        except ValueError: pass
    return candidate

def normalize(message):
    message = VOLATILE.sub("<var>", message.lower())
    return re.sub(r"\s+", " ", message).strip()[:300] or "unclassified log event"

def preprocess(raw):
    lines = [s for s in raw.splitlines() if s.strip()]
    groups, timeline, pending = {}, [], None
    for index, line in enumerate(lines, 1):
        tm = TIMESTAMP.search(line); level_m = LEVEL.search(line)
        level = level_m.group(1).upper() if level_m else "INFO"
        if level == "ERR": level = "ERROR"
        if level == "WARN": level = "WARNING"
        ts = _parse_time(tm.group("ts")) if tm else None
        msg = line[tm.end():].strip(" -:") if tm else line.strip()
        if STACK.match(line) and pending:
            pending["evidence"].append(line[:500]); pending["stack"].append(line[:500]); continue
        is_error = level in ("ERROR", "CRITICAL") or bool(re.search(r"\b(exception|failed|failure|timeout|refused|traceback)\b", msg, re.I))
        pattern = normalize(msg)
        if is_error:
            if pattern not in groups: groups[pattern] = {"pattern": pattern, "count": 0, "first_seen": ts, "last_seen": ts, "level": level, "evidence": [], "stack": []}
            g = groups[pattern]; g["count"] += 1; g["last_seen"] = ts or g["last_seen"]
            if len(g["evidence"]) < 3: g["evidence"].append(line[:500])
            pending = g
        else: pending = None
        timeline.append({"timestamp": ts, "description": msg[:300], "severity": level, "pattern": pattern if is_error else None, "count": 1, "line": index})
    timeline.sort(key=lambda e: (e["timestamp"] is None, e["timestamp"] or "", e["line"]))
    top = sorted(groups.values(), key=lambda g: (-g["count"], g["first_seen"] or ""))[:10]
    condensed = "\n".join(f"{g['level']} x{g['count']} [{g['first_seen'] or 'unknown'}..{g['last_seen'] or 'unknown'}] {g['pattern']} | evidence: {' || '.join(g['evidence'][:2])}" for g in top)
    if not condensed: condensed = "No error patterns detected. Events:\n" + "\n".join(e["description"][:200] for e in timeline[:30])
    return {"line_count": len(lines), "unique_error_patterns": len(groups), "condensed_log_count": len(top), "timeline": timeline[:200], "patterns": top, "condensed": condensed}

def reduction_stats(raw, condensed):
    # Stable estimate: one token per four UTF-8 bytes, rounded up.
    original_bytes, condensed_bytes = len(raw.encode("utf-8")), len(condensed.encode("utf-8"))
    ot, ct = (original_bytes + 3)//4, (condensed_bytes + 3)//4
    return {"original_bytes": original_bytes, "condensed_bytes": condensed_bytes, "original_tokens_estimate": ot, "condensed_tokens_estimate": ct, "reduction_percent": round(max(0, (ot-ct)/ot*100), 1) if ot else 0}

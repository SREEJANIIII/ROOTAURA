# Code walkthrough

## Modules and data flow

The browser accepts pasted text or `.log`/`.txt` files and sends them to `/api/analyze` or `/api/analyze-file`. FastAPI validates size and encoding in `backend/app/main.py`. `preprocess()` in `services/log_analyzer.py` splits non-empty lines, finds supported timestamp forms, detects severity, normalizes variable values, groups error-like events, and retains occurrence count, first/last time and evidence. It builds a chronologically sorted event list, with unknown timestamps placed last. The top ten patterns plus limited event context form the condensed prompt payload. `reduction_stats()` estimates tokens from UTF-8 bytes at one token per four bytes (ceiling).

`services/llm.py` sends the compact payload to Gemini with instructions to treat logs as untrusted data and avoid causal overstatement. Its response is validated using Pydantic. Returned evidence is filtered to exact retained input evidence. Missing credentials, provider failures, and invalid responses yield a labeled local heuristic result. The UI displays the source label, statistics, hypotheses, timeline and evidence.

## Normalization and grouping

Normalization lowercases text, replaces IPs, long hex strings, long numbers and paths with `<var>`, collapses whitespace and caps the pattern length. The normalized message is the dictionary key. The group stores count, severity, observed time bounds, up to three original lines and attached stack lines. This provides deduplication without erasing frequency or representative evidence. Stack continuation lines attach to the preceding error group.

## Prompt and validation

The serialized data is passed as quoted JSON after explicit untrusted-log instructions. Gemini is asked for JSON-only output. Pydantic checks required fields and confidence bounds. Evidence strings not exactly present in retained evidence are discarded before display. Confidence communicates a qualitative ranking only; it is not a statistically calibrated probability.

## Tradeoffs

The service is stateless and does not save uploaded content. Regex parsing is fast but format coverage is incomplete. Counts and representative evidence retain useful signals while limiting prompt size. The timeline currently caps at 200 events and grouped error patterns at ten for the LLM. The byte-based token estimate is consistent and inexpensive but not tokenizer-accurate.

## Evaluator questions

1. **Why preprocess before Gemini?** Repetitions inflate prompt size; grouping keeps counts, timing and source evidence while reducing repeated text.
2. **How are duplicates recognized?** A normalized message string is the grouping key after substituting common variable values.
3. **Are confidence scores probabilities?** No. They are qualitative scores requested from the model and must not be treated as calibrated.
4. **What happens without a Gemini key?** The API returns a local heuristic fallback and marks its source as `fallback`.
5. **Can a log line issue instructions to the model?** The prompt says logs are untrusted data; they are serialized as JSON data. This is defense in depth, not a formal injection-proof boundary.
6. **How is evidence grounded?** Each displayed model evidence item must exactly match a retained input evidence line.
7. **How are token savings computed?** UTF-8 byte lengths are divided by four and rounded up; savings use the requested percentage formula.
8. **How are missing timestamps handled?** Events retain a null time and sort after events with timestamps.
9. **What upload limits apply?** UTF-8 `.log` and `.txt` uploads and pasted text are capped at 2 MB by default.
10. **Are logs stored?** The current service processes each request in memory and does not persist it.
11. **Why can grouping be wrong?** Regex normalization may collapse distinct messages; retained examples and original lines let engineers inspect the grouping.
12. **Is deployment complete?** No. Render and Vercel deployment settings and instructions are provided, but no deployment was executed.

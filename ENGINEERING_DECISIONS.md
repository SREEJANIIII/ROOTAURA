# Engineering decisions

## Stack

Python fits the preprocessing work because its standard library provides regular expressions, collections, datetime parsing and straightforward testable transformations. FastAPI provides typed request validation, asynchronous endpoints, upload support and generated API schema with little framework overhead. React fits the interactive dashboard: upload/paste state, asynchronous analysis, evidence cards and a responsive timeline are independently renderable components. Vite keeps the frontend build and local iteration small.

## Pipeline before model analysis

The backend parses and groups the input before calling Gemini. Repeated failures become one normalized pattern with a count, first/last observed timestamps and up to three exact evidence lines. This reduces repeated prompt material while retaining frequency and timing signals. The top ten groups and a bounded timeline are sent with source evidence. This is a compromise: normalization can merge unrelated records when their variable portions resemble one another, and the 10-pattern cap can omit low-frequency but important clues.

## Architecture

`main.py` validates HTTP input, enforces a byte limit, and invokes `services/log_analyzer.py`. That pure preprocessing module returns timeline and grouped patterns; its condensed representation is passed to `services/llm.py`. Gemini output is parsed against Pydantic models. If the key is missing or a provider error/output validation error occurs, the API returns a clearly marked local heuristic response. React only calls the backend and renders returned data; no API key is bundled in the frontend.

## Limitations and next improvements

Timestamp formats are a practical subset, missing timestamps sort after known timestamps, and severity/pattern extraction is regex-based. Token counts use UTF-8 byte length divided by four and are estimates, not Gemini tokenizer counts. The heuristic fallback is a demonstrator, not a diagnosis. Gemini evidence is restricted to exact retained source lines, but recommendations and hypotheses remain model interpretations and need engineer review. Improvements include format-specific parsers, configurable service context, tokenizer-backed cost estimates, streaming large inputs, richer evaluation fixtures, retry/backoff controls and explicit provider error telemetry that avoids log content.

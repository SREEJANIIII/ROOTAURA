# Security notes

- Keep `GEMINI_API_KEY` in backend environment/secret settings only. `.env` is ignored; `.env.example` contains placeholders. Never define the provider key as a Vite variable.
- Configure exact production UI origins in `CORS_ORIGINS`; wildcard origins and credentials are not enabled.
- Inputs are capped at 2 MB by default. Uploads must use `.log` or `.txt`, decode as UTF-8, and contain non-whitespace text. Uploaded filenames are not used as filesystem paths.
- Log content is untrusted. The model prompt labels it as data and explicitly rejects embedded instructions. This mitigates prompt injection but cannot guarantee that a generative model will always follow the boundary.
- Provider errors return a labeled fallback without exposing provider exception text or stack traces. Request content is not written to application logs or persisted by this service.
- Logs may contain personal data, credentials, or internal addresses. Redact sensitive data before submitting. Data is transmitted to Gemini when configured; review the provider's terms and organization policy before using production logs.
- Production checklist: configure API key as a platform secret; set exact CORS origin; use HTTPS; keep dependencies current; restrict access at the hosting/network layer if needed; monitor request rate and provider quota; review retention and privacy requirements; rotate exposed credentials immediately.

The sample files are synthetic. Deployment is not yet live or verified.

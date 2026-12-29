# Glasswing — Open-Source Docs AI Readability & Multi-Model Drift Auditor

**Glasswing** is a dual-origin **Open Agentic Website** (MVP Profile 0.3) that audits any public open-source documentation URL for AI coding-agent readability, draws numbered annotation boxes directly onto a sandboxed real-HTML preview of the page, benchmarks models across Mozilla Otari or OpenRouter (BYOK), and exports three ready-to-use files:
1. **`llms.txt`**
2. **Documentation PR Diff (`PATCH.diff`)**
3. **Open Agentic Web `agent-manifest.json`** starter config

## Dual-Origin Architecture
```text
Origin A · Glasswing (https://glasswing-web.vercel.app)
  ├── /api/fetch-doc.mjs       (SSRF-guarded read-only HTML + llms.txt + robots.txt fetcher)
  ├── Sandboxed Real HTML      (<iframe sandbox="allow-same-origin" srcdoc> with direct DOM boxes)
  ├── Multi-Model Matrix       (Install · API · Zero Drift · Docs Cited; Otari/OpenRouter BYOK)
  └── docs_auditor + export_architect
            │
            │  Browser Consent Card (<140 chars) + Visible Peer Trace
            ▼
Origin B · CodeJudge (https://codejudge-peer.vercel.app)
  └── Independent spec-grounded code verifier (C1–C5, callerOrigins: ["*"])
```

## License
MIT (browser runtime in `runtime/` is Apache-2.0 from Cognizant AI Labs `agentic-web`).

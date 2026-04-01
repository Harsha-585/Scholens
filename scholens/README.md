# Scholens — Intelligent Pre-Submission Paper Review System

> AI-powered peer review simulation that helps researchers identify weaknesses before submission using local/cloud LLMs + RAG (Retrieval-Augmented Generation).

---

## Features

- **Upload PDF, DOCX, or TXT** — automatic text extraction and section detection
- **RAG-powered analysis** — explicit retrieval from Semantic Scholar (literature) + Crossref (standards/policies) before AI synthesis
- **6-dimensional scoring** — Structure, Methodology, Literature, Clarity, Contribution, Ethics
- **Structured findings** — Critical / Major / Minor with location, description, and actionable fix
- **Improvement plan** — prioritized actions with effort/impact ratings and revision roadmap
- **Venue fit analysis** — tailored to target conference or journal
- **Persistent review history** — file-backed local storage keeps reviews across backend restarts
- **Evidence traceability** — inspect which standards and papers were retrieved for each review
- **Export** — download full report as `.txt`

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router, Recharts, Lucide |
| Backend | Node.js, Express, Multer |
| AI | Ollama (local), OpenAI GPT (cloud), Gemini Pro (cloud), or Anthropic Claude (cloud/fallback) |
| Retrieval (RAG) | Semantic Scholar Graph API + Crossref Works API |
| File parsing | pdf-parse (PDF), mammoth (DOCX) |
| Styling | Pure CSS with CSS variables (no framework) |

---

## Quick Start

### 1. Prerequisites
- Node.js 18+
- [Ollama](https://ollama.com/) installed locally (recommended)
- Optional: an [OpenAI API key](https://platform.openai.com/api-keys) for GPT inference
- Optional: a [Gemini API key](https://aistudio.google.com/app/apikey) for cloud inference
- Optional: an [Anthropic API key](https://console.anthropic.com/) for fallback

### 2. Clone / unzip and install
```bash
# From the project root:
npm run install:all
# This installs dependencies for root, backend, and frontend
```

### 3. Configure environment
```bash
cd backend
cp .env.example .env
# Edit .env and set one provider: OLLAMA_MODEL, GEMINI_API_KEY, or ANTHROPIC_API_KEY
# or OPENAI_API_KEY for GPT-based inference
```

If using Ollama, pull a model once:
```bash
ollama pull llama3.1:8b-instruct
```

### 4. Start development servers
```bash
# From project root — starts both backend (port 3001) and frontend (port 5173)
npm run dev
```

Then open **http://localhost:5173**

---

## Project Structure

```
scholens/
├── package.json                  # Root scripts (dev, install:all)
├── README.md
│
├── backend/
│   ├── server.js                 # Express app entrypoint
│   ├── package.json
│   ├── .env.example              # → copy to .env and fill in key
│   ├── routes/
│   │   ├── review.js             # POST /api/review — main analysis endpoint
│   │   ├── upload.js             # POST /api/upload — file parsing
│   │   └── history.js            # GET/DELETE /api/history
│   └── services/
│       ├── claudeService.js      # Anthropic API calls with RAG (web_search)
│       ├── fileParser.js         # PDF / DOCX / TXT extraction
│       ├── ragRetriever.js       # External retrieval (standards + literature)
│       └── historyStore.js       # File-backed review store (backend/data/reviews.json)
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx              # React entry
        ├── App.jsx               # Router
        ├── styles/
        │   └── global.css
        ├── utils/
        │   └── api.js            # Axios API helpers
        ├── components/
        │   ├── Layout.jsx        # Header, nav, footer
        │   ├── ScoreRing.jsx     # Animated SVG score ring
        │   ├── FindingCard.jsx   # Expandable finding with severity
        │   ├── DimensionBars.jsx # Animated score bars
        │   ├── Checklist.jsx     # Section completeness grid
        │   ├── RelatedRefs.jsx   # Retrieved references list
        │   └── ImprovementPlan.jsx # Action plan with roadmap
        └── pages/
            ├── ReviewPage.jsx    # Upload + configure + analyze
            ├── ResultsPage.jsx   # Full review report with tabs
            ├── HistoryPage.jsx   # Past reviews list
            └── AboutPage.jsx     # Documentation
```

---

## API Endpoints

### `POST /api/upload`
Upload and parse a paper file.

**Body:** `multipart/form-data` with `file` field (PDF, DOCX, TXT — max 20MB)

**Response:**
```json
{
  "success": true,
  "text": "extracted full text...",
  "filename": "paper.pdf",
  "wordCount": 6432,
  "charCount": 38000,
  "detectedTitle": "Attention Is All You Need"
}
```

---

### `POST /api/review`
Run AI analysis on paper text.

**Body:**
```json
{
  "text": "full paper text or abstract...",
  "domain": "Computer Science / AI",
  "venue": "Top-tier conference (NeurIPS, CVPR…)",
  "dimensions": ["structure", "methodology", "literature", "clarity", "contribution"],
  "paperTitle": "optional title"
}
```

**Response:**
```json
{
  "reviewId": "uuid",
  "review": {
    "paper_title": "...",
    "overall_score": 72,
    "verdict": "Major Revision",
    "dimensions": { "structure": 80, "methodology": 60, ... },
    "findings": [...],
    "related_references": [...],
    "checklist": {...},
    ...
  },
  "improvementPlan": {
    "estimated_revision_time": "2-3 weeks",
    "priority_actions": [...],
    "revision_roadmap": [...]
  }
}
```

---

### `GET /api/history`
Returns list of all stored reviews (persistent on local disk).

### `GET /api/history/:id`
Returns full review data by ID.

### `DELETE /api/history/:id`
Deletes a review.

### `GET /api/health`
Health check — confirms server, API key status, retrieval capabilities, and history storage metadata.

---

## Production Deployment

### Build frontend
```bash
npm run build
# Outputs to frontend/dist/
```

### Set environment variables
```
NODE_ENV=production
PORT=3001
ANTHROPIC_API_KEY=sk-ant-...
CORS_ORIGIN=https://yourdomain.com
```

### Start server
```bash
npm start
# Serves both API and frontend static files
```

### Deploy options
- **Railway**: Connect repo → set env vars → deploy
- **Render**: Web service pointing to `npm start`
- **Fly.io**: `fly launch` from project root
- **Docker**: Add Dockerfile based on `node:20-slim`

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AI_PROVIDER` | No | auto | `auto`, `ollama`, `openai`, `gemini`, or `anthropic` |
| `OLLAMA_BASE_URL` | No | http://127.0.0.1:11434 | Ollama API endpoint |
| `OLLAMA_MODEL` | Recommended | — | Local model name, e.g. `llama3.1:8b-instruct` |
| `OPENAI_API_KEY` | Optional | — | OpenAI API key |
| `OPENAI_MODEL` | No | gpt-4.1-mini | OpenAI model name |
| `GEMINI_API_KEY` | Optional | — | Google Gemini API key |
| `GEMINI_MODEL` | No | gemini-2.5-pro | Gemini model name |
| `ANTHROPIC_API_KEY` | Optional | — | Anthropic API key for cloud/fallback |
| `ANTHROPIC_MODEL` | No | claude-sonnet-4-20250514 | Anthropic model name |
| `PORT` | No | 3001 | Backend server port |
| `NODE_ENV` | No | development | Set to `production` for static serving |
| `CORS_ORIGIN` | No | http://localhost:5173 | Allowed frontend origin |
| `RATE_LIMIT_WINDOW_MS` | No | 900000 (15min) | Rate limit window |
| `RATE_LIMIT_MAX` | No | 20 | Max requests per window |

---

## Extending Scholens

### Add a database
Replace `backend/services/historyStore.js` with a PostgreSQL or MongoDB adapter.
The interface is: `saveReview(id, data)`, `getReview(id)`, `getAllReviews()`, `deleteReview(id)`.

### Add authentication
Add JWT middleware in `backend/middleware/` and protect review/history routes.

### Add email export
Integrate SendGrid or Nodemailer in a new `POST /api/review/:id/email` route.

### Add PDF export
Use `puppeteer` or `@react-pdf/renderer` to generate a styled PDF report.

---

## License

MIT — free to use, modify, and deploy.

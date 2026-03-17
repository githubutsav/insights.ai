# InsightAI — Conversational BI Dashboard

Natural language → interactive multi-chart dashboards, powered by Google Gemini + React + PostgreSQL.

---

## Stack
| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Charts | Recharts, D3.js |
| Drag & Drop | @dnd-kit/sortable |
| Export | html2canvas + jsPDF |
| Backend | Node.js + Express |
| AI | Google Gemini (streaming + model fallback) |
| Database | PostgreSQL |
| File Uploads | Multer + csv-parser |

---

## Quick Start

### 1. Prerequisites
- Node.js ≥ 18
- PostgreSQL running locally (or a connection string)
- Google AI Studio API key → https://aistudio.google.com/

### 2. Database Setup
```bash
psql -U postgres -c "CREATE DATABASE insightai;"
psql -U postgres -d insightai -f server/schema.sql
```

### 3. Server
```bash
cd server
cp .env.example .env        # fill in your values
npm install
npm run dev                 # runs on :3001
```

### 4. Client
```bash
cd client
npm install
npm run dev                 # runs on :5173
```

Open http://localhost:5173

---

## Environment Variables (`server/.env`)
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/insightai
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL_FALLBACKS=gemini-2.5-pro,gemini-2.5-flash,gemini-2.0-flash,gemini-1.5-pro,gemini-1.5-flash
PORT=3001
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=./uploads
```

Gemini fallback behavior:
- The server tries models in `GEMINI_MODEL_FALLBACKS` order (best/newest to older).
- If JSON response mode is not supported by a model, it retries that same model in plain mode.
- If all models fail, `/api/query` returns a structured SSE error with all failed attempts.

---

## Features
- **9 chart types**: Line, Bar, Area, Pie, Scatter, Treemap, Heatmap, Waterfall, Table
- **4 color themes**: Ocean, Fire, Mono, Neon — switchable live
- **Streaming responses**: progress bar as Gemini generates
- **Confidence badges**: per-chart accuracy score
- **Drag-to-reorder** chart cards
- **Fullscreen** expand any chart
- **Export** dashboard as PNG or PDF
- **Date-range picker** filtering all charts simultaneously
- **Save & reload** named dashboards (PostgreSQL)
- **Favorites board** pin important charts
- **Share link** — unique token-based shareable URL
- **CSV upload** with auto schema/type detection
- **Retry** with alternate interpretation
- **Follow-up queries** — multi-turn conversation with context

---

## API Endpoints
| Method | Path | Description |
|---|---|---|
| POST | /api/query | Stream Gemini dashboard generation |
| POST | /api/upload | Upload CSV, detect schema |
| GET | /api/datasets | List uploaded datasets |
| GET | /api/datasets/:id | Get dataset with data |
| GET | /api/dashboards | List saved dashboards |
| POST | /api/dashboards | Save dashboard |
| GET | /api/dashboards/:id | Get dashboard |
| PUT | /api/dashboards/:id | Update dashboard |
| DELETE | /api/dashboards/:id | Delete dashboard |
| POST | /api/share | Generate share token |
| GET | /api/share/:token | Resolve share token |

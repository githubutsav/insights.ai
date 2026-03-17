require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { Pool } = require("pg");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const csv = require("csv-parser");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");

// ─── Setup ────────────────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const DATABASE_URL = (process.env.DATABASE_URL || "").trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const DEFAULT_GEMINI_MODELS = [
  "gemini-2.5-pro",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
  "gemini-1.5-flash",
];

function parseModelFallbacks(value) {
  const parsed = String(value || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  if (!parsed.length) return [...DEFAULT_GEMINI_MODELS];
  return [...new Set(parsed)];
}

const GEMINI_MODELS = parseModelFallbacks(process.env.GEMINI_MODEL_FALLBACKS);

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({ dest: UPLOAD_DIR, limits: { fileSize: 50 * 1024 * 1024 } });
const pool = DATABASE_URL ? new Pool({ connectionString: DATABASE_URL }) : null;
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

if (!DATABASE_URL) {
  console.warn("[db] DATABASE_URL is not set. Persistence endpoints will run in fallback mode.");
}

if (!GEMINI_API_KEY) {
  console.warn("[ai] GEMINI_API_KEY is not set. /api/query will return a configuration error.");
} else {
  console.log(`[ai] Gemini model fallback order: ${GEMINI_MODELS.join(" -> ")}`);
}

const DB_UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "57P01",
  "57P02",
  "57P03",
]);

function dbMessage(err, fallback = "Database unavailable") {
  if (!err) return fallback;
  const msg = (err.message || "").trim();
  return msg || err.code || fallback;
}

function isDbUnavailable(err) {
  if (!pool) return true;
  return DB_UNAVAILABLE_CODES.has(err?.code);
}

function sendDbUnavailable(res, err) {
  return res.status(503).json({
    error: dbMessage(err, "Database unavailable. Set DATABASE_URL and ensure PostgreSQL is running."),
    code: err?.code || "DB_UNAVAILABLE",
  });
}

function sendListFallback(res, scope, err) {
  console.warn(`[db] ${scope} fallback:`, err?.code || "NO_DB", dbMessage(err));
  return res.json([]);
}

function getGeminiErrorInfo(err) {
  const message = (err?.message || "").trim() || "Unknown Gemini error";
  const statusOrCode = err?.status || err?.statusCode || err?.code;
  const status = typeof statusOrCode === "number" ? statusOrCode : null;

  return {
    message,
    status,
    code: status != null ? String(status) : String(statusOrCode || "UNKNOWN"),
  };
}

function isGeminiAuthError(errInfo) {
  const msg = errInfo.message.toLowerCase();
  return errInfo.status === 401
    || errInfo.status === 403
    || /api key|unauthorized|forbidden|permission denied|credentials/.test(msg);
}

function shouldRetryWithoutJsonMode(errInfo) {
  const msg = errInfo.message.toLowerCase();
  return /responsemimetype|response mime type|mime type|unsupported.*mime/.test(msg);
}

function summarizeGeminiError(errInfo) {
  const raw = errInfo.message || "Unknown Gemini error";
  const msg = raw.toLowerCase();

  let shortMessage = raw;
  let hint = "Try another model or retry shortly.";

  const retryMatch = raw.match(/retry in ([\d.]+)s/i) || raw.match(/retryDelay":"(\d+)s"/i);
  const retryAfterSec = retryMatch ? Math.max(1, Math.round(Number(retryMatch[1]))) : null;

  if (isGeminiAuthError(errInfo)) {
    shortMessage = "Gemini authentication failed.";
    hint = "Check GEMINI_API_KEY in server/.env.";
  } else if (errInfo.status === 429 || /quota exceeded|too many requests|rate limit/.test(msg)) {
    shortMessage = "Quota or rate limit exceeded.";
    hint = "Check Gemini quota/billing, then retry.";
  } else if (errInfo.status === 503 || /high demand|service unavailable/.test(msg)) {
    shortMessage = "Model is temporarily overloaded.";
    hint = "Retry in a short while or keep fallback order as-is.";
  } else if (errInfo.status === 404 || /not found|not supported for generatecontent/.test(msg)) {
    shortMessage = "Model is unavailable for this API key/version.";
    hint = "Remove unsupported model from GEMINI_MODEL_FALLBACKS.";
  } else if (shouldRetryWithoutJsonMode(errInfo)) {
    shortMessage = "Model rejected JSON response mode.";
    hint = "Server will retry this model in plain mode.";
  }

  return { shortMessage, hint, retryAfterSec };
}

async function streamGeminiAttempt({ modelName, generationConfig, query, geminiHistory, systemPrompt, send }) {
  let sentChunk = false;

  try {
    const model = genAI.getGenerativeModel({ model: modelName, generationConfig });

    // Some model versions reject systemInstruction payloads; include guidance in chat history for compatibility.
    const historyWithInstructions = [
      {
        role: "user",
        parts: [{ text: `Follow these rules exactly for all responses:\n\n${systemPrompt}` }],
      },
      ...geminiHistory,
    ];

    const chat = model.startChat({
      history: historyWithInstructions,
    });

    const result = await chat.sendMessageStream(query);

    let fullText = "";
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (!text) continue;
      sentChunk = true;
      fullText += text;
      send({ type: "chunk", text });
    }

    return { fullText };
  } catch (err) {
    err.__sentChunk = sentChunk;
    throw err;
  }
}

if (pool) {
  pool.query("SELECT 1").then(() => {
    console.log("[db] PostgreSQL connection check passed.");
  }).catch((err) => {
    console.warn("[db] PostgreSQL connection check failed:", err?.code || "UNKNOWN", dbMessage(err));
  });
}

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "20mb" }));

// ─── Gemini Prompt Builder ────────────────────────────────────────
function buildSystemPrompt(schema, sampleData, aggregations, filters, dateRange) {
  const schemaStr = schema
    ? `\nDataset schema:\n${JSON.stringify(schema, null, 2)}\n`
    : "\nNo dataset uploaded — use demo data context.\n";
  const sampleStr = sampleData
    ? `\nSample rows (first 5):\n${JSON.stringify(sampleData.slice(0, 5), null, 2)}\n`
    : "";
  const aggStr = aggregations
    ? `\nPre-computed aggregations (use these directly — DO NOT modify values):\n${JSON.stringify(aggregations, null, 2)}\n`
    : "";
  const filterStr =
    filters && Object.keys(filters).length
      ? `\nActive filters: ${JSON.stringify(filters)}`
      : "";
  const dateStr =
    dateRange && (dateRange.start || dateRange.end)
      ? `\nDate range: ${dateRange.start || "earliest"} → ${dateRange.end || "latest"}`
      : "";

  return `You are InsightAI, an expert Business Intelligence analyst.
Your job: take a natural-language query and return a complete dashboard JSON.

Available chart types:
- line      → time-series / trends (xKey + series[])
- bar       → comparisons / rankings (xKey + series[])
- area      → cumulative / stacked trends (xKey + series[])
- pie       → proportions / shares (data[{name,value,color}])
- scatter   → correlations (data[{x,y,z,name}], z = bubble size)
- treemap   → hierarchical breakdown (data[{name,value,color}])
- heatmap   → intensity grid (data[{x,y,value}])
- waterfall → period-over-period delta (data[{name,value,isTotal}])
- table     → sortable rows (columns[], rows[])
${schemaStr}${sampleStr}${aggStr}${filterStr}${dateStr}

RETURN ONLY valid JSON — no markdown fences, no prose before/after:
{
  "charts": [
    {
      "id": "c1",
      "type": "bar",
      "title": "Descriptive Title",
      "description": "One-line explanation",
      "xKey": "fieldName",
      "series": [{"key": "fieldName", "name": "Display Label", "color": "#hex"}],
      "columns": [{"key": "f", "label": "Label", "type": "number|string|date"}],
      "rows": [...],
      "data": [...],
      "width": "full|half|third",
      "confidence": 0.95,
      "interpretation": "Why this chart type was chosen"
    }
  ],
  "kpis": [
    {"label": "Total Revenue", "value": "$4.2M", "rawValue": 4200000, "change": "+12.3%", "positive": true, "icon": "revenue"}
  ],
  "insights": ["Specific insight with real numbers from the data"],
  "summary": "One executive summary sentence with the key takeaway"
}

Rules:
1. Select chart types based on data characteristics, not just the query words
2. line = trends over time; bar = compare categories; heatmap = two categorical axes + numeric value
3. waterfall: data must include {name, value, isTotal:bool} — first row is starting value, last is total
4. table: use "columns" and "rows" arrays; for scatter use data=[{x,y,z,name}]
5. Return 2–4 charts that together tell the full story
6. KPIs: rawValue = exact integer, value = formatted string ($X.XM, X.Xk, X%)
7. confidence: 1.0 = exact match to query; 0.7 = good proxy; 0.4 = approximate
8. Never fabricate data — compute only from provided schema/aggregations
9. For ambiguous/unrelated queries return: {"error": "Explanation + what IS available"}`;
}

// ─── POST /api/query  (SSE Streaming) ────────────────────────────
app.post("/api/query", async (req, res) => {
  const { query, schema, sampleData, aggregations, history, filters, dateRange } = req.body;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

  if (!String(query || "").trim()) {
    send({ type: "error", code: "EMPTY_QUERY", message: "Query is required." });
    return res.end();
  }

  if (!genAI) {
    send({
      type: "error",
      code: "MISSING_GEMINI_API_KEY",
      message: "Gemini is not configured. Set GEMINI_API_KEY in server/.env and restart the server.",
    });
    return res.end();
  }

  try {
    const systemPrompt = buildSystemPrompt(schema, sampleData, aggregations, filters, dateRange);

    const geminiHistory = (history || []).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const baseGenerationConfig = { temperature: 0.15, maxOutputTokens: 8192 };
    const attempts = [];

    for (const modelName of GEMINI_MODELS) {
      const variants = [
        {
          mode: "json",
          generationConfig: { ...baseGenerationConfig, responseMimeType: "application/json" },
        },
        {
          mode: "plain",
          generationConfig: { ...baseGenerationConfig },
          onlyIf: shouldRetryWithoutJsonMode,
        },
      ];

      let previousErrorInfo = null;

      for (const variant of variants) {
        if (variant.onlyIf && !variant.onlyIf(previousErrorInfo || { message: "" })) {
          continue;
        }

        try {
          send({ type: "status", phase: "model", model: modelName, mode: variant.mode });

          const { fullText } = await streamGeminiAttempt({
            modelName,
            generationConfig: variant.generationConfig,
            query,
            geminiHistory,
            systemPrompt,
            send,
          });

          send({
            type: "done",
            fullText,
            model: modelName,
            mode: variant.mode,
            attempted: attempts.map((a) => `${a.model}:${a.mode}`),
          });

          return res.end();
        } catch (err) {
          const info = getGeminiErrorInfo(err);
          const summary = summarizeGeminiError(info);
          previousErrorInfo = info;

          attempts.push({
            model: modelName,
            mode: variant.mode,
            code: info.code,
            message: summary.shortMessage,
            hint: summary.hint,
            retryAfterSec: summary.retryAfterSec,
          });
          console.warn(`[ai] Gemini attempt failed (${modelName}/${variant.mode}):`, info.code, summary.shortMessage);

          if (err.__sentChunk) {
            send({
              type: "error",
              code: info.code,
              model: modelName,
              message: `Model ${modelName} failed mid-stream. ${summary.shortMessage} ${summary.hint}`,
            });
            return res.end();
          }

          if (isGeminiAuthError(info)) {
            send({
              type: "error",
              code: info.code,
              model: modelName,
              message: `Gemini authentication failed. ${summary.hint}`,
            });
            return res.end();
          }
        }
      }
    }

    const retryWindows = attempts
      .map((a) => a.retryAfterSec)
      .filter((v) => Number.isFinite(v));
    const minRetrySec = retryWindows.length ? Math.min(...retryWindows) : null;

    const allBusyOrLimited = attempts.length > 0 && attempts.every((a) =>
      a.code === "429" || a.code === "503"
    );

    const allUnavailable = attempts.length > 0 && attempts.every((a) => a.code === "404");

    let finalMessage = "All Gemini model fallbacks failed. Update GEMINI_API_KEY or set GEMINI_MODEL_FALLBACKS in server/.env.";
    if (allBusyOrLimited) {
      finalMessage = `All Gemini models are currently rate-limited or overloaded.${minRetrySec ? ` Retry in about ${minRetrySec}s.` : ""}`;
    } else if (allUnavailable) {
      finalMessage = "Configured Gemini models are unavailable for this API key/version. Update GEMINI_MODEL_FALLBACKS.";
    }

    send({
      type: "error",
      code: "ALL_MODELS_FAILED",
      message: finalMessage,
      attempts,
    });
  } catch (err) {
    console.error("Gemini error:", err);
    send({ type: "error", code: err?.code || "GEMINI_ERROR", message: err.message });
  }

  res.end();
});

// ─── POST /api/upload  (CSV → schema detection + PG storage) ─────
app.post("/api/upload", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  if (!pool) {
    fs.unlink(req.file.path, () => {});
    return sendDbUnavailable(res);
  }

  const rows = [];
  const columnSamples = {};

  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on("headers", (headers) => {
          headers.forEach((h) => (columnSamples[h] = []));
        })
        .on("data", (row) => {
          if (rows.length < 500) rows.push(row);
          Object.entries(row).forEach(([k, v]) => {
            if (columnSamples[k] && columnSamples[k].length < 10) {
              columnSamples[k].push(String(v || "").trim());
            }
          });
        })
        .on("end", resolve)
        .on("error", reject);
    });

    // Infer types from samples
    const schema = Object.entries(columnSamples).map(([name, samples]) => {
      const filled = samples.filter((s) => s !== "");
      const allNum = filled.length > 0 && filled.every((s) => !isNaN(parseFloat(s)) && isFinite(Number(s)));
      const allDate =
        filled.length > 0 &&
        filled.every((s) => {
          const d = new Date(s);
          return !isNaN(d.getTime()) && s.length > 4;
        });
      const uniqueRatio = new Set(filled).size / Math.max(filled.length, 1);
      const type = allNum ? "number" : allDate ? "date" : "string";
      const categorical = type === "string" && uniqueRatio < 0.5 && new Set(filled).size <= 30;

      return {
        name,
        type,
        categorical,
        unique: new Set(filled).size,
        samples: filled.slice(0, 5),
      };
    });

    // Cast numeric columns in rows
    const numericCols = schema.filter((c) => c.type === "number").map((c) => c.name);
    const typedRows = rows.map((r) => {
      const obj = { ...r };
      numericCols.forEach((col) => {
        if (obj[col] !== undefined) obj[col] = parseFloat(obj[col]) || 0;
      });
      return obj;
    });

    // Store in PostgreSQL
    const datasetId = uuidv4();
    const name = (req.body.name || req.file.originalname).replace(/\.csv$/i, "");
    await pool.query(
      "INSERT INTO datasets (id, name, schema, data, row_count) VALUES ($1, $2, $3, $4, $5)",
      [datasetId, name, JSON.stringify(schema), JSON.stringify(typedRows), typedRows.length]
    );

    // Clean up temp file
    fs.unlink(req.file.path, () => {});

    res.json({
      datasetId,
      name,
      schema,
      rowCount: typedRows.length,
      sampleData: typedRows.slice(0, 5),
    });
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    console.error("Upload error:", err);
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "UPLOAD_FAILED" });
  }
});

// ─── GET /api/datasets ───────────────────────────────────────────
app.get("/api/datasets", async (req, res) => {
  if (!pool) return sendListFallback(res, "datasets", { code: "DB_UNAVAILABLE" });
  try {
    const { rows } = await pool.query(
      "SELECT id, name, schema, row_count, created_at FROM datasets ORDER BY created_at DESC LIMIT 50"
    );
    res.json(rows);
  } catch (err) {
    if (isDbUnavailable(err) || err?.code === "42P01") {
      return sendListFallback(res, "datasets", err);
    }
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DATASETS_QUERY_FAILED" });
  }
});

// ─── GET /api/datasets/:id ───────────────────────────────────────
app.get("/api/datasets/:id", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  try {
    const { rows } = await pool.query("SELECT * FROM datasets WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Dataset not found" });
    res.json(rows[0]);
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DATASET_QUERY_FAILED" });
  }
});

// ─── GET /api/dashboards ─────────────────────────────────────────
app.get("/api/dashboards", async (req, res) => {
  if (!pool) return sendListFallback(res, "dashboards", { code: "DB_UNAVAILABLE" });
  try {
    const { rows } = await pool.query(
      "SELECT id, name, query, dataset_id, created_at, updated_at FROM dashboards ORDER BY updated_at DESC LIMIT 50"
    );
    res.json(rows);
  } catch (err) {
    if (isDbUnavailable(err) || err?.code === "42P01") {
      return sendListFallback(res, "dashboards", err);
    }
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DASHBOARDS_QUERY_FAILED" });
  }
});

// ─── POST /api/dashboards ────────────────────────────────────────
app.post("/api/dashboards", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  const { name, query, datasetId, config } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  try {
    const { rows } = await pool.query(
      "INSERT INTO dashboards (id, name, query, dataset_id, config) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [uuidv4(), name, query, datasetId || null, JSON.stringify(config || {})]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DASHBOARD_CREATE_FAILED" });
  }
});

// ─── GET /api/dashboards/:id ─────────────────────────────────────
app.get("/api/dashboards/:id", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  try {
    const { rows } = await pool.query("SELECT * FROM dashboards WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Dashboard not found" });
    res.json(rows[0]);
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DASHBOARD_QUERY_FAILED" });
  }
});

// ─── PUT /api/dashboards/:id ─────────────────────────────────────
app.put("/api/dashboards/:id", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  const { name, config } = req.body;
  try {
    const { rows } = await pool.query(
      "UPDATE dashboards SET name=$1, config=$2 WHERE id=$3 RETURNING *",
      [name, JSON.stringify(config || {}), req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DASHBOARD_UPDATE_FAILED" });
  }
});

// ─── DELETE /api/dashboards/:id ──────────────────────────────────
app.delete("/api/dashboards/:id", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  try {
    await pool.query("DELETE FROM dashboards WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "DASHBOARD_DELETE_FAILED" });
  }
});

// ─── POST /api/share ─────────────────────────────────────────────
app.post("/api/share", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  const { dashboardId } = req.body;
  if (!dashboardId) return res.status(400).json({ error: "dashboardId required" });
  try {
    const token = crypto.randomBytes(16).toString("hex");
    await pool.query(
      "INSERT INTO share_links (token, dashboard_id) VALUES ($1, $2) ON CONFLICT (token) DO NOTHING",
      [token, dashboardId]
    );
    res.json({ token, url: `${process.env.CLIENT_URL || "http://localhost:5173"}/share/${token}` });
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "SHARE_CREATE_FAILED" });
  }
});

// ─── GET /api/share/:token ───────────────────────────────────────
app.get("/api/share/:token", async (req, res) => {
  if (!pool) return sendDbUnavailable(res);
  try {
    const { rows } = await pool.query(
      `SELECT d.* FROM dashboards d
       JOIN share_links s ON s.dashboard_id = d.id
       WHERE s.token = $1`,
      [req.params.token]
    );
    if (!rows.length) return res.status(404).json({ error: "Share link not found or expired" });
    res.json(rows[0]);
  } catch (err) {
    if (isDbUnavailable(err)) return sendDbUnavailable(res, err);
    res.status(500).json({ error: dbMessage(err), code: err?.code || "SHARE_QUERY_FAILED" });
  }
});

// ─── Health check ────────────────────────────────────────────────
app.get("/api/health", (req, res) => res.json({ status: "ok", ts: new Date() }));

// ─── Start ───────────────────────────────────────────────────────
const server = app.listen(PORT, () => console.log(`InsightAI server running on :${PORT}`));

server.on("error", (err) => {
  if (err?.code === "EADDRINUSE") {
    console.error(`[server] Port ${PORT} is already in use. Stop the other process or run with PORT=<new-port>.`);
    process.exit(1);
  }

  console.error("[server] Startup error:", err?.message || err);
  process.exit(1);
});

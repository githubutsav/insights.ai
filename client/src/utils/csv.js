/**
 * Parse CSV text into { headers: string[], data: object[] }.
 * Casts numeric-looking values to Number automatically.
 */
export function parseCSV(text) {
  const lines = text.trim().split("\n").filter(Boolean);
  if (lines.length === 0) throw new Error("Empty CSV");

  const headers = lines[0].split(",").map((h) => h.trim());
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    if (values.length !== headers.length) continue;
    const row = {};
    headers.forEach((h, idx) => {
      const v = values[idx];
      row[h] = v !== "" && !isNaN(v) ? Number(v) : v;
    });
    data.push(row);
  }

  return { headers, data };
}

/**
 * Derive a schema array from parsed CSV data (mirrors the server's detection logic).
 * Returns: { name, type: "number"|"date"|"string", categorical, unique, samples }[]
 */
export function buildSchema(headers, data) {
  return headers.map((name) => {
    const samples = data
      .map((r) => String(r[name] ?? "").trim())
      .filter(Boolean)
      .slice(0, 10);

    const filled = samples.filter((s) => s !== "");
    const allNum  = filled.length > 0 && filled.every((s) => !isNaN(parseFloat(s)));
    const allDate = !allNum && filled.length > 0 &&
      filled.every((s) => { const d = new Date(s); return !isNaN(d.getTime()) && s.length > 4; });

    const type = allNum ? "number" : allDate ? "date" : "string";
    const uniqueVals = new Set(filled);
    const categorical = type === "string" && uniqueVals.size <= 30 && uniqueVals.size / filled.length < 0.5;

    return { name, type, categorical, unique: uniqueVals.size, samples: [...uniqueVals].slice(0, 5) };
  });
}

// ─── Bundled sample dataset ───────────────────────────────────────────────────
const SAMPLE_CSV = `Date,Region,Category,Revenue,Profit,Units_Sold
2023-01-01,North,Electronics,15000,4500,120
2023-01-15,South,Clothing,8500,2125,200
2023-02-01,East,Electronics,18000,5400,140
2023-02-20,West,Furniture,22000,6600,85
2023-03-05,North,Clothing,9000,2250,215
2023-03-15,South,Furniture,19500,5850,75
2023-04-01,East,Electronics,21000,6300,165
2023-04-10,West,Clothing,11000,2750,260
2023-05-01,North,Furniture,24000,7200,95
2023-05-20,South,Electronics,17500,5250,135
2023-06-05,East,Clothing,10500,2625,250
2023-06-25,West,Furniture,25000,7500,100`;

/**
 * Returns a ready-to-use dataset object from the bundled CSV —
 * no file upload or backend required.
 */
export function loadSampleDataset() {
  const { headers, data } = parseCSV(SAMPLE_CSV);
  const schema = buildSchema(headers, data);
  return {
    id:         null,          // no postgres ID — purely client-side
    name:       "Sample Sales Data",
    schema,
    sampleData: data.slice(0, 5),
    rawData:    data,
    rowCount:   data.length,
  };
}

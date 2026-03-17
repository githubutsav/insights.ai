import { useRef, useEffect, useState } from "react";
import * as d3 from "d3";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell, ScatterChart, Scatter,
  ComposedChart, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Treemap,
  ZAxis,
} from "recharts";
import { formatCurrency as FY } from "../utils/format";

const PALETTE = ["var(--p1)","var(--p2)","var(--p3)","var(--p4)","var(--p5)","var(--p6)","var(--p7)","var(--p8)"];
const TX = { tick: { fill: "#3a5570", fontSize: 9, fontFamily: "'JetBrains Mono',monospace" } };
const GR = { stroke: "#0e1c30", strokeDasharray: "3 3" };

// ─── Custom Tooltip ──────────────────────────────────────────────
const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#0b1628", border: "1px solid var(--border)",
      borderRadius: 8, padding: "8px 12px", fontSize: 11,
      fontFamily: "'JetBrains Mono',monospace", boxShadow: "0 4px 24px #00000090",
      pointerEvents: "none", zIndex: 9999,
    }}>
      {label && <div style={{ color: "var(--sub)", marginBottom: 4, fontWeight: 700 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || p.fill || "var(--text)", margin: "2px 0" }}>
          {p.name}: <strong>{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</strong>
        </div>
      ))}
    </div>
  );
};

// ─── Heatmap (D3 color scale + SVG grid) ────────────────────────
function HeatmapChart({ data, height = 240 }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!data?.length || !svgRef.current) return;
    const el = svgRef.current;
    el.innerHTML = "";

    const xVals = [...new Set(data.map((d) => d.x))];
    const yVals = [...new Set(data.map((d) => d.y))];
    const vals = data.map((d) => d.value).filter((v) => v !== null && v !== undefined);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);

    const margin = { top: 10, right: 20, bottom: 50, left: 70 };
    const W = el.clientWidth || 400;
    const H = height;
    const innerW = W - margin.left - margin.right;
    const innerH = H - margin.top - margin.bottom;
    const cellW = innerW / xVals.length;
    const cellH = innerH / yVals.length;

    const colorScale = d3.scaleSequential(d3.interpolateYlOrRd).domain([minVal, maxVal]);

    const svg = d3.select(el)
      .append("svg").attr("width", W).attr("height", H);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    // Cells
    g.selectAll("rect")
      .data(data)
      .enter().append("rect")
      .attr("x", (d) => xVals.indexOf(d.x) * cellW)
      .attr("y", (d) => yVals.indexOf(d.y) * cellH)
      .attr("width", cellW - 1)
      .attr("height", cellH - 1)
      .attr("rx", 3)
      .attr("fill", (d) => colorScale(d.value));

    // Value labels inside cells
    if (cellW > 40 && cellH > 18) {
      g.selectAll("text.cell")
        .data(data)
        .enter().append("text")
        .attr("class", "cell")
        .attr("x", (d) => xVals.indexOf(d.x) * cellW + cellW / 2)
        .attr("y", (d) => yVals.indexOf(d.y) * cellH + cellH / 2 + 4)
        .attr("text-anchor", "middle")
        .attr("font-size", 9)
        .attr("font-family", "'JetBrains Mono',monospace")
        .attr("fill", (d) => (d.value > (minVal + maxVal) / 2 ? "#fff" : "#000"))
        .attr("opacity", 0.85)
        .text((d) => (d.value >= 1000 ? `${(d.value / 1000).toFixed(0)}k` : d.value));
    }

    // X axis
    g.append("g").attr("transform", `translate(0,${innerH})`)
      .selectAll("text").data(xVals).enter().append("text")
      .attr("x", (_, i) => i * cellW + cellW / 2)
      .attr("y", 18).attr("text-anchor", "middle")
      .attr("font-size", 9).attr("fill", "#3a5570")
      .attr("font-family", "'JetBrains Mono',monospace")
      .text((d) => d);

    // Y axis
    g.selectAll("text.ylabel").data(yVals).enter().append("text")
      .attr("class", "ylabel")
      .attr("x", -6).attr("y", (_, i) => i * cellH + cellH / 2 + 4)
      .attr("text-anchor", "end")
      .attr("font-size", 9).attr("fill", "#3a5570")
      .attr("font-family", "'JetBrains Mono',monospace")
      .text((d) => d);

    // Color legend
    const legendW = Math.min(120, innerW * 0.4);
    const defs = svg.append("defs");
    const lg = defs.append("linearGradient").attr("id", "hm-lg").attr("x1", "0%").attr("x2", "100%");
    lg.append("stop").attr("offset", "0%").attr("stop-color", colorScale(minVal));
    lg.append("stop").attr("offset", "100%").attr("stop-color", colorScale(maxVal));
    const lx = margin.left + innerW - legendW;
    const ly = H - 18;
    svg.append("rect").attr("x", lx).attr("y", ly).attr("width", legendW).attr("height", 8).attr("rx", 3).attr("fill", "url(#hm-lg)");
    svg.append("text").attr("x", lx).attr("y", ly - 3).attr("font-size", 8).attr("fill", "#3a5570").attr("font-family", "'JetBrains Mono',monospace").text(FY(minVal));
    svg.append("text").attr("x", lx + legendW).attr("y", ly - 3).attr("font-size", 8).attr("fill", "#3a5570").attr("text-anchor", "end").attr("font-family", "'JetBrains Mono',monospace").text(FY(maxVal));
  }, [data, height]);

  if (!data?.length) return <NoData height={height} />;
  return <div ref={svgRef} style={{ width: "100%", height }} />;
}

// ─── Waterfall (Recharts ComposedChart) ─────────────────────────
function WaterfallChart({ data, height = 240 }) {
  if (!data?.length) return <NoData height={height} />;

  // Build stacked data: invisible bottom bar + visible delta bar
  let running = 0;
  const built = data.map((d, i) => {
    const isTotal = d.isTotal || i === data.length - 1;
    const base = isTotal ? 0 : running;
    const val = d.value;
    if (!isTotal) running += val;
    return {
      name: d.name,
      base,
      pos: val >= 0 ? val : 0,
      neg: val < 0 ? Math.abs(val) : 0,
      value: val,
      isTotal,
      fill: isTotal ? "var(--p3)" : val >= 0 ? "var(--p1)" : "var(--red)",
    };
  });

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={built} margin={{ right: 8, top: 4 }} barCategoryGap="25%">
        <CartesianGrid {...GR} />
        <XAxis dataKey="name" {...TX} />
        <YAxis {...TX} tickFormatter={FY} width={56} />
        <Tooltip content={({ active, payload, label }) => {
          if (!active || !payload?.length) return null;
          const d = built.find((b) => b.name === label);
          return (
            <div style={{ background: "#0b1628", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 11, fontFamily: "'JetBrains Mono',monospace" }}>
              <div style={{ color: "var(--sub)", marginBottom: 4 }}>{label}</div>
              <div style={{ color: d?.value >= 0 ? "var(--green)" : "var(--red)" }}>
                {d?.value >= 0 ? "+" : ""}{d?.value?.toLocaleString()}
              </div>
            </div>
          );
        }} />
        <Bar dataKey="base" stackId="a" fill="transparent" />
        <Bar dataKey="pos" stackId="a" radius={[3, 3, 0, 0]}>
          {built.map((d, i) => <Cell key={i} fill={d.fill} />)}
        </Bar>
        <Bar dataKey="neg" stackId="b" radius={[0, 0, 3, 3]}>
          {built.map((d, i) => <Cell key={i} fill="var(--red)" />)}
        </Bar>
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ─── Table ───────────────────────────────────────────────────────
function TableChart({ columns = [], rows = [], height = 240 }) {
  const [sortKey, setSortKey] = useState(columns[0]?.key || "");
  const [sortDir, setSortDir] = useState("asc");
  const [search, setSearch] = useState("");

  const toggle = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const filtered = rows
    .filter((r) => !search || Object.values(r).some((v) => String(v).toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      const n = typeof av === "number" && typeof bv === "number";
      return sortDir === "asc" ? (n ? av - bv : String(av).localeCompare(String(bv))) : (n ? bv - av : String(bv).localeCompare(String(av)));
    });

  return (
    <div style={{ height, display: "flex", flexDirection: "column" }}>
      <input
        value={search} onChange={(e) => setSearch(e.target.value)}
        placeholder="Search…"
        style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, padding: "5px 10px", color: "var(--text)", fontSize: 11, marginBottom: 8, width: "40%" }}
      />
      <div style={{ flex: 1, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "'JetBrains Mono',monospace" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {columns.map((col) => (
                <th key={col.key} onClick={() => toggle(col.key)}
                  style={{ padding: "6px 10px", textAlign: "left", color: sortKey === col.key ? "var(--accent)" : "var(--sub)", cursor: "pointer", whiteSpace: "nowrap", fontWeight: 600, fontSize: 9, textTransform: "uppercase", letterSpacing: 0.6 }}>
                  {col.label} {sortKey === col.key ? (sortDir === "asc" ? "↑" : "↓") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 50).map((row, i) => (
              <tr key={i} style={{ borderBottom: "1px solid var(--dim)", transition: "background .1s" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surf)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                {columns.map((col) => (
                  <td key={col.key} style={{ padding: "5px 10px", color: col.type === "number" ? "var(--accent)" : "var(--text)" }}>
                    {col.type === "number" && typeof row[col.key] === "number" ? row[col.key].toLocaleString() : row[col.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 50 && <div style={{ fontSize: 9, color: "var(--sub)", padding: "6px 10px" }}>Showing 50 of {filtered.length} rows</div>}
      </div>
    </div>
  );
}

// ─── Treemap Content ─────────────────────────────────────────────
const TreemapContent = ({ x, y, width, height, name, value, depth, root }) => {
  if (width < 20 || height < 14) return null;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={4}
        style={{ fill: root?.color || "var(--p1)", stroke: "var(--bg)", strokeWidth: 2, opacity: depth > 1 ? 0.7 : 1 }} />
      {width > 40 && height > 24 && (
        <text x={x + 6} y={y + 16} fill="#fff" fontSize={Math.min(11, width / 8)} fontFamily="'Sora',sans-serif" fontWeight={500}>{name}</text>
      )}
      {width > 60 && height > 38 && (
        <text x={x + 6} y={y + 30} fill="rgba(255,255,255,.65)" fontSize={9} fontFamily="'JetBrains Mono',monospace">{FY(value)}</text>
      )}
    </g>
  );
};

// ─── No Data placeholder ─────────────────────────────────────────
const NoData = ({ height = 240 }) => (
  <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--dim)", fontSize: 12 }}>
    No data available
  </div>
);

// ─── Main ChartRenderer ──────────────────────────────────────────
export default function ChartRenderer({ chart, height = 240 }) {
  const { type, data, xKey, series, columns, rows } = chart;
  const H = height;
  const lg = { wrapperStyle: { fontSize: 9, color: "var(--sub)", paddingTop: 8 } };
  const axes = (
    <>
      <XAxis dataKey={xKey} {...TX} />
      <YAxis {...TX} tickFormatter={FY} width={56} />
    </>
  );
  const baseProps = { data, margin: { right: 8, top: 4 } };

  if (type === "line") {
    if (!data?.length) return <NoData height={H} />;
    return (
      <ResponsiveContainer width="100%" height={H}>
        <LineChart {...baseProps}>
          <CartesianGrid {...GR} /> {axes}
          <Tooltip content={<TT />} /> <Legend {...lg} />
          {series?.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name}
              stroke={s.color || PALETTE[i % 8]} strokeWidth={2} dot={false}
              activeDot={{ r: 3, fill: s.color || PALETTE[i % 8], strokeWidth: 0 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (type === "area") {
    if (!data?.length) return <NoData height={H} />;
    return (
      <ResponsiveContainer width="100%" height={H}>
        <AreaChart {...baseProps}>
          <CartesianGrid {...GR} /> {axes}
          <Tooltip content={<TT />} /> <Legend {...lg} />
          {series?.map((s, i) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.name}
              stroke={s.color || PALETTE[i % 8]} fill={s.color || PALETTE[i % 8]}
              fillOpacity={0.12} strokeWidth={2} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (type === "bar") {
    if (!data?.length) return <NoData height={H} />;
    return (
      <ResponsiveContainer width="100%" height={H}>
        <BarChart {...baseProps} barCategoryGap="28%">
          <CartesianGrid {...GR} /> {axes}
          <Tooltip content={<TT />} /> <Legend {...lg} />
          {series?.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.name}
              fill={s.color || PALETTE[i % 8]} radius={[3, 3, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (type === "pie") {
    if (!data?.length) return <NoData height={H} />;
    return (
      <ResponsiveContainer width="100%" height={H}>
        <PieChart>
          <Pie data={data} cx="50%" cy="46%" outerRadius={Math.round(H * 0.33)}
            dataKey="value" nameKey="name"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={{ stroke: "var(--sub)", strokeWidth: 0.6 }}>
            {data.map((e, i) => <Cell key={i} fill={e.color || PALETTE[i % 8]} />)}
          </Pie>
          <Tooltip content={<TT />} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (type === "scatter") {
    if (!data?.length) return <NoData height={H} />;
    return (
      <ResponsiveContainer width="100%" height={H}>
        <ScatterChart margin={{ right: 8, top: 4 }}>
          <CartesianGrid {...GR} />
          <XAxis type="number" dataKey="x" name="X" {...TX} />
          <YAxis type="number" dataKey="y" name="Y" {...TX} tickFormatter={FY} width={56} />
          <ZAxis type="number" dataKey="z" range={[20, 200]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0]?.payload;
            return (
              <div style={{ background: "#0b1628", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 11, fontFamily: "'JetBrains Mono',monospace" }}>
                {d?.name && <div style={{ color: "var(--sub)", marginBottom: 3 }}>{d.name}</div>}
                <div style={{ color: "var(--p1)" }}>X: {d?.x?.toLocaleString()}</div>
                <div style={{ color: "var(--p2)" }}>Y: {d?.y?.toLocaleString()}</div>
                {d?.z && <div style={{ color: "var(--p3)" }}>Size: {d.z?.toLocaleString()}</div>}
              </div>
            );
          }} />
          <Scatter data={data} fill="var(--p1)" fillOpacity={0.75} />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (type === "treemap") {
    if (!data?.length) return <NoData height={H} />;
    const treeData = data.map((d, i) => ({ ...d, color: d.color || PALETTE[i % 8] }));
    return (
      <ResponsiveContainer width="100%" height={H}>
        <Treemap data={treeData} dataKey="value" aspectRatio={4 / 3}
          content={<TreemapContent />}>
          <Tooltip content={<TT />} />
        </Treemap>
      </ResponsiveContainer>
    );
  }

  if (type === "heatmap") return <HeatmapChart data={data} height={H} />;
  if (type === "waterfall") return <WaterfallChart data={data} height={H} />;
  if (type === "table") return <TableChart columns={columns} rows={rows} height={H} />;

  return <NoData height={H} />;
}

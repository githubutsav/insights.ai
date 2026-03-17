import KpiCard from "./KpiCard";

/**
 * Responsive KPI grid — 1–4 columns depending on count.
 */
export default function KpiGrid({ kpis }) {
  if (!kpis?.length) return null;

  const cols =
    kpis.length === 1 ? "grid-cols-1" :
    kpis.length === 2 ? "grid-cols-2" :
    kpis.length === 3 ? "grid-cols-3" : "grid-cols-4";

  return (
    <div className={`grid ${cols} gap-3`}>
      {kpis.map((kpi, i) => (
        <KpiCard key={i} kpi={kpi} animDelay={i * 50} />
      ))}
    </div>
  );
}

import KpiGrid from "./KpiGrid";
import ChartsGrid from "./ChartsGrid";
import InsightsPanel from "./InsightsPanel";
import StreamingProgress from "./StreamingProgress";
import DashboardSkeleton from "./DashboardSkeleton";
import { EmptyState, ErrorBanner } from "./EmptyState";

/**
 * The main scrollable dashboard area.
 * Handles all possible states: empty, streaming, error, and populated.
 */
export default function DashboardCanvas({
  streaming, streamLen,
  dashboard, error, onRetryError,
  chartOrder, setChartOrder,
  favorites, onPin, onRetry,
  hasDataset,
}) {
  return (
    <div id="dashboard-root" className="flex-1 overflow-y-auto p-4 space-y-4">

      {/* Streaming state */}
      {streaming && (
        <>
          <StreamingProgress streamLen={streamLen} />
          <DashboardSkeleton />
        </>
      )}

      {/* Error */}
      {!streaming && error && (
        <ErrorBanner message={error} onRetry={onRetryError} />
      )}

      {/* Empty */}
      {!streaming && !dashboard && !error && <EmptyState hasDataset={hasDataset} />}

      {/* Dashboard */}
      {!streaming && dashboard && (
        <div className="space-y-4 animate-fade-up">

          {/* KPI row */}
          <KpiGrid kpis={dashboard.kpis} />

          {/* Summary */}
          {dashboard.summary && (
            <div className="bg-surf border border-[var(--border)] border-l-4 border-l-accent rounded-xl px-4 py-3 text-xs text-muted leading-relaxed animate-fade-up">
              <strong className="text-label font-semibold">Summary · </strong>
              {dashboard.summary}
            </div>
          )}

          {/* Charts */}
          <ChartsGrid
            charts={dashboard.charts || []}
            chartOrder={chartOrder}
            setChartOrder={setChartOrder}
            favorites={favorites}
            onPin={onPin}
            onRetry={onRetry}
          />

          {/* Insights */}
          <InsightsPanel insights={dashboard.insights} />
        </div>
      )}
    </div>
  );
}

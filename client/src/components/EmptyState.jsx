import { Button } from "./ui/button";
import { RotateCcw, BarChart3, TrendingUp, PieChart } from "lucide-react";

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="bg-[var(--red)]/5 border border-[var(--red)]/20 rounded-xl p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-red mb-1">⚠ Could not generate dashboard</p>
          <p className="text-[11px] text-red/70 leading-relaxed">{message}</p>
        </div>
        <Button variant="default" size="sm" onClick={onRetry} className="gap-1.5 shrink-0">
          <RotateCcw className="h-3 w-3" /> Retry
        </Button>
      </div>
    </div>
  );
}

/**
 * Shown before any query is made.
 * Three chart-type icons float at different rotations and vertical offsets,
 * matching the design from the shared reference component.
 */
export function EmptyState({ hasDataset }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-6 select-none px-8">

      {/* Floating icon trio */}
      <div className="flex justify-center items-end gap-4">
        <div className="bg-[var(--accent)]/8 border border-[var(--accent)]/20 text-accent p-4 rounded-2xl -rotate-6 shadow-sm animate-scale-in"
          style={{ animationDelay: "0ms" }}>
          <BarChart3 className="h-9 w-9" />
        </div>
        <div className="bg-[var(--purple)]/8 border border-[var(--purple)]/20 text-purple p-4 rounded-2xl translate-y-3 shadow-sm animate-scale-in"
          style={{ animationDelay: "60ms" }}>
          <TrendingUp className="h-9 w-9" />
        </div>
        <div className="bg-[var(--amber)]/8 border border-[var(--amber)]/20 text-amber p-4 rounded-2xl rotate-6 shadow-sm animate-scale-in"
          style={{ animationDelay: "120ms" }}>
          <PieChart className="h-9 w-9" />
        </div>
      </div>

      {/* Copy */}
      <div className="text-center animate-fade-up" style={{ animationDelay: "80ms" }}>
        <p className="text-base font-bold text-label mb-2 tracking-tight">
          Meet your new Data Analyst
        </p>
        <p className="text-xs text-muted leading-relaxed max-w-xs">
          Upload any CSV — or load the sample dataset — then ask plain-English questions
          to generate instant interactive dashboards powered by Gemini AI.
        </p>
      </div>

      {hasDataset && (
        <p className="text-[10px] text-dim animate-fade-up" style={{ animationDelay: "160ms" }}>
          ← Pick a sample query or type your own
        </p>
      )}
    </div>
  );
}

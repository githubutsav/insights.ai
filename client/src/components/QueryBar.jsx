import { useRef } from "react";
import { Sparkles, Zap, Settings2, Upload, X } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

export default function QueryBar({
  query, setQuery, onSubmit,
  streaming, onAbort,
  uploading, onFileUpload,
  showFilters, onToggleFilters,
  activeFilterCount, hasDateFilter,
  dataset, onClearDataset,
  historyLength, onClearHistory,
}) {
  const fileRef = useRef(null);
  const filterCount = activeFilterCount + (hasDateFilter ? 1 : 0);

  return (
    <div className="shrink-0 px-4 py-2.5 border-b border-[var(--border)] bg-card/60 backdrop-blur-sm">

      {/* Input row */}
      <div className="flex gap-2 items-center">

        {/* Query input */}
        <div className="flex-1 flex items-center gap-2 bg-surf border border-[var(--border)] rounded-xl px-3 focus-within:border-accent transition-colors overflow-hidden">
          <Sparkles className="h-3.5 w-3.5 text-muted shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSubmit()}
            placeholder={`Ask anything about ${dataset?.name || "your data"}…`}
            disabled={streaming}
            className="flex-1 bg-transparent border-none py-2.5 text-xs text-label placeholder:text-muted focus:outline-none font-sans"
          />
          {streaming && (
            <Button
              variant="destructive"
              size="sm"
              onClick={onAbort}
              className="h-6 text-[10px] px-2 shrink-0 gap-1"
            >
              <X className="h-3 w-3" /> Stop
            </Button>
          )}
        </div>

        <Button
          variant={(!streaming && query.trim()) ? "primary" : "default"}
          disabled={streaming || !query.trim()}
          onClick={onSubmit}
          className="h-9 gap-1.5 shrink-0"
        >
          <Zap className="h-3.5 w-3.5" />
          {streaming ? "Generating…" : "Generate"}
        </Button>

        <Button
          variant={filterCount > 0 ? "active" : "default"}
          onClick={onToggleFilters}
          className="h-9 gap-1.5 shrink-0"
        >
          <Settings2 className="h-3.5 w-3.5" />
          {filterCount > 0 ? `Filters (${filterCount})` : "Filters"}
        </Button>

        <input
          type="file"
          accept=".csv"
          ref={fileRef}
          onChange={onFileUpload}
          className="hidden"
        />
        <Button
          variant="default"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="h-9 gap-1.5 shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Uploading…" : "CSV"}
        </Button>
      </div>

      {/* Status row */}
      <div className="flex items-center gap-2 mt-1.5 text-[10px]">
        {dataset ? (
          <>
            <span className="font-mono text-purple bg-[var(--purple)]/10 border border-[var(--purple)]/25 px-2 py-0.5 rounded-full">
              {dataset.name}
            </span>
            <span className="text-dim">{dataset.rowCount?.toLocaleString()} rows</span>
            {dataset.schema && (
              <span className="text-dim">
                {dataset.schema.filter((c) => c.type === "number").length} numeric ·{" "}
                {dataset.schema.filter((c) => c.type === "date").length} date ·{" "}
                {dataset.schema.filter((c) => c.type === "string").length} text cols
              </span>
            )}
            <button
              onClick={onClearDataset}
              className="text-dim hover:text-red transition-colors"
            >
              ✕ reset
            </button>
          </>
        ) : (
          <span className="text-dim">
            No dataset — using demo context · upload a CSV to analyze your own data
          </span>
        )}

        {historyLength > 0 && (
          <span className="text-dim ml-auto">
            {Math.floor(historyLength / 2)} turn{historyLength > 2 ? "s" : ""} ·{" "}
            <button onClick={onClearHistory} className="text-red/60 hover:text-red transition-colors">
              clear
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

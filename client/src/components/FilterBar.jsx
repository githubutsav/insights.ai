import { X } from "lucide-react";
import { cn } from "../lib/utils";

export default function FilterBar({ dateRange, setDateRange, schema, activeFilters, setActiveFilters }) {
  return (
    <div className="shrink-0 px-4 py-2.5 border-b border-[var(--border)] bg-surf flex gap-4 flex-wrap items-center">

      {/* Date range */}
      <div className="flex items-center gap-2">
        <Label>From</Label>
        <DateInput
          value={dateRange.start}
          onChange={(val) => setDateRange((d) => ({ ...d, start: val }))}
        />
        <Label>To</Label>
        <DateInput
          value={dateRange.end}
          onChange={(val) => setDateRange((d) => ({ ...d, end: val }))}
        />
        {(dateRange.start || dateRange.end) && (
          <button
            onClick={() => setDateRange({ start: "", end: "" })}
            className="text-[10px] text-red hover:opacity-70 transition-opacity"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Categorical filter chips */}
      {schema?.filter((c) => c.categorical).map((col) => (
        <div key={col.name} className="flex items-center gap-1.5">
          <Label>{col.name}</Label>
          {col.samples?.map((val) => {
            const active = (activeFilters[col.name] || []).includes(val);
            return (
              <button
                key={val}
                onClick={() =>
                  setActiveFilters((f) => {
                    const cur = f[col.name] || [];
                    return {
                      ...f,
                      [col.name]: active
                        ? cur.filter((v) => v !== val)
                        : [...cur, val],
                    };
                  })
                }
                className={cn(
                  "px-2.5 py-0.5 text-[10px] rounded-full border font-sans transition-all",
                  active
                    ? "bg-[var(--accent)]/15 text-accent border-[var(--accent)]/35"
                    : "bg-transparent text-muted border-[var(--border)] hover:text-label"
                )}
              >
                {val}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Label({ children }) {
  return (
    <span className="text-[9px] font-bold uppercase tracking-wider text-muted shrink-0">
      {children}
    </span>
  );
}

function DateInput({ value, onChange }) {
  return (
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-card border border-[var(--border)] rounded-lg px-2 py-1 text-[11px] text-label font-sans focus:outline-none focus:border-accent transition-colors"
    />
  );
}

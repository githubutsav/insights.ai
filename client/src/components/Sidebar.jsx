import { LayoutDashboard, Star, Database, MessageSquare, X, FlaskConical } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";
import ChatPanel from "./ChatPanel";

const SAMPLES = [
  "Monthly revenue trend for all regions",
  "Q3 performance by product category",
  "Revenue share by region — pie chart",
  "Top categories by units sold",
  "Full executive dashboard with profit",
  "Quarterly waterfall — revenue deltas",
  "Region vs category heatmap",
  "Scatter: units vs profit by category",
];

// ── Small shared primitives ───────────────────────────────────────
function SideLabel({ children }) {
  return <p className="text-[9px] font-bold uppercase tracking-widest text-dim mb-1.5 px-1">{children}</p>;
}
function SideHint({ children }) {
  return <p className="text-[10px] text-dim px-2 py-1 italic">{children}</p>;
}
function SideItem({ label, sub, onClick, onDelete }) {
  return (
    <div onClick={onClick}
      className="group flex items-start justify-between gap-1 text-[11px] text-muted rounded-lg px-2 py-1.5 mb-0.5 border border-transparent cursor-pointer transition-all hover:bg-surf hover:text-label hover:border-[var(--accent)]/10">
      <div className="min-w-0">
        <div className="truncate font-medium">{label}</div>
        {sub && <div className="text-[9px] text-dim mt-0.5 truncate">{sub}</div>}
      </div>
      {onDelete && (
        <button onClick={onDelete} className="shrink-0 text-dim hover:text-red transition-colors opacity-0 group-hover:opacity-100">
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

// ── Tab panels ────────────────────────────────────────────────────
function SavedTab({ savedDashboards, onLoad, onDelete }) {
  return (
    <div>
      <SideLabel>Saved dashboards</SideLabel>
      {savedDashboards.length === 0
        ? <SideHint>No saved dashboards yet</SideHint>
        : savedDashboards.map((d) => (
          <SideItem key={d.id} label={d.name} sub={d.query?.slice(0, 40)}
            onClick={() => onLoad(d)}
            onDelete={(e) => { e.stopPropagation(); onDelete(d.id); }} />
        ))
      }
    </div>
  );
}

function FavoritesTab({ favorites, onUnpin }) {
  return (
    <div>
      <SideLabel>Pinned charts</SideLabel>
      {favorites.length === 0
        ? <SideHint>Pin charts using ★ on any card</SideHint>
        : favorites.map((chart) => (
          <div key={chart.id} className="mb-2">
            <p className="text-[11px] text-label font-medium mb-1 truncate px-1">{chart.title}</p>
            <div className="bg-card border border-[var(--border)] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2">
              <span className="text-[9px] text-muted truncate">{chart.type} · {chart.description?.slice(0, 28)}</span>
              <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0 text-red" onClick={() => onUnpin(chart)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))
      }
    </div>
  );
}

function DatasetsTab({ datasets, activeDatasetId, onSelect, onLoadSample }) {
  return (
    <div>
      <SideLabel>Datasets</SideLabel>
      {/* Sample data quick-load */}
      <button
        onClick={onLoadSample}
        className="w-full flex items-center gap-2 px-2.5 py-2 mb-2 rounded-lg border border-dashed border-[var(--accent)]/30 text-[10px] text-accent hover:bg-[var(--accent)]/5 transition-colors font-medium"
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
        Load sample dataset
      </button>

      {datasets.length === 0
        ? <SideHint>Upload a CSV via the bar above</SideHint>
        : datasets.map((ds) => (
          <div key={ds.id} onClick={() => onSelect(ds)}
            className={cn(
              "text-[11px] rounded-lg px-2.5 py-2 cursor-pointer mb-1 border transition-colors",
              activeDatasetId === ds.id
                ? "text-accent border-[var(--accent)]/30 bg-[var(--accent)]/5"
                : "text-muted border-transparent hover:bg-surf hover:text-label"
            )}>
            <div className="font-medium truncate">📁 {ds.name}</div>
            <div className="text-[9px] text-dim mt-0.5">{ds.row_count?.toLocaleString()} rows</div>
          </div>
        ))
      }
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────
export default function Sidebar({
  tab, setTab,
  savedDashboards, onLoadDashboard, onDeleteDashboard,
  favorites, onUnpin,
  datasets, activeDatasetId, onSelectDataset, onLoadSample,
  onSampleQuery,
  chatMessages, isStreaming,
}) {
  const tabs = [
    { id: "saved",     icon: <LayoutDashboard className="h-3.5 w-3.5" />, label: "Saved"     },
    { id: "favorites", icon: <Star            className="h-3.5 w-3.5" />, label: "Favorites" },
    { id: "datasets",  icon: <Database        className="h-3.5 w-3.5" />, label: "Datasets"  },
    { id: "chat",      icon: <MessageSquare   className="h-3.5 w-3.5" />, label: "Chat"      },
  ];

  return (
    <nav className="w-52 shrink-0 border-r border-[var(--border)] overflow-y-auto flex flex-col gap-3 p-2 bg-bg">

      {/* Tab switcher */}
      <div className="flex gap-1 pt-1">
        {tabs.map(({ id, icon, label }) => (
          <Button key={id} variant={tab === id ? "accent" : "ghost"} size="icon"
            title={label} onClick={() => setTab(id)} className="flex-1 h-8">
            {icon}
          </Button>
        ))}
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === "saved" && (
          <SavedTab savedDashboards={savedDashboards} onLoad={onLoadDashboard} onDelete={onDeleteDashboard} />
        )}
        {tab === "favorites" && (
          <FavoritesTab favorites={favorites} onUnpin={onUnpin} />
        )}
        {tab === "datasets" && (
          <DatasetsTab datasets={datasets} activeDatasetId={activeDatasetId}
            onSelect={onSelectDataset} onLoadSample={onLoadSample} />
        )}
        {tab === "chat" && (
          <div>
            <SideLabel>Conversation</SideLabel>
            <ChatPanel messages={chatMessages} isStreaming={isStreaming} />
          </div>
        )}
      </div>

      {/* Sample queries — visible on every tab except chat */}
      {tab !== "chat" && (
        <div>
          <SideLabel>Sample queries</SideLabel>
          {SAMPLES.map((s, i) => (
            <div key={i} onClick={() => onSampleQuery(s)}
              className="text-[10px] text-muted rounded-lg px-2.5 py-1.5 mb-0.5 border border-transparent cursor-pointer leading-relaxed transition-all hover:bg-surf hover:text-accent hover:border-[var(--accent)]/20">
              {s}
            </div>
          ))}
        </div>
      )}
    </nav>
  );
}

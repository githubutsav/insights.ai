import { Download, Share2, Save, Sparkles } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { cn } from "../lib/utils";

const THEMES = [
  { id: "ocean", icon: "🌊", label: "Ocean" },
  { id: "fire",  icon: "🔥", label: "Fire"  },
  { id: "mono",  icon: "◑",  label: "Mono"  },
  { id: "neon",  icon: "⚡", label: "Neon"  },
];

export default function Header({ theme, setTheme, hasDashboard, onExportPng, onExportPdf, onShare, onSave }) {
  return (
    <header className="h-12 shrink-0 flex items-center justify-between px-4 border-b border-[var(--border)] bg-card/80 backdrop-blur-sm">

      {/* Logo */}
      <div className="flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-black text-white select-none"
          style={{ background: "linear-gradient(135deg,var(--accent),var(--purple))" }}
        >
          ◈
        </div>
        <span className="text-sm font-bold tracking-tight text-label">
          Insight<span className="text-accent">AI</span>
        </span>
        <Badge variant="purple" className="text-[8px] px-1.5 py-0.5 tracking-widest">v2.0</Badge>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5">

        {/* Theme switcher */}
        <div className="flex gap-1 mr-1">
          {THEMES.map((t) => (
            <Button
              key={t.id}
              variant={theme === t.id ? "accent" : "ghost"}
              size="sm"
              onClick={() => setTheme(t.id)}
              title={t.label}
              className="h-7 w-9 text-[13px] px-0"
            >
              {t.icon}
            </Button>
          ))}
        </div>

        {/* Dashboard actions — only shown when a dashboard exists */}
        {hasDashboard && (
          <>
            <Button variant="default" size="sm" className="h-7 gap-1.5" onClick={onExportPng}>
              <Download className="h-3 w-3" /> PNG
            </Button>
            <Button variant="default" size="sm" className="h-7 gap-1.5" onClick={onExportPdf}>
              <Download className="h-3 w-3" /> PDF
            </Button>
            <Button variant="accent" size="sm" className="h-7 gap-1.5" onClick={onShare}>
              <Share2 className="h-3 w-3" /> Share
            </Button>
            <Button variant="default" size="sm" className="h-7 gap-1.5" onClick={onSave}>
              <Save className="h-3 w-3" /> Save
            </Button>
          </>
        )}

        {/* AI status dot */}
        <div className="flex items-center gap-1.5 text-[10px] text-muted pl-2 border-l border-[var(--border)] ml-1">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_6px_var(--accent)]" />
          <Sparkles className="h-3 w-3" />
          Gemini AI
        </div>
      </div>
    </header>
  );
}

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Star, RotateCcw, Maximize2, X } from "lucide-react";
import ChartRenderer from "./ChartRenderer";
import { Card, CardContent, CardHeader } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import {
  Dialog, DialogContent, DialogHeader as DH, DialogTitle,
} from "./ui/dialog";
import { cn } from "../lib/utils";

const TYPE_COLOR = {
  line: "p1", area: "p3", bar: "p4", pie: "p5",
  scatter: "p2", treemap: "p6", heatmap: "p3", waterfall: "p7", table: "muted",
};

const TYPE_ICON = {
  line: "〰", area: "▲", bar: "▮", pie: "◍",
  scatter: "⁘", treemap: "⊟", heatmap: "⊞", waterfall: "↕", table: "≡",
};

const TYPE_BORDER = {
  line: "var(--p1)", area: "var(--p3)", bar: "var(--p4)",
  pie: "var(--p5)", scatter: "var(--p2)", treemap: "var(--p6)",
  heatmap: "var(--p3)", waterfall: "var(--p7)", table: "var(--sub)",
};

function TypeBadge({ type }) {
  const variant = TYPE_COLOR[type] || "muted";
  return (
    <Badge variant={variant}>
      {TYPE_ICON[type]} {type}
    </Badge>
  );
}

function ConfidenceBadge({ confidence }) {
  if (!confidence) return null;
  const pct = Math.round(confidence * 100);
  const variant = pct >= 85 ? "success" : pct >= 65 ? "warning" : "danger";
  const icon = pct >= 85 ? "✓" : pct >= 65 ? "~" : "⚠";
  return (
    <Badge variant={variant} title={`Confidence: ${pct}%`}>
      {icon} {pct}%
    </Badge>
  );
}

function FullscreenModal({ chart, onClose }) {
  const borderColor = TYPE_BORDER[chart.type] || "var(--accent)";
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl w-[92vw] max-h-[90vh] overflow-auto"
        style={{ borderTop: `2px solid ${borderColor}` }}>
        <DH>
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <DialogTitle className="text-sm font-semibold text-label">{chart.title}</DialogTitle>
                <TypeBadge type={chart.type} />
                <ConfidenceBadge confidence={chart.confidence} />
              </div>
              <p className="text-xs text-muted">{chart.description}</p>
              {chart.interpretation && (
                <p className="text-[10px] text-dim italic mt-1">AI: {chart.interpretation}</p>
              )}
            </div>
          </div>
        </DH>
        <ChartRenderer chart={chart} height={480} />
      </DialogContent>
    </Dialog>
  );
}

export default function ChartCard({ chart, isPinned, onPin, onRetry }) {
  const [expanded, setExpanded] = useState(false);
  const borderColor = TYPE_BORDER[chart.type] || "var(--accent)";

  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging,
  } = useSortable({ id: chart.id });

  const sortableStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    gridColumn: chart.width === "full" ? "1 / -1" : undefined,
    opacity: isDragging ? 0.45 : 1,
    zIndex: isDragging ? 100 : 1,
  };

  return (
    <>
      <div ref={setNodeRef} style={sortableStyle} className="animate-scale-in">
        <Card
          className={cn(
            "h-full group hover:border-[var(--hborder)] transition-colors duration-200"
          )}
          style={{ borderTop: `2px solid ${borderColor}` }}
        >
          <CardHeader className="pb-2 px-4 pt-4">
            <div className="flex items-start justify-between gap-2">
              {/* Left: drag + title + badges */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Drag handle */}
                  <span
                    {...attributes}
                    {...listeners}
                    className="text-dim cursor-grab active:cursor-grabbing select-none hover:text-muted transition-colors shrink-0"
                    title="Drag to reorder"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold text-label truncate">
                    {chart.title}
                  </span>
                  <TypeBadge type={chart.type} />
                  <ConfidenceBadge confidence={chart.confidence} />
                </div>
                <p className="text-[10px] text-muted mt-0.5 pl-5 truncate">
                  {chart.description}
                </p>
              </div>

              {/* Right: actions */}
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onPin(chart)}
                  title={isPinned ? "Unpin" : "Pin to favorites"}
                  className={cn(
                    "h-7 w-7 text-[13px]",
                    isPinned ? "text-amber" : "text-dim"
                  )}
                >
                  <Star className={cn("h-3.5 w-3.5", isPinned && "fill-amber")} />
                </Button>
                {onRetry && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRetry(chart)}
                    title="Retry with different interpretation"
                    className="h-7 w-7 text-dim"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setExpanded(true)}
                  title="Fullscreen"
                  className="h-7 w-7 text-dim"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="px-4 pb-4">
            <ChartRenderer chart={chart} />
          </CardContent>
        </Card>
      </div>

      {expanded && (
        <FullscreenModal chart={chart} onClose={() => setExpanded(false)} />
      )}
    </>
  );
}

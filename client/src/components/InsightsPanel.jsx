import { Card, CardContent } from "./ui/card";
import { cn } from "../lib/utils";

/**
 * AI-generated bullet insights panel.
 */
export default function InsightsPanel({ insights }) {
  if (!insights?.length) return null;

  return (
    <Card className="animate-fade-up" style={{ animationDelay: "150ms" }}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-amber text-sm">◆</span>
          <p className="text-xs font-bold text-label">Key Insights</p>
        </div>
        <div>
          {insights.map((ins, i) => (
            <div
              key={i}
              className={cn(
                "flex items-start gap-3 py-2.5 text-xs text-muted leading-relaxed",
                i < insights.length - 1 && "border-b border-dim"
              )}
            >
              <div className="w-1 h-1 rounded-full bg-accent shrink-0 mt-[7px]" />
              {ins}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

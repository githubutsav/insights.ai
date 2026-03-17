import { Card, CardContent } from "./ui/card";
import { cn } from "../lib/utils";

const STEPS = ["Parsing query", "Selecting charts", "Computing data", "Rendering"];

function stepIndex(streamLen) {
  if (streamLen < 300)  return 0;
  if (streamLen < 800)  return 1;
  if (streamLen < 1400) return 2;
  return 3;
}

/**
 * Progress bar + dots shown while Gemini is streaming.
 */
export default function StreamingProgress({ streamLen }) {
  const current = stepIndex(streamLen);

  return (
    <Card className="animate-scale-in">
      <CardContent className="p-4">
        {/* Dots + label */}
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-accent inline-block animate-pulse2"
                style={{ animationDelay: `${i * 0.22}s` }}
              />
            ))}
          </div>
          <span className="text-xs text-muted font-medium">
            Gemini is generating your dashboard…
          </span>
        </div>

        {/* Step indicators */}
        <div className="flex gap-2">
          {STEPS.map((step, i) => (
            <div key={i} className="flex-1">
              <div
                className={cn(
                  "h-0.5 rounded-full transition-colors duration-500",
                  i <= current ? "bg-accent" : "bg-[var(--border)]"
                )}
              />
              <p
                className={cn(
                  "text-[8px] font-mono mt-1 truncate transition-colors duration-500",
                  i <= current ? "text-accent" : "text-dim"
                )}
              >
                {step}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

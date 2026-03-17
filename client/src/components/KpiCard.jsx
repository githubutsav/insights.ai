import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { cn } from "../lib/utils";
import { useCountUp } from "../hooks/useCountUp";

/**
 * Single animated KPI tile.
 */
export default function KpiCard({ kpi, animDelay = 0 }) {
  const raw     = kpi.rawValue || 0;
  const counted = useCountUp(raw);

  const pre = kpi.value.match(/^[^0-9]*/)?.[0]  || "";
  const suf = kpi.value.match(/[KMB%]+$/)?.[0]   || "";
  const fmt =
    suf === "M" ? (counted / 1e6).toFixed(1)  :
    suf === "K" ? (counted / 1e3).toFixed(0)  :
    suf === "B" ? (counted / 1e9).toFixed(1)  :
    suf === "%" ? counted.toFixed(1)           :
    counted.toLocaleString();
  const display = raw > 0 ? `${pre}${fmt}${suf}` : kpi.value;

  return (
    <Card
      className="hover:border-hborder transition-colors animate-fade-up"
      style={{ animationDelay: `${animDelay}ms` }}
    >
      <CardContent className="p-4">
        <p className="text-[9px] font-bold uppercase tracking-widest text-muted mb-2">
          {kpi.label}
        </p>
        <p className="text-2xl font-bold font-mono tracking-tight text-label leading-none">
          {display}
        </p>
        {kpi.change && (
          <div className={cn(
            "flex items-center gap-1 mt-2 text-[10px] font-mono",
            kpi.positive ? "text-green" : "text-red"
          )}>
            {kpi.positive
              ? <TrendingUp  className="h-3 w-3" />
              : <TrendingDown className="h-3 w-3" />
            }
            {kpi.change}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { Link } from "wouter";
import { useGetResearchStats, getGetResearchStatsQueryKey } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus, Link2, FileText, BarChart2 } from "lucide-react";

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card className="p-5 bg-card border-border">
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
      <p className="text-2xl font-bold font-mono text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </Card>
  );
}

function Bar({ label, value, max, color = "bg-primary" }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-mono text-muted-foreground w-32 truncate shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-muted-foreground w-8 text-right shrink-0">{value}</span>
    </div>
  );
}

function SentimentDonut({ bullish, bearish, neutral }: { bullish: number; bearish: number; neutral: number }) {
  const total = bullish + bearish + neutral || 1;
  const bullPct = (bullish / total) * 100;
  const bearPct = (bearish / total) * 100;
  const neutPct = (neutral / total) * 100;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-20 h-20 shrink-0">
        <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
          <circle cx="18" cy="18" r="15.9155" fill="none" stroke="hsl(220 10% 12%)" strokeWidth="3" />
          {bullish > 0 && (
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="rgb(52 211 153)" strokeWidth="3"
              strokeDasharray={`${bullPct} 100`} strokeDashoffset="0" />
          )}
          {bearish > 0 && (
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="rgb(248 113 113)" strokeWidth="3"
              strokeDasharray={`${bearPct} 100`} strokeDashoffset={`${-bullPct}`} />
          )}
          {neutral > 0 && (
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="hsl(43 96% 56%)" strokeWidth="3"
              strokeDasharray={`${neutPct} 100`} strokeDashoffset={`${-(bullPct + bearPct)}`} />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-mono font-bold text-foreground">{total}</span>
        </div>
      </div>

      <div className="space-y-2">
        {[
          { label: "Bullish", value: bullish, pct: bullPct, color: "bg-emerald-400", icon: TrendingUp, textColor: "text-emerald-400" },
          { label: "Bearish", value: bearish, pct: bearPct, color: "bg-red-400", icon: TrendingDown, textColor: "text-red-400" },
          { label: "Neutral", value: neutral, pct: neutPct, color: "bg-amber-400", icon: Minus, textColor: "text-amber-400" },
        ].map(({ label, value, pct, color, icon: Icon, textColor }) => (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${color}`} />
            <Icon className={`w-3 h-3 ${textColor}`} />
            <span className="text-xs font-mono text-muted-foreground">{label}</span>
            <span className="text-xs font-mono text-foreground ml-auto pl-4">{value}</span>
            <span className="text-xs font-mono text-muted-foreground w-10 text-right">{pct.toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Stats() {
  const { data, isLoading } = useGetResearchStats({
    query: { queryKey: getGetResearchStatsQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <p className="text-xs font-mono text-primary uppercase tracking-widest mb-1">Analytics</p>
          <h1 className="text-xl font-bold tracking-tight">Research Intelligence</h1>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded" />)}
        </div>
        <Skeleton className="h-64 rounded" />
      </div>
    );
  }

  if (!data) return null;

  const { totalAnalyses, urlAnalyses, textAnalyses, topAssetClasses, topThemes, recentSentiment } = data;
  const maxAsset = topAssetClasses[0]?.count ?? 1;
  const maxTheme = topThemes[0]?.count ?? 1;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs font-mono text-primary uppercase tracking-widest mb-1">Analytics</p>
          <h1 className="text-xl font-bold tracking-tight">Research Intelligence</h1>
          <p className="text-sm text-muted-foreground mt-1">Aggregate insights across all briefings</p>
        </div>
        <Link href="/">
          <button className="text-xs font-mono text-primary hover:underline" data-testid="link-new-analysis">
            New Analysis
          </button>
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <StatCard label="Total Briefings" value={totalAnalyses} />
        <StatCard
          label="URL Analyses"
          value={urlAnalyses}
          sub={`${totalAnalyses > 0 ? Math.round((urlAnalyses / totalAnalyses) * 100) : 0}% of total`}
        />
        <StatCard
          label="Text Analyses"
          value={textAnalyses}
          sub={`${totalAnalyses > 0 ? Math.round((textAnalyses / totalAnalyses) * 100) : 0}% of total`}
        />
      </div>

      {totalAnalyses === 0 ? (
        <Card className="p-8 bg-card border-border text-center">
          <BarChart2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground font-mono">No data yet. Run your first analysis to see intelligence here.</p>
          <Link href="/">
            <button className="mt-4 px-4 py-2 rounded border border-primary/30 text-primary text-xs font-mono hover:bg-primary/10 transition-colors" data-testid="button-start">
              Start Analysing
            </button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Input Mode Breakdown */}
          <Card className="p-5 bg-card border-border" data-testid="card-input-modes">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Input Modes</p>
            <div className="flex gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded bg-secondary">
                  <Link2 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-lg font-bold font-mono">{urlAnalyses}</p>
                  <p className="text-xs text-muted-foreground">URL</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded bg-secondary">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-lg font-bold font-mono">{textAnalyses}</p>
                  <p className="text-xs text-muted-foreground">Text</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Sentiment Distribution */}
          <Card className="p-5 bg-card border-border" data-testid="card-sentiment">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Sentiment Distribution</p>
            <SentimentDonut
              bullish={recentSentiment.bullish}
              bearish={recentSentiment.bearish}
              neutral={recentSentiment.neutral}
            />
          </Card>

          {/* Top Asset Classes */}
          {topAssetClasses.length > 0 && (
            <Card className="p-5 bg-card border-border" data-testid="card-asset-classes">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Top Asset Classes</p>
              <div className="space-y-2.5">
                {topAssetClasses.map((a) => (
                  <Bar key={a.name} label={a.name} value={a.count} max={maxAsset} />
                ))}
              </div>
            </Card>
          )}

          {/* Top Themes */}
          {topThemes.length > 0 && (
            <Card className="p-5 bg-card border-border" data-testid="card-themes">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Investment Themes</p>
              <div className="space-y-2.5">
                {topThemes.map((t) => (
                  <Bar key={t.name} label={t.name} value={t.count} max={maxTheme} color="bg-primary/70" />
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

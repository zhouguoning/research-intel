import { useState } from "react";
import { Link } from "wouter";
import {
  useListResearchHistory,
  getListResearchHistoryQueryKey,
  useDeleteResearchItem,
  useGetResearchItem,
  getGetResearchItemQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Link2,
  FileText,
  Trash2,
  Search,
  Clock,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  BarChart2,
  Eye,
  Target,
  X,
} from "lucide-react";

function SentimentBadge({ sentiment }: { sentiment?: string | null }) {
  if (!sentiment) return null;
  const map: Record<string, { label: string; className: string; icon: typeof TrendingUp }> = {
    bullish: { label: "Bullish", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: TrendingUp },
    bearish: { label: "Bearish", className: "bg-red-500/15 text-red-400 border-red-500/30", icon: TrendingDown },
    neutral: { label: "Neutral", className: "bg-amber-500/15 text-amber-400 border-amber-500/30", icon: Minus },
  };
  const config = map[sentiment] ?? map.neutral;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-mono ${config.className}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}

function StanceBadge({ stance }: { stance: string }) {
  const map: Record<string, string> = {
    overweight: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    underweight: "bg-red-500/15 text-red-400 border-red-500/30",
    neutral: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded border text-xs font-mono uppercase tracking-wider ${map[stance] ?? map.neutral}`}>
      {stance}
    </span>
  );
}

function SeverityDot({ level }: { level: string }) {
  const colors: Record<string, string> = { high: "bg-red-400", medium: "bg-amber-400", low: "bg-emerald-400" };
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 mt-1 ${colors[level] ?? "bg-muted-foreground"}`} />;
}

interface ParsedAnalysis {
  executiveSummary?: string;
  marketImpact?: { shortTerm?: string; mediumTerm?: string; longTerm?: string };
  keyRisks?: Array<{ risk: string; severity: string; detail: string }>;
  keyOpportunities?: Array<{ opportunity: string; conviction: string; detail: string }>;
  assetClasses?: Array<{ name: string; stance: string; rationale: string }>;
  investmentThemes?: string[];
  sentiment?: string;
  sentimentStrength?: number;
  watchItems?: string[];
  sources?: string[];
  confidenceScore?: number;
}

function DetailDialog({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const { data } = useGetResearchItem(id, {
    query: { enabled: open && !!id, queryKey: getGetResearchItemQueryKey(id) },
  });

  let parsed: ParsedAnalysis = {};
  if (data?.analysis) {
    try { parsed = JSON.parse(data.analysis); } catch { /* raw */ }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-3 font-mono text-sm">
            <div className="flex-1 min-w-0">
              {data?.sourceTitle && <span className="block truncate text-foreground">{data.sourceTitle}</span>}
              {data?.sourceUrl && (
                <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-primary hover:underline mt-0.5">
                  <ExternalLink className="w-3 h-3" /> {new URL(data.sourceUrl).hostname}
                </a>
              )}
            </div>
            {data?.sentiment && <SentimentBadge sentiment={data.sentiment} />}
          </DialogTitle>
        </DialogHeader>

        {!data ? (
          <div className="space-y-3 mt-4">
            {[70, 90, 60].map((w, i) => <Skeleton key={i} className="h-4" style={{ width: `${w}%` }} />)}
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            {parsed.executiveSummary && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2">Executive Summary</p>
                <p className="text-sm leading-relaxed">{parsed.executiveSummary}</p>
              </div>
            )}

            {parsed.marketImpact && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2">Market Impact</p>
                <div className="space-y-2">
                  {parsed.marketImpact.shortTerm && (
                    <div className="p-2.5 rounded bg-secondary/50 border border-border/50">
                      <p className="text-xs font-mono text-primary mb-1">Short-term</p>
                      <p className="text-xs text-muted-foreground">{parsed.marketImpact.shortTerm}</p>
                    </div>
                  )}
                  {parsed.marketImpact.mediumTerm && (
                    <div className="p-2.5 rounded bg-secondary/50 border border-border/50">
                      <p className="text-xs font-mono text-primary mb-1">Medium-term</p>
                      <p className="text-xs text-muted-foreground">{parsed.marketImpact.mediumTerm}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {parsed.keyRisks && parsed.keyRisks.length > 0 && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-red-400" /> Risks
                </p>
                <div className="space-y-2">
                  {parsed.keyRisks.map((r, i) => (
                    <div key={i} className="flex gap-2">
                      <SeverityDot level={r.severity} />
                      <div>
                        <p className="text-xs font-semibold">{r.risk}</p>
                        <p className="text-xs text-muted-foreground">{r.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {parsed.assetClasses && parsed.assetClasses.length > 0 && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <BarChart2 className="w-3 h-3 text-primary" /> Asset Classes
                </p>
                <div className="space-y-2">
                  {parsed.assetClasses.map((a, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <StanceBadge stance={a.stance} />
                      <div>
                        <p className="text-xs font-semibold">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{a.rationale}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {parsed.watchItems && parsed.watchItems.length > 0 && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Eye className="w-3 h-3 text-primary" /> Watch Items
                </p>
                <div className="flex flex-wrap gap-2">
                  {parsed.watchItems.map((item, i) => (
                    <span key={i} className="flex items-center gap-1 px-2 py-0.5 rounded bg-secondary border border-border text-xs font-mono text-muted-foreground">
                      <Target className="w-3 h-3 text-primary" />{item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const PAGE_SIZE = 20;

export default function History() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const params = { limit: PAGE_SIZE, offset, search: debouncedSearch || undefined };
  const { data, isLoading } = useListResearchHistory(params, {
    query: { queryKey: getListResearchHistoryQueryKey(params) },
  });

  const deleteItem = useDeleteResearchItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListResearchHistoryQueryKey({}) });
      },
    },
  });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setOffset(0);
    clearTimeout((handleSearchChange as { _t?: ReturnType<typeof setTimeout> })._t);
    (handleSearchChange as { _t?: ReturnType<typeof setTimeout> })._t = setTimeout(() => {
      setDebouncedSearch(e.target.value);
    }, 400);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
      " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };

  const total = data?.total ?? 0;
  const items = data?.items ?? [];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-primary uppercase tracking-widest mb-1">Research Archive</p>
          <h1 className="text-xl font-bold tracking-tight">Analysis History</h1>
          <p className="text-sm text-muted-foreground mt-1">{total} briefing{total !== 1 ? "s" : ""} stored</p>
        </div>
        <Link href="/">
          <Button variant="outline" className="font-mono text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10" data-testid="button-new-analysis">
            New Analysis
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          data-testid="input-search"
          type="search"
          value={search}
          onChange={handleSearchChange}
          placeholder="Search by title or content..."
          className="w-full pl-9 pr-4 py-2.5 bg-card border border-input rounded text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        {search && (
          <button onClick={() => { setSearch(""); setDebouncedSearch(""); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="p-4 bg-card border-border">
              <div className="space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 bg-card border-border text-center">
          <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground font-mono">
            {debouncedSearch ? "No results found" : "No analyses yet. Run your first briefing."}
          </p>
          {!debouncedSearch && (
            <Link href="/">
              <Button variant="outline" className="mt-4 font-mono text-xs">Start Analysing</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card
              key={item.id}
              data-testid={`card-history-${item.id}`}
              className="p-4 bg-card border-border hover:border-primary/30 cursor-pointer transition-colors group"
              onClick={() => setSelectedId(item.id)}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-muted-foreground group-hover:text-primary transition-colors">
                  {item.inputMode === "url" ? <Link2 className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="min-w-0">
                      {item.sourceTitle ? (
                        <p className="text-sm font-semibold text-foreground truncate">{item.sourceTitle}</p>
                      ) : (
                        <p className="text-sm text-muted-foreground truncate font-mono">{item.contentSnippet.substring(0, 80)}...</p>
                      )}
                      {item.sourceUrl && (
                        <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">{item.sourceUrl}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <SentimentBadge sentiment={item.sentiment} />
                      <button
                        data-testid={`button-delete-${item.id}`}
                        onClick={(e) => { e.stopPropagation(); deleteItem.mutate({ id: item.id }); }}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.assetClasses.slice(0, 3).map((a) => (
                      <Badge key={a} variant="outline" className="text-xs font-mono text-muted-foreground border-border/50 py-0">
                        {a}
                      </Badge>
                    ))}
                    {item.themes.slice(0, 2).map((t) => (
                      <span key={t} className="text-xs font-mono text-muted-foreground/60">{t}</span>
                    ))}
                    <span className="text-xs font-mono text-muted-foreground/50 ml-auto">{formatDate(item.createdAt)}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex justify-between items-center mt-4">
          <Button variant="outline" size="sm" onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} disabled={offset === 0} className="font-mono text-xs">
            Previous
          </Button>
          <span className="text-xs font-mono text-muted-foreground">
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
          </span>
          <Button variant="outline" size="sm" onClick={() => setOffset(offset + PAGE_SIZE)} disabled={offset + PAGE_SIZE >= total} className="font-mono text-xs">
            Next
          </Button>
        </div>
      )}

      {/* Detail Dialog */}
      {selectedId && (
        <DetailDialog id={selectedId} open={!!selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

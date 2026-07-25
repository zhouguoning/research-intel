import { useState, useRef } from "react";
import { Link } from "wouter";
import { useFetchUrl } from "@workspace/api-client-react";
import { useAnalyze } from "@/hooks/use-analyze";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Link2,
  FileText,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Clock,
  Target,
  BarChart2,
  Copy,
  RotateCcw,
  ArrowRight,
  Loader2,
  X,
} from "lucide-react";

const EXAMPLES = [
  {
    label: "Fed Rate Decision",
    mode: "text" as const,
    content:
      "Federal Reserve holds interest rates steady at 5.25-5.50%, signaling caution amid persistent inflation. Fed Chair Jerome Powell stated in the press conference that while inflation has eased somewhat, it remains above the 2% target. The FOMC dot plot suggests two cuts in 2025, down from four projected earlier. Markets reacted with Treasury yields rising to 4.8% on the 10-year, while equities sold off with the S&P 500 falling 1.2%. The Fed emphasized data dependency and will monitor labor market strength before adjusting policy.",
  },
  {
    label: "Iran Conflict",
    mode: "text" as const,
    content:
      "Escalating tensions between Israel and Iran have rattled global markets as the conflict enters a new phase. Brent crude surged 4.3% to $94/barrel on fears of Strait of Hormuz disruptions, which handles 20% of global oil shipments. The VIX spiked to 28, reflecting elevated risk aversion. Safe-haven flows drove gold up $45 to $2,340/oz and 10-year US Treasuries rallied as investors sought protection. Defense contractors saw outsized gains. Analysts at Goldman Sachs warned that a full escalation could push oil to $130/barrel and add 50bps to global inflation.",
  },
  {
    label: "Private Markets",
    mode: "text" as const,
    content:
      "Private equity fundraising fell 37% in Q1 2024 to $151bn as LPs face significant distribution gaps and overallocation to the asset class. Secondaries market volume hit a record $48bn as investors seek liquidity. Blackstone, KKR and Carlyle report sluggish realizations as IPO windows remain largely closed. Median deal multiples have compressed to 11x EBITDA from 14x at peak. Infrastructure and credit strategies are outperforming buyout, attracting incremental LP capital. The denominator effect continues to constrain new commitments, with pensions sitting at 112% of their private equity targets on average.",
  },
];

interface AnalysisResult {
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

function SentimentBadge({ sentiment }: { sentiment?: string }) {
  if (!sentiment) return null;
  const map: Record<string, { label: string; className: string; icon: typeof TrendingUp }> = {
    bullish: { label: "Bullish", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: TrendingUp },
    bearish: { label: "Bearish", className: "bg-red-500/15 text-red-400 border-red-500/30", icon: TrendingDown },
    neutral: { label: "Neutral", className: "bg-amber-500/15 text-amber-400 border-amber-500/30", icon: Minus },
  };
  const config = map[sentiment] ?? map.neutral;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-mono font-semibold ${config.className}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}

function SeverityDot({ level }: { level: string }) {
  const colors: Record<string, string> = {
    high: "bg-red-400",
    medium: "bg-amber-400",
    low: "bg-emerald-400",
  };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[level] ?? "bg-muted-foreground"}`} />;
}

function ConvictionDot({ level }: { level: string }) {
  const colors: Record<string, string> = {
    high: "bg-emerald-400",
    medium: "bg-amber-400",
    low: "bg-muted-foreground",
  };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[level] ?? "bg-muted-foreground"}`} />;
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

function ScoreBar({ value, max = 10, color = "bg-primary" }: { value: number; max?: number; color?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${(value / max) * 100}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground">{value}/{max}</span>
    </div>
  );
}

function AnalysisDisplay({ result, isStreaming, stream }: { result: AnalysisResult | null; isStreaming: boolean; stream: string }) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isStreaming && !result) {
    return (
      <div className="mt-6 space-y-4">
        <div className="flex items-center gap-2 text-primary text-sm font-mono">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Analysing...</span>
          <span className="text-muted-foreground">{stream.length} chars</span>
        </div>
        <div className="space-y-3">
          {[80, 60, 90, 45, 70].map((w, i) => (
            <Skeleton key={i} className={`h-4`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="mt-6 space-y-4 animate-in fade-in duration-500">
      {/* Header with sentiment and scores */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
        <div className="flex flex-wrap items-center gap-3">
          <SentimentBadge sentiment={result.sentiment} />
          {result.investmentThemes?.slice(0, 3).map((t) => (
            <Badge key={t} variant="outline" className="font-mono text-xs text-muted-foreground border-border">
              {t}
            </Badge>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs font-mono" onClick={copyToClipboard} data-testid="button-copy">
            <Copy className="w-3 h-3" />
            {copied ? "Copied" : "Copy"}
          </Button>
          <Link href="/history">
            <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs font-mono" data-testid="button-view-history">
              <Clock className="w-3 h-3" />
              Archive
            </Button>
          </Link>
        </div>
      </div>

      {/* Executive Summary */}
      {result.executiveSummary && (
        <Card className="p-4 bg-card border-border" data-testid="card-executive-summary">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 bg-primary rounded-full" />
            <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">CIO Summary</h3>
          </div>
          <p className="text-sm leading-relaxed text-foreground">{result.executiveSummary}</p>
        </Card>
      )}

      {/* Scores row */}
      <div className="grid grid-cols-2 gap-3">
        {result.sentimentStrength != null && (
          <Card className="p-3 bg-card border-border">
            <p className="text-xs font-mono text-muted-foreground mb-2">Signal Strength</p>
            <ScoreBar value={result.sentimentStrength} />
          </Card>
        )}
        {result.confidenceScore != null && (
          <Card className="p-3 bg-card border-border">
            <p className="text-xs font-mono text-muted-foreground mb-2">Confidence</p>
            <ScoreBar value={result.confidenceScore} color="bg-chart-1" />
          </Card>
        )}
      </div>

      {/* Market Impact */}
      {result.marketImpact && (
        <Card className="p-4 bg-card border-border" data-testid="card-market-impact">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 bg-primary rounded-full" />
            <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Market Impact</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { label: "Short-term (1-4w)", value: result.marketImpact.shortTerm },
              { label: "Medium-term (1-6m)", value: result.marketImpact.mediumTerm },
              { label: "Long-term (6m+)", value: result.marketImpact.longTerm },
            ].map(({ label, value }) => value ? (
              <div key={label} className="p-3 rounded bg-secondary/50 border border-border/50">
                <p className="text-xs font-mono text-primary mb-1.5">{label}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
              </div>
            ) : null)}
          </div>
        </Card>
      )}

      {/* Risks and Opportunities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {result.keyRisks && result.keyRisks.length > 0 && (
          <Card className="p-4 bg-card border-border" data-testid="card-risks">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Key Risks</h3>
            </div>
            <div className="space-y-3">
              {result.keyRisks.map((r, i) => (
                <div key={i} className="flex gap-2.5">
                  <SeverityDot level={r.severity} />
                  <div>
                    <p className="text-xs font-semibold text-foreground">{r.risk}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{r.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {result.keyOpportunities && result.keyOpportunities.length > 0 && (
          <Card className="p-4 bg-card border-border" data-testid="card-opportunities">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Opportunities</h3>
            </div>
            <div className="space-y-3">
              {result.keyOpportunities.map((o, i) => (
                <div key={i} className="flex gap-2.5">
                  <ConvictionDot level={o.conviction} />
                  <div>
                    <p className="text-xs font-semibold text-foreground">{o.opportunity}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{o.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Asset Classes */}
      {result.assetClasses && result.assetClasses.length > 0 && (
        <Card className="p-4 bg-card border-border" data-testid="card-asset-classes">
          <div className="flex items-center gap-2 mb-3">
            <BarChart2 className="w-3.5 h-3.5 text-primary" />
            <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Asset Class Positioning</h3>
          </div>
          <div className="space-y-2">
            {result.assetClasses.map((a, i) => (
              <div key={i} className="flex items-start gap-3 py-2 border-b border-border/30 last:border-0">
                <StanceBadge stance={a.stance} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">{a.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.rationale}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Watch Items */}
      {result.watchItems && result.watchItems.length > 0 && (
        <Card className="p-4 bg-card border-border" data-testid="card-watch-items">
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-3.5 h-3.5 text-primary" />
            <h3 className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">Watch Items</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {result.watchItems.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary border border-border text-xs font-mono text-muted-foreground">
                <Target className="w-3 h-3 text-primary" />
                {item}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Sources */}
      {result.sources && result.sources.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {result.sources.map((s, i) => (
            <Badge key={i} variant="outline" className="text-xs font-mono text-muted-foreground border-border/50">
              {s}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [mode, setMode] = useState<"url" | "text">("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [fetchedTitle, setFetchedTitle] = useState<string | null>(null);
  const [fetchedContent, setFetchedContent] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { analyze, cancel, isStreaming, contentStream, parsedResult, error } = useAnalyze();
  const fetchUrl = useFetchUrl();

  const handleFetchUrl = async () => {
    if (!url.trim()) return;
    const result = await fetchUrl.mutateAsync({ data: { url: url.trim() } });
    setFetchedTitle(result.title);
    setFetchedContent(result.content);
  };

  const handleAnalyze = async () => {
    const content = mode === "url" ? fetchedContent : text;
    if (!content?.trim()) return;
    await analyze({
      content: content.trim(),
      sourceUrl: mode === "url" ? url : null,
      sourceTitle: mode === "url" ? fetchedTitle : null,
      inputMode: mode,
    });
  };

  const handleReset = () => {
    setUrl("");
    setText("");
    setFetchedTitle(null);
    setFetchedContent(null);
    cancel();
  };

  const loadExample = (ex: (typeof EXAMPLES)[0]) => {
    setMode("text");
    setText(ex.content);
    setFetchedTitle(null);
    setFetchedContent(null);
  };

  const hasResult = parsedResult !== null;
  const canAnalyze = mode === "url" ? !!fetchedContent : !!text.trim();

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-mono text-primary uppercase tracking-widest mb-2">AI Research Tool</p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Investment Research Intelligence
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Paste a news URL or article text and receive a structured CIO briefing in seconds.
        </p>
      </div>

      {/* Input Card */}
      <Card className="p-5 bg-card border-border">
        {/* Mode Tabs */}
        <div className="flex gap-1 mb-4 p-1 bg-secondary rounded w-fit">
          <button
            data-testid="tab-url"
            onClick={() => setMode("url")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-all ${
              mode === "url" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Link2 className="w-3 h-3" /> URL
          </button>
          <button
            data-testid="tab-text"
            onClick={() => setMode("text")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-all ${
              mode === "text" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="w-3 h-3" /> Text
          </button>
        </div>

        {/* URL Mode */}
        {mode === "url" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                data-testid="input-url"
                type="url"
                value={url}
                onChange={(e) => { setUrl(e.target.value); setFetchedContent(null); setFetchedTitle(null); }}
                onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
                placeholder="https://ft.com/article... or bloomberg.com/news/..."
                className="flex-1 px-3 py-2 bg-background border border-input rounded text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <Button
                data-testid="button-fetch-url"
                onClick={handleFetchUrl}
                disabled={!url.trim() || fetchUrl.isPending}
                variant="outline"
                className="shrink-0 font-mono text-xs border-primary/30 text-primary hover:bg-primary/10"
              >
                {fetchUrl.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Fetch"}
              </Button>
            </div>

            {fetchUrl.isError && (
              <p className="text-xs text-destructive font-mono">Failed to fetch URL. Try pasting the article text instead.</p>
            )}

            {fetchedContent && (
              <div className="p-3 rounded bg-secondary/50 border border-border/50">
                {fetchedTitle && <p className="text-xs font-semibold text-foreground mb-1 truncate">{fetchedTitle}</p>}
                <p className="text-xs text-muted-foreground line-clamp-3 font-mono">{fetchedContent.substring(0, 300)}...</p>
                <p className="text-xs text-primary mt-1.5 font-mono">{fetchedContent.length} chars extracted</p>
              </div>
            )}
          </div>
        )}

        {/* Text Mode */}
        {mode === "text" && (
          <Textarea
            ref={textareaRef}
            data-testid="textarea-content"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the full text of an email, research note, or article here..."
            className="min-h-[140px] font-mono text-xs resize-none bg-background border-input placeholder:text-muted-foreground"
          />
        )}

        {/* Examples */}
        {!hasResult && !isStreaming && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-xs text-muted-foreground font-mono">Try:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                data-testid={`button-example-${ex.label.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => loadExample(ex)}
                className="px-2.5 py-1 rounded border border-border text-xs font-mono text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 mt-4">
          {isStreaming ? (
            <Button
              data-testid="button-cancel"
              onClick={cancel}
              variant="outline"
              className="flex-1 font-mono text-sm gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <X className="w-4 h-4" /> Cancel
            </Button>
          ) : hasResult ? (
            <Button
              data-testid="button-new-analysis"
              onClick={handleReset}
              variant="outline"
              className="flex-1 font-mono text-sm gap-2"
            >
              <RotateCcw className="w-4 h-4" /> New Analysis
            </Button>
          ) : (
            <Button
              data-testid="button-analyze"
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className="flex-1 font-mono text-sm gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Analyse Research <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </Card>

      {/* Error */}
      {error && (
        <Card className="mt-4 p-4 bg-destructive/10 border-destructive/30">
          <p className="text-sm text-destructive font-mono">{error}</p>
        </Card>
      )}

      {/* Analysis Output */}
      <AnalysisDisplay result={parsedResult} isStreaming={isStreaming} stream={contentStream} />
    </div>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Coins,
  Github,
  Home,
  MessagesSquare,
  RefreshCw,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, type ApiResponse } from "./api";
import { cn } from "./lib/utils";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { Card, CardContent } from "./components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from "./components/ui/empty";
import { Skeleton } from "./components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./components/ui/table";

type Insights = ApiResponse<typeof api, "getInsights">;
type Report = NonNullable<Insights["report"]>;

// Session restore: this page has no tab/filter state, so the only thing
// worth restoring is the main scroller's position. Stored server-side in
// ui_state under key "session" as {v, savedAt, state:{scrollTop}};
// values older than 30 days are ignored.
const SESSION_UI_KEY = "session";
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const SAVE_DEBOUNCE_MS = 400;

function parseSessionScrollTop(
  value: string | null | undefined,
): number | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) return null;
    const blob = parsed as { v?: unknown; savedAt?: unknown; state?: unknown };
    if (blob.v !== 1 || typeof blob.savedAt !== "number") return null;
    if (blob.savedAt > Date.now()) return null;
    if (Date.now() - blob.savedAt > SESSION_MAX_AGE_MS) return null;
    if (typeof blob.state !== "object" || blob.state === null) return null;
    const scrollTop = (blob.state as { scrollTop?: unknown }).scrollTop;
    return typeof scrollTop === "number" &&
      Number.isFinite(scrollTop) &&
      scrollTop >= 0
      ? scrollTop
      : null;
  } catch {
    return null;
  }
}

const fmt = (n: number | null | undefined): string =>
  n == null ? "—" : Math.round(n).toLocaleString("en-SG");
const compact = (n: number | null | undefined): string =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-SG", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(n);
const pct = (n: number | null | undefined, digits = 1): string =>
  n == null ? "—" : `${(n * 100).toFixed(digits)}%`;
const shortId = (id: string | null | undefined): string =>
  id ? id.slice(0, 8) : "—";
const sum = (...ns: (number | null | undefined)[]): number | null =>
  ns.every((n) => n == null)
    ? null
    : ns.reduce<number>((a, n) => a + (n ?? 0), 0);

function duration(seconds: number | null | undefined): string {
  if (seconds == null) return "—";
  if (seconds < 90) return `${Math.round(seconds)}s`;
  if (seconds < 5400) return `${Math.round(seconds / 60)}m`;
  if (seconds < 172800) return `${(seconds / 3600).toFixed(1)}h`;
  return `${(seconds / 86400).toFixed(1)}d`;
}

function ago(iso: string | null, now: number): string {
  if (!iso) return "unknown";
  const diff = Math.max(0, now - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ${mins % 60}m ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function sgt(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-SG", {
    timeZone: "Asia/Singapore",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

// Demo layout (agent-insights-demo): plain card titles with a muted
// description line, optional right-hand action, generous gaps.
function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-medium">{title}</h2>
          {description ? (
            <p className="text-xs/relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <Empty>
      <EmptyTitle>{title}</EmptyTitle>
      {description ? <EmptyDescription>{description}</EmptyDescription> : null}
    </Empty>
  );
}

// Demo StatCard: icon + label, big value, outline badge top-right, context line.
function StatCard({
  icon: Icon,
  label,
  value,
  badge,
  context,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  badge?: ReactNode;
  context: string;
}) {
  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between gap-3 px-4">
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <Icon className="size-4 shrink-0" aria-hidden />
          {label}
        </span>
        {badge ? <Badge variant="outline">{badge}</Badge> : null}
      </div>
      <span className="px-4 text-2xl font-semibold whitespace-nowrap tabular-nums">
        {value}
      </span>
      <p className="px-4 text-xs text-muted-foreground">{context}</p>
    </Card>
  );
}

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 0,
  color: "var(--popover-foreground)",
  fontSize: 12,
} as const;
const axisTick = { fill: "var(--muted-foreground)", fontSize: 11 } as const;

function HBarList({
  rows,
}: {
  rows: { label: string; value: number; note?: string }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <EmptyState title="No data in this report" />;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li
          key={row.label}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3"
        >
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-mono text-[13px]">
                {row.label}
              </span>
              {row.note ? (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {row.note}
                </span>
              ) : null}
            </div>
            <div className="mt-1 h-1.5 rounded-none bg-muted">
              <div
                className="h-full rounded-none bg-chart-2"
                style={{ width: `${Math.max(1.5, (row.value / max) * 100)}%` }}
              />
            </div>
          </div>
          <span className="text-sm font-medium tabular-nums">
            {fmt(row.value)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function GoWindow({
  label,
  percent,
  resetsAt,
}: {
  label: string;
  percent: number | null | undefined;
  resetsAt: string | null | undefined;
}) {
  const p = percent ?? 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="font-medium tabular-nums">
          {percent == null ? "—" : `${p}%`}
        </span>
      </div>
      <div
        className="mt-1 h-2 rounded-none bg-muted"
        role="img"
        aria-label={`${label} ${p}% used`}
      >
        <div
          className={`h-full rounded-none ${p >= 90 ? "bg-destructive" : "bg-chart-2"}`}
          style={{ width: `${Math.min(100, Math.max(0, p))}%` }}
        />
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        resets {sgt(resetsAt)} SGT
      </div>
    </div>
  );
}

export function App() {
  const reducedMotion = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const query = useQuery({
    queryKey: ["insights"],
    queryFn: () => api.getInsights({}),
    refetchInterval: 60_000,
  });

  const mainRef = useRef<HTMLElement | null>(null);
  const touchedRef = useRef(false);
  const restoredRef = useRef(false);
  const restoringRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queryClient = useQueryClient();
  const uiStateQuery = useQuery({
    queryKey: ["ui-state", SESSION_UI_KEY],
    queryFn: () => api.getUiState({ key: SESSION_UI_KEY }),
  });
  const { mutate: persistSession } = useMutation({
    mutationFn: (value: string) =>
      api.setUiState({ key: SESSION_UI_KEY, value }),
    onSuccess: (_data, value) => {
      queryClient.setQueryData(["ui-state", SESSION_UI_KEY], {
        key: SESSION_UI_KEY,
        value,
      });
    },
  });

  // Restore once both queries have settled so the content height is final;
  // a scroll before that wins (touched guard), mirroring pi-webui.
  const insightsPending = query.isPending;
  const uiStatePending = uiStateQuery.isPending;
  useEffect(() => {
    if (restoredRef.current || insightsPending || uiStatePending) return;
    restoredRef.current = true;
    if (touchedRef.current) return;
    const scrollTop = parseSessionScrollTop(uiStateQuery.data?.value);
    const el = mainRef.current;
    if (scrollTop == null || !el) return;
    restoringRef.current = true;
    el.scrollTop = scrollTop;
    requestAnimationFrame(() => {
      restoringRef.current = false;
    });
  }, [insightsPending, uiStatePending, uiStateQuery.data]);

  const saveScroll = () => {
    const el = mainRef.current;
    if (!el) return;
    persistSession(
      JSON.stringify({
        v: 1,
        savedAt: Date.now(),
        state: { scrollTop: Math.round(el.scrollTop) },
      }),
    );
  };

  const onMainScroll = () => {
    if (restoringRef.current) return;
    touchedRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(saveScroll, SAVE_DEBOUNCE_MS);
  };

  useEffect(
    () => () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        saveScroll();
      }
    },
    [],
  );

  const data = query.data;
  const updatedIso = data?.report_mtime ?? data?.generated_at ?? null;
  const stale =
    updatedIso != null && now - new Date(updatedIso).getTime() > 30 * 60_000;

  return (
    <div className="dark flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="flex min-w-0 items-center gap-3 text-sm font-semibold">
            <Bot className="size-5 shrink-0" aria-hidden />
            <span className="truncate">Agent Insights</span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="hidden truncate text-sm font-normal text-muted-foreground sm:inline"
              role="status"
            >
              {query.isPending
                ? "Loading..."
                : data?.ok
                  ? `Updated ${ago(updatedIso, now)}`
                  : "Could not load the latest report."}
            </span>
            <Button
              type="button"
              variant="ghost"
              aria-label="Refresh insights"
              title="Refresh insights"
              aria-busy={query.isFetching}
              onClick={() => query.refetch()}
              className="size-11 shrink-0 px-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <RefreshCw
                aria-hidden
                className={cn(
                  query.isFetching && "animate-spin motion-reduce:animate-none",
                )}
              />
            </Button>
            <Badge variant="secondary">Demo</Badge>
            <a
              href="https://yuzu-muse.github.io/"
              aria-label="Home"
              title="Home"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-none px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0"
            >
              <Home aria-hidden />
              <span className="hidden sm:inline">Home</span>
            </a>
            <a
              href="https://github.com/yuzu-muse/agent-insights-demo"
              aria-label="GitHub"
              title="GitHub"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-none px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0"
            >
              <Github aria-hidden />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </div>
      </header>

      <main
        ref={mainRef}
        onScroll={onMainScroll}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 md:gap-6 md:py-8 lg:px-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Agent usage analytics
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Session volume, tool reliability, model breakdowns and the
              sessions worth a second look, across Muse and Pi.
              {data?.ok && updatedIso
                ? ` Latest report ${data.report_file ?? ""}. ${stale ? "Refresh is behind schedule." : "Refreshes every 15 min."}`
                : ""}
            </p>
            {data?.live ? (
              <p className="text-xs text-muted-foreground">
                Live trace store: {fmt(data.live.muse_context_items)} Muse items
                · {fmt(data.live.muse_messages)} messages ·{" "}
                {fmt(data.live.pi_sessions)} Pi sessions · latest Muse item{" "}
                {sgt(data.live.muse_latest_item_at)} SGT
              </p>
            ) : data?.live_error ? (
              <p className="text-xs text-muted-foreground">
                Live trace counts unavailable right now ({data.live_error});
                showing the latest report.
              </p>
            ) : null}
          </div>

          {query.isPending ? (
            <div className="flex flex-col gap-4 md:gap-6" aria-label="Loading">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Skeleton
                    key={i}
                    className="h-28 border border-border bg-card"
                  />
                ))}
              </div>
              <Skeleton className="h-72 border border-border bg-card" />
              <div className="grid gap-4 lg:grid-cols-2">
                <Skeleton className="h-64 border border-border bg-card" />
                <Skeleton className="h-64 border border-border bg-card" />
              </div>
            </div>
          ) : !data?.ok || !data.report ? (
            <Empty className="bg-card py-10">
              <EmptyMedia className="text-destructive">
                <AlertTriangle aria-hidden />
              </EmptyMedia>
              <EmptyTitle>Backend unavailable</EmptyTitle>
              <EmptyDescription>
                {data?.error ??
                  (query.error instanceof Error
                    ? query.error.message
                    : "The local data backend did not answer.")}
              </EmptyDescription>
              <EmptyDescription>
                The dashboard reads the latest report from the local
                agent-insights pipeline. No numbers are shown until it answers.
              </EmptyDescription>
              <EmptyContent>
                <Button onClick={() => query.refetch()}>Try again</Button>
              </EmptyContent>
            </Empty>
          ) : (
            <Dashboard
              data={data}
              report={data.report}
              animate={!reducedMotion}
            />
          )}
        </div>

        <footer className="border-t border-sidebar-border bg-sidebar text-sidebar-foreground">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span className="text-muted-foreground">
              Source: local agent-insights pipeline (Muse transcripts + Pi
              sessions + Go snapshots). Pi tokens are measured; Muse tokens are
              labelled estimates from message-body length, and Muse cache is
              n/a.
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              Report updated {sgt(updatedIso)} SGT
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}

function Dashboard({
  data,
  report,
  animate,
}: {
  data: Insights;
  report: Report;
  animate: boolean;
}) {
  const muse = report.stats?.muse;
  const pi = report.stats?.pi;
  const patterns = report.patterns;
  const sentiment = report.sentiment;
  const goLatest = report.go_usage?.[report.go_usage.length - 1];
  const clusters = [...(report.clusters?.clusters ?? [])].sort(
    (a, b) => b.size - a.size,
  );
  const tokens = data.tokens ?? null;
  const labelById = new Map(
    (data.cluster_labels?.clusters ?? []).map((c) => [c.id, c]),
  );
  const clusterName = (c: (typeof clusters)[number]) =>
    labelById.get(c.id)?.label || `#${c.id} ${c.name}`;

  const museByDay = muse?.by_day ?? [];
  const byDay = museByDay.slice(-14).map((d) => ({
    day: d.day_sgt.slice(5),
    messages: d.messages ?? 0,
    toolCalls: d.tool_calls ?? 0,
  }));
  const peakMessages = Math.max(0, ...byDay.map((d) => d.messages));
  const last14Messages = museByDay.length
    ? byDay.reduce((a, d) => a + d.messages, 0)
    : null;
  const last14Tools = museByDay.length
    ? byDay.reduce((a, d) => a + d.toolCalls, 0)
    : null;
  const failureRate = muse?.errors?.tool_failure_rate;
  const successRate = failureRate == null ? null : 1 - failureRate;

  const sentimentByDay = (sentiment?.by_day ?? []).slice(-30).map((d) => ({
    day: d.day_sgt.slice(5),
    frustrated: d.frustrated ?? 0,
    neutral: d.neutral ?? 0,
    satisfied: d.satisfied ?? 0,
  }));
  const goHistory = (report.go_usage ?? [])
    .filter((g) => g.snapshot_at)
    .map((g) => ({
      at: sgt(g.snapshot_at),
      monthly: g.monthly?.percent ?? null,
      weekly: g.weekly?.percent ?? null,
    }));

  const topFailure = muse?.errors?.failures_by_tool?.[0];
  const signals: {
    signal: string;
    detail: string;
    count: number | null | undefined;
  }[] = [
    {
      signal: "Repeated tool failures",
      detail: topFailure
        ? `Most failures from ${topFailure.name} (${fmt(topFailure.count)}), ${pct(failureRate, 2)} of Muse tool calls`
        : `${pct(failureRate, 2)} of Muse tool calls failed`,
      count: muse?.errors?.tool_failures,
    },
    {
      signal: "Retry bursts",
      detail: `${fmt(patterns?.retry_bursts?.threshold)}+ repeats within ${fmt(patterns?.retry_bursts?.window_minutes)} minutes`,
      count: patterns?.retry_bursts?.count,
    },
    {
      signal: "Repeated tool/file loops",
      detail: "Sessions hitting the same tool on the same file again and again",
      count: patterns?.repeated_tool_file?.count,
    },
    {
      signal: "Long sessions with no writes",
      detail: `${fmt(patterns?.no_write_edit_sessions?.tool_call_threshold)}+ tool calls without a write or edit`,
      count: patterns?.no_write_edit_sessions?.count,
    },
    {
      signal: "Rate-limit messages",
      detail:
        "In Muse transcripts; Pi saw " +
        fmt(pi?.errors?.rate_limit_429) +
        " 429s",
      count: muse?.errors?.rate_limit_messages,
    },
  ].filter((s) => s.count != null);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        aria-label="Key statistics"
      >
        <StatCard
          icon={Activity}
          label="Sessions"
          value={fmt(sum(muse?.sessions, pi?.sessions))}
          badge={pi?.sessions != null ? `${fmt(pi.sessions)} Pi` : undefined}
          context={`${fmt(muse?.sessions)} Muse · ${fmt(muse?.agents)} agents`}
        />
        <StatCard
          icon={MessagesSquare}
          label="Messages"
          value={fmt(sum(muse?.messages, pi?.messages))}
          badge={
            last14Messages != null
              ? `14d ${compact(last14Messages)}`
              : undefined
          }
          context={`${fmt(muse?.context_items)} Muse context items`}
        />
        <StatCard
          icon={Wrench}
          label="Tool calls"
          value={fmt(sum(muse?.tool_calls, pi?.tool_calls))}
          badge={
            last14Tools != null ? `14d ${compact(last14Tools)}` : undefined
          }
          context={`${fmt(pi?.thinking_parts)} Pi thinking parts`}
        />
        <StatCard
          icon={CheckCircle2}
          label="Success rate"
          value={pct(successRate)}
          badge={
            muse?.errors?.tool_failures != null
              ? `${fmt(muse.errors.tool_failures)} failed`
              : undefined
          }
          context="Muse tool calls"
        />
        <StatCard
          icon={Coins}
          label="Pi output"
          value={compact(tokens?.pi?.all_time?.output)}
          badge={
            tokens?.pi?.today?.output != null
              ? `today ${compact(tokens.pi.today.output)}`
              : undefined
          }
          context={`Muse output est. ${compact(tokens?.muse_estimate?.all_time?.output)}`}
        />
      </div>

      <SectionCard
        title="Messages and tool calls per day"
        description={`Muse counts for the last ${byDay.length} days. Median ${fmt(muse?.turns_per_session?.median)} messages per session, median session span ${duration(muse?.agent_duration_seconds?.median)}.`}
        action={
          byDay.length ? (
            <Badge variant="secondary">Peak {fmt(peakMessages)} messages</Badge>
          ) : undefined
        }
      >
        {byDay.length ? (
          <ResponsiveContainer width="100%" height={224}>
            <BarChart
              data={byDay}
              margin={{ top: 4, right: 4, bottom: 0, left: 4 }}
            >
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={axisTick}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => fmt(Number(v))}
              />
              <Bar
                dataKey="messages"
                name="Messages"
                fill="var(--chart-2)"
                isAnimationActive={animate}
              />
              <Bar
                dataKey="toolCalls"
                name="Tool calls"
                fill="var(--chart-4)"
                isAnimationActive={animate}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState title="No daily Muse data in this report" />
        )}
        <p className="pt-2 text-xs text-muted-foreground">
          Messages (lighter) and tool calls (darker) per day, Asia/Singapore.
        </p>
      </SectionCard>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <SectionCard
          title="Models"
          description="Pi messages, output tokens and tool calls by model."
        >
          {(pi?.by_model ?? []).length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead className="text-right">Messages</TableHead>
                  <TableHead className="text-right">Output</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">
                    Tools
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(pi?.by_model ?? []).map((m) => (
                  <TableRow key={m.model}>
                    <TableCell className="max-w-48 truncate py-2.5 font-mono text-[13px] font-medium">
                      {m.model}
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {fmt(m.assistant_messages)}
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {compact(m.output_tokens)}
                    </TableCell>
                    <TableCell className="hidden py-2.5 text-right tabular-nums sm:table-cell">
                      {fmt(m.tool_calls)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState title="No Pi model data in this report" />
          )}
        </SectionCard>

        <SectionCard
          title="Outliers"
          description="Signals that usually mean a session needs attention."
          action={
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <TriangleAlert className="size-4" aria-hidden />
              {signals.length} flagged
            </span>
          }
        >
          {signals.length ? (
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[78%]">Signal</TableHead>
                  <TableHead className="text-right">Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {signals.map((s) => (
                  <TableRow key={s.signal}>
                    <TableCell className="py-2.5 [white-space:normal]">
                      <span className="flex flex-col gap-0.5">
                        <span className="font-medium">{s.signal}</span>
                        <span className="text-xs break-words text-muted-foreground">
                          {s.detail}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-right">
                      <Badge variant="outline">{fmt(s.count)}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState title="No outlier signals in this report" />
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Longest sessions"
        description="The longest sessions by wall-clock span, across Muse and Pi."
      >
        {(patterns?.long_sessions?.by_duration ?? []).length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session</TableHead>
                <TableHead className="text-right">Messages</TableHead>
                <TableHead className="hidden text-right sm:table-cell">
                  Tool calls
                </TableHead>
                <TableHead className="text-right">Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(patterns?.long_sessions?.by_duration ?? [])
                .slice(0, 5)
                .map((s) => (
                  <TableRow key={s.session_id}>
                    <TableCell className="py-2.5">
                      <span className="flex flex-col gap-0.5">
                        <span className="font-mono text-[13px] font-medium">
                          {shortId(s.session_id)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {[s.source, s.project].filter(Boolean).join(" · ") ||
                            "—"}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {fmt(s.messages)}
                    </TableCell>
                    <TableCell className="hidden py-2.5 text-right tabular-nums sm:table-cell">
                      {fmt(s.tool_calls)}
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {duration(s.duration_seconds)}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState title="No long-session data in this report" />
        )}
      </SectionCard>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {tokens ? (
          <SectionCard
            title="Tokens"
            description="Pi figures are measured counts (input counts against full context, not spend). Muse figures are estimates from stored message text (chars / 4); thinking and tool traffic are excluded, so Muse totals understate true use."
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stream</TableHead>
                  <TableHead className="text-right">Today</TableHead>
                  <TableHead className="text-right">All time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  [
                    "Pi input",
                    tokens.pi?.today?.input,
                    tokens.pi?.all_time?.input,
                  ],
                  [
                    "Pi output",
                    tokens.pi?.today?.output,
                    tokens.pi?.all_time?.output,
                  ],
                  [
                    "Pi cache read",
                    tokens.pi?.today?.cache_read,
                    tokens.pi?.all_time?.cache_read,
                  ],
                  [
                    "Pi cache write",
                    tokens.pi?.today?.cache_write,
                    tokens.pi?.all_time?.cache_write,
                  ],
                  [
                    "Muse input (est.)",
                    tokens.muse_estimate?.today?.input,
                    tokens.muse_estimate?.all_time?.input,
                  ],
                  [
                    "Muse output (est.)",
                    tokens.muse_estimate?.today?.output,
                    tokens.muse_estimate?.all_time?.output,
                  ],
                ].map(([label, today, allTime]) => (
                  <TableRow key={label as string}>
                    <TableCell className="py-2.5 font-medium [white-space:normal]">
                      {label}
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {compact(today as number | null | undefined)}
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums">
                      {compact(allTime as number | null | undefined)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell className="py-2.5 font-medium">
                    Muse cache
                  </TableCell>
                  <TableCell
                    className="py-2.5 text-right text-muted-foreground"
                    colSpan={2}
                  >
                    n/a, not in transcripts
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            {tokens.pi?.note ? (
              <p className="mt-3 text-xs text-muted-foreground">
                {tokens.pi.note}
              </p>
            ) : null}
          </SectionCard>
        ) : null}

        <SectionCard
          title="OpenCode Go usage"
          description={
            goLatest ? `Snapshot ${sgt(goLatest.snapshot_at)} SGT.` : undefined
          }
        >
          {goLatest ? (
            <div className="flex flex-col gap-4">
              <GoWindow
                label="Rolling"
                percent={goLatest.rolling?.percent}
                resetsAt={goLatest.rolling?.resets_at}
              />
              <GoWindow
                label="Weekly"
                percent={goLatest.weekly?.percent}
                resetsAt={goLatest.weekly?.resets_at}
              />
              <GoWindow
                label="Monthly"
                percent={goLatest.monthly?.percent}
                resetsAt={goLatest.monthly?.resets_at}
              />
              {goHistory.length > 1 ? (
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart
                    data={goHistory}
                    margin={{ top: 4, right: 4, bottom: 0, left: -24 }}
                  >
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="at"
                      tick={axisTick}
                      interval="preserveStartEnd"
                      minTickGap={40}
                    />
                    <YAxis
                      tick={axisTick}
                      domain={[0, 100]}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v) => `${v}%`}
                    />
                    <Line
                      type="monotone"
                      dataKey="monthly"
                      name="Monthly"
                      stroke="var(--chart-2)"
                      dot={false}
                      isAnimationActive={animate}
                    />
                    <Line
                      type="monotone"
                      dataKey="weekly"
                      name="Weekly"
                      stroke="var(--chart-1)"
                      dot={false}
                      isAnimationActive={animate}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          ) : (
            <EmptyState title="No Go usage snapshot in this report" />
          )}
        </SectionCard>

        <SectionCard
          title="Tool calls by tool (Muse)"
          description="Top tools by call volume, with success rate."
        >
          <HBarList
            rows={(muse?.by_tool ?? []).slice(0, 12).map((t) => ({
              label: t.tool,
              value: t.calls,
              note:
                t.success_rate == null
                  ? undefined
                  : `${pct(t.success_rate)} ok`,
            }))}
          />
        </SectionCard>

        <SectionCard
          title="Pi by project and tool"
          description={`${fmt(pi?.sessions)} sessions · ${fmt(pi?.messages)} messages · ${fmt(pi?.thinking_parts)} thinking parts.`}
        >
          <h3 className="mb-2 text-sm font-medium text-muted-foreground">
            Output tokens by project
          </h3>
          <HBarList
            rows={(pi?.by_project ?? []).slice(0, 8).map((p) => ({
              label: p.project,
              value: p.output_tokens ?? 0,
              note: `${fmt(p.sessions)} sessions`,
            }))}
          />
          <h3 className="mt-4 mb-2 text-sm font-medium text-muted-foreground">
            Pi tools
          </h3>
          <HBarList
            rows={(pi?.by_tool ?? [])
              .slice(0, 8)
              .map((t) => ({ label: t.name, value: t.count }))}
          />
        </SectionCard>

        <SectionCard
          title="Errors"
          description="Failed tool calls and error messages, Muse and Pi."
        >
          <p className="text-sm">
            Muse:{" "}
            <strong className="tabular-nums">
              {fmt(muse?.errors?.tool_failures)}
            </strong>{" "}
            failed tool calls ({pct(muse?.errors?.tool_failure_rate, 2)}),{" "}
            {fmt(muse?.errors?.rate_limit_messages)} rate-limit messages.
          </p>
          <div className="mt-3">
            <HBarList
              rows={(muse?.errors?.failures_by_tool ?? [])
                .slice(0, 8)
                .map((t) => ({
                  label: t.name,
                  value: t.count,
                }))}
            />
          </div>
          <p className="mt-4 text-sm">
            Pi:{" "}
            <strong className="tabular-nums">
              {fmt(pi?.errors?.error_messages)}
            </strong>{" "}
            error messages ({pct(pi?.errors?.error_rate)}),{" "}
            {fmt(pi?.errors?.rate_limit_429)} rate-limit 429s.
          </p>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted-foreground">
            {(pi?.errors?.by_error_message ?? []).slice(0, 4).map((e) => (
              <li
                key={e.name}
                className="flex items-baseline justify-between gap-3"
              >
                <span className="line-clamp-2 min-w-0">{e.name}</span>
                <span className="shrink-0 tabular-nums">{fmt(e.count)}</span>
              </li>
            ))}
          </ul>
          {muse?.errors?.note ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {muse.errors.note}
            </p>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Loops and patterns"
          description="Retry bursts, repeated calls and sessions that go nowhere."
        >
          <ul className="flex flex-col gap-1.5 text-sm">
            <li>
              Retry bursts:{" "}
              <strong className="tabular-nums">
                {fmt(patterns?.retry_bursts?.count)}
              </strong>{" "}
              ({fmt(patterns?.retry_bursts?.threshold)}+ repeats in{" "}
              {fmt(patterns?.retry_bursts?.window_minutes)} min)
            </li>
            <li>
              Repeated tool on same file:{" "}
              <strong className="tabular-nums">
                {fmt(patterns?.repeated_tool_file?.count)}
              </strong>{" "}
              sessions
            </li>
            <li>
              Read, failed edit, read cycles:{" "}
              <strong className="tabular-nums">
                {fmt(patterns?.read_edit_fail_read_cycles?.count)}
              </strong>
            </li>
            <li>
              Long sessions with no writes:{" "}
              <strong className="tabular-nums">
                {fmt(patterns?.no_write_edit_sessions?.count)}
              </strong>{" "}
              ({fmt(patterns?.no_write_edit_sessions?.tool_call_threshold)}+
              tool calls)
            </li>
          </ul>
          <h3 className="mt-4 mb-2 text-sm font-medium text-muted-foreground">
            Top repeated tool/file loops
          </h3>
          <ul className="flex flex-col gap-1.5 text-sm">
            {(patterns?.repeated_tool_file?.loops ?? [])
              .slice(0, 6)
              .map((loop, i) => (
                <li
                  key={`${loop.session_id ?? i}-${loop.tool ?? ""}`}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="min-w-0 truncate font-mono text-[13px]">
                    {loop.tool ?? "?"} {loop.target_path ?? ""}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    ×{fmt(loop.count)}
                  </span>
                </li>
              ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Sentiment (offline keywords)"
          description={`${fmt(sentiment?.scored_messages)} messages scored · ${sentiment?.label ?? "keyword-based, not a model judgement"}`}
        >
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xl font-semibold tabular-nums">
                {fmt(sentiment?.totals?.frustrated)}
              </div>
              <div className="text-xs text-muted-foreground">frustrated</div>
            </div>
            <div>
              <div className="text-xl font-semibold tabular-nums">
                {fmt(sentiment?.totals?.neutral)}
              </div>
              <div className="text-xs text-muted-foreground">neutral</div>
            </div>
            <div>
              <div className="text-xl font-semibold tabular-nums">
                {fmt(sentiment?.totals?.satisfied)}
              </div>
              <div className="text-xs text-muted-foreground">satisfied</div>
            </div>
          </div>
          {sentimentByDay.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={sentimentByDay}
                margin={{ top: 12, right: 4, bottom: 0, left: -12 }}
              >
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={axisTick}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tick={axisTick}
                  tickFormatter={(v: number) => compact(v)}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => fmt(Number(v))}
                />
                <Bar
                  dataKey="frustrated"
                  name="Frustrated"
                  stackId="s"
                  fill="var(--chart-5)"
                  isAnimationActive={animate}
                />
                <Bar
                  dataKey="neutral"
                  name="Neutral"
                  stackId="s"
                  fill="var(--chart-3)"
                  isAnimationActive={animate}
                />
                <Bar
                  dataKey="satisfied"
                  name="Satisfied"
                  stackId="s"
                  fill="var(--chart-2)"
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Suggested fixes"
          description="Generated from the patterns above, with their evidence."
        >
          {(report.suggestions ?? []).length ? (
            <ul className="flex flex-col gap-3">
              {(report.suggestions ?? []).map((s) => (
                <li key={s.suggestion} className="text-sm">
                  <div>{s.suggestion}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {s.evidence ?? ""}{" "}
                    {s.count != null ? `· ${fmt(s.count)}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No suggestions in this report" />
          )}
        </SectionCard>
      </div>

      <SectionCard
        title={`Embeddings and clusters${report.clusters?.n_clusters != null ? ` (${fmt(report.clusters.n_clusters)})` : ""}`}
        description={
          report.embeddings?.available
            ? `${fmt(report.embeddings.sessions_embedded)} sessions embedded (${fmt(report.embeddings.muse_sessions)} Muse, ${fmt(report.embeddings.pi_sessions)} Pi) · ${fmt(report.embeddings.dimension)}-dim local EmbeddingGemma ${report.embeddings.model_quant ?? ""} · centroid accuracy ${pct(report.similarity?.centroid?.accuracy, 2)} · ${fmt(report.similarity?.knn?.k)}-NN ${pct(report.similarity?.knn?.accuracy, 2)}`
            : `Embeddings not available in this report${report.embeddings?.status ? ` (${report.embeddings.status})` : ""}.`
        }
      >
        {clusters.length ? (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={clusters
                .slice(0, 20)
                .map((c) => ({ name: clusterName(c), size: c.size }))}
              margin={{ top: 12, right: 4, bottom: 24, left: -12 }}
            >
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={axisTick}
                interval={0}
                angle={-35}
                textAnchor="end"
                height={60}
                tickFormatter={(v: string) =>
                  v.length > 14 ? `${v.slice(0, 13)}…` : v
                }
              />
              <YAxis
                tick={axisTick}
                tickFormatter={(v: number) => compact(v)}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [`${fmt(Number(v))} sessions`, "Size"]}
              />
              <Bar dataKey="size" name="Sessions" isAnimationActive={animate}>
                {clusters.slice(0, 20).map((c, i) => (
                  <Cell key={c.id} fill={`var(--chart-${(i % 5) + 1})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : null}
        {data.cluster_labels ? (
          <>
            <p className="mt-2 text-xs text-muted-foreground">
              Labels generated {sgt(data.cluster_labels.generated_at)} SGT from
              a sample of up to 20 sessions per cluster over the embedded
              sessions in this report. Newer sessions join after the next embed
              and cluster run.
            </p>
            <ul className="mt-3 flex flex-col gap-4">
              {clusters.map((c) => {
                const labelled = labelById.get(c.id);
                const examples = (labelled?.examples ?? [])
                  .filter((e) => e.snippet)
                  .slice(0, 2);
                return (
                  <li key={c.id} className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-medium">
                        {labelled?.label || `#${c.id} ${c.name}`}
                      </span>
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {fmt(c.size)} sessions
                      </span>
                      {labelled?.stale ? (
                        <Badge variant="outline">labels stale</Badge>
                      ) : null}
                    </div>
                    {labelled?.description ? (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {labelled.description}
                      </p>
                    ) : null}
                    {examples.length ? (
                      <ul className="mt-1 flex flex-col gap-1">
                        {examples.map((e) => (
                          <li
                            key={e.session_id}
                            className="line-clamp-2 text-xs text-muted-foreground"
                          >
                            “{e.snippet}”
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="mt-2">
            <EmptyState
              title="No plain-language cluster labels yet"
              description="Groups are named only by their dominant project."
            />
          </div>
        )}
        {(report.similarity?.outliers ?? []).length ? (
          <>
            <h3 className="mt-4 mb-2 text-sm font-medium text-muted-foreground">
              Outlier sessions
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead className="text-right">Cosine</TableHead>
                  <TableHead>Nearest centroid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(report.similarity?.outliers ?? []).map((o) => (
                  <TableRow key={o.session_id}>
                    <TableCell className="max-w-36 truncate py-2.5 font-mono text-[13px]">
                      {shortId(o.session_id)}{" "}
                      <span className="text-muted-foreground">
                        {o.project ?? ""}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-right tabular-nums text-muted-foreground">
                      {o.best_centroid_similarity?.toFixed(3) ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-28 truncate py-2.5 text-muted-foreground">
                      {o.nearest_centroid ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        ) : null}
      </SectionCard>
    </div>
  );
}

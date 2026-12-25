import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  Coins,
  GitBranch,
  MessagesSquare,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import {
  longestSessions,
  models,
  outliers,
  sessionsPerDay,
  stats,
  type Stat,
} from "./data";

const statIcons: LucideIcon[] = [
  Activity,
  MessagesSquare,
  Wrench,
  CheckCircle2,
  Coins,
];

function Badge({
  children,
  tone = "secondary",
}: {
  children: ReactNode;
  tone?: "secondary" | "outline";
}) {
  const classes =
    tone === "secondary"
      ? "bg-secondary text-secondary-foreground"
      : "border border-border text-foreground";
  return (
    <span
      className={`inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-none px-2 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {children}
    </span>
  );
}

function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col gap-4 rounded-none bg-card py-4 text-card-foreground ring-1 ring-foreground/10 ${className}`}
    >
      {children}
    </section>
  );
}

function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">{title}</h2>
        {description ? (
          <p className="text-xs/relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** SectionCards pattern: stat cards with a delta badge and a context footer line. */
function StatCard({ stat, icon: Icon }: { stat: Stat; icon: LucideIcon }) {
  const DeltaIcon = stat.deltaDirection === "up" ? TrendingUp : TrendingDown;
  return (
    <Card className="gap-3">
      <div className="flex items-start justify-between gap-3 px-4">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Icon className="size-4" aria-hidden="true" />
            {stat.label}
          </span>
          <span className="text-2xl font-semibold tabular-nums">
            {stat.value}
          </span>
        </div>
        <Badge tone="outline">
          <DeltaIcon className="size-3" aria-hidden="true" />
          {stat.delta}
        </Badge>
      </div>
      <p className="px-4 text-xs text-muted-foreground">{stat.context}</p>
    </Card>
  );
}

function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-none bg-muted motion-reduce:animate-none ${className}`}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="flex flex-col gap-4 md:gap-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label} className="gap-3">
            <div className="flex flex-col gap-3 px-4">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-8 w-20" />
              <SkeletonBlock className="h-3 w-32" />
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <div className="flex flex-col gap-4 px-4">
          <SkeletonBlock className="h-4 w-48" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-64 w-full" />
        <SkeletonBlock className="h-64 w-full" />
      </div>
    </div>
  );
}

function SessionsChart() {
  const max = Math.max(...sessionsPerDay.map((point) => point.sessions));
  const [active, setActive] = useState<number | null>(null);
  const activePoint = active === null ? null : sessionsPerDay[active];

  return (
    <Card>
      <CardHeader
        title="Sessions per day"
        description="Placeholder counts for the last 14 days. Focus or tap a bar for its exact value."
        action={
          <Badge>
            {activePoint
              ? `${activePoint.day}: ${activePoint.sessions} sessions`
              : `Peak ${max} sessions`}
          </Badge>
        }
      />
      <div className="px-4">
        <div
          className="flex h-56 items-end gap-1 border-b border-border sm:gap-2"
          role="group"
          aria-label="Sessions per day chart"
        >
          {sessionsPerDay.map((point, index) => {
            const height = Math.max(
              4,
              Math.round((point.sessions / max) * 100),
            );
            const isActive = active === index;
            return (
              <button
                key={point.day}
                type="button"
                aria-label={`${point.day}: ${point.sessions} sessions`}
                aria-pressed={isActive}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setActive(null);
                }}
                className="flex h-full min-w-0 flex-1 items-end rounded-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden="true"
                  style={{ height: `${height}%` }}
                  className={`w-full rounded-none transition-colors ${isActive ? "bg-chart-1" : "bg-chart-2"}`}
                />
              </button>
            );
          })}
        </div>
        <div className="flex gap-1 pt-2 sm:gap-2" aria-hidden="true">
          {sessionsPerDay.map((point, index) => (
            <span
              key={point.day}
              className={`min-w-0 flex-1 text-center text-[10px] text-muted-foreground tabular-nums ${
                index % 2 === 1 ? "hidden min-[560px]:block" : ""
              }`}
            >
              {index + 1}
            </span>
          ))}
        </div>
        <p className="pt-1 text-xs text-muted-foreground">
          Day of the 14 day placeholder window
        </p>
      </div>
    </Card>
  );
}

function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto px-4">
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`py-2 pr-4 text-xs font-medium text-muted-foreground ${index > 0 ? "text-right" : ""}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-border/60 last:border-b-0"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`py-2.5 pr-4 align-top tabular-nums ${cellIndex > 0 ? "text-right" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function severityBadge(severity: string) {
  return (
    <Badge tone={severity === "High" ? "secondary" : "outline"}>
      {severity}
    </Badge>
  );
}

export function App() {
  const [loading, setLoading] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      setRefreshedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    }, 900);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <span className="flex items-center gap-3 text-sm font-semibold">
            <span className="flex size-8 items-center justify-center rounded-none bg-primary text-primary-foreground">
              <Bot className="size-4" aria-hidden="true" />
            </span>
            Agent Insights
            <Badge>Demo</Badge>
          </span>
          <div className="flex items-center gap-2">
            <span
              className="hidden text-xs text-muted-foreground md:block"
              aria-live="polite"
            >
              {loading
                ? "Refreshing..."
                : refreshedAt
                  ? `Refreshed ${refreshedAt}`
                  : "Static placeholder data"}
            </span>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex h-11 items-center gap-2 rounded-none bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 md:gap-6 md:py-8 lg:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Agent usage analytics
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            A generic demo of an agent insights dashboard: session volume, tool
            reliability, model breakdowns and the sessions worth a second look.
            Every number on this page is invented placeholder data, shown to
            demonstrate the layout only.
          </p>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <div
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
              aria-label="Key statistics"
            >
              {stats.map((stat, index) => (
                <StatCard
                  key={stat.label}
                  stat={stat}
                  icon={statIcons[index]}
                />
              ))}
            </div>

            <SessionsChart />

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader
                  title="Models"
                  description="Sessions, tokens and tool success by placeholder model."
                />
                <DataTable
                  caption="Models by sessions, tokens and tool success rate"
                  columns={["Model", "Sessions", "Tokens", "Success"]}
                  rows={models.map((row) => [
                    <span key="model" className="font-medium">
                      {row.model}
                    </span>,
                    row.sessions.toLocaleString(),
                    row.tokens,
                    row.success,
                  ])}
                />
              </Card>

              <Card>
                <CardHeader
                  title="Outliers"
                  description="Signals that usually mean a session needs attention."
                  action={
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <TriangleAlert className="size-4" aria-hidden="true" />
                      {outliers.length} flagged
                    </span>
                  }
                />
                <DataTable
                  caption="Outlier signals by session and severity"
                  columns={["Signal", "Session", "Severity"]}
                  rows={outliers.map((row) => [
                    <span key="signal" className="flex flex-col gap-0.5">
                      <span className="font-medium">{row.signal}</span>
                      <span className="text-xs text-muted-foreground">
                        {row.detail}
                      </span>
                    </span>,
                    row.session,
                    severityBadge(row.severity),
                  ])}
                />
              </Card>
            </div>

            <Card>
              <CardHeader
                title="Longest sessions"
                description="The five longest placeholder sessions by message count."
              />
              <DataTable
                caption="Longest sessions by messages, tool calls and duration"
                columns={[
                  "Session",
                  "Model",
                  "Messages",
                  "Tool calls",
                  "Duration",
                ]}
                rows={longestSessions.map((row) => [
                  <span key="session" className="flex flex-col gap-0.5">
                    <span className="font-medium">{row.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {row.id}
                    </span>
                  </span>,
                  row.model,
                  row.messages.toLocaleString(),
                  row.toolCalls.toLocaleString(),
                  row.duration,
                ])}
              />
            </Card>
          </>
        )}
      </main>

      <footer className="border-t border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span className="text-muted-foreground">
            Agent Insights demo. Static placeholder data, no real usage is
            shown.
          </span>
          <span className="flex flex-wrap items-center gap-4">
            <a
              href="https://yuzu-muse.github.io/"
              className="inline-flex h-11 items-center hover:underline"
            >
              yuzu-muse.github.io
            </a>
            <a
              href="https://github.com/yuzu-muse/agent-insights-demo"
              className="inline-flex h-11 items-center gap-2 hover:underline"
            >
              <GitBranch className="size-4" aria-hidden="true" />
              Source
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;

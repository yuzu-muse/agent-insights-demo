// Static placeholder data for the public demo. Every number, model name and
// session below is invented for layout purposes. Nothing here comes from a
// real account, transcript or usage report.

export type Stat = {
  label: string;
  value: string;
  delta: string;
  deltaDirection: "up" | "down";
  context: string;
};

export const stats: Stat[] = [
  {
    label: "Sessions",
    value: "1,248",
    delta: "+12.4%",
    deltaDirection: "up",
    context: "vs previous 14 days",
  },
  {
    label: "Messages",
    value: "18,932",
    delta: "+8.1%",
    deltaDirection: "up",
    context: "vs previous 14 days",
  },
  {
    label: "Tool calls",
    value: "42,610",
    delta: "+15.7%",
    deltaDirection: "up",
    context: "vs previous 14 days",
  },
  {
    label: "Tool success rate",
    value: "97.8%",
    delta: "+0.6 pts",
    deltaDirection: "up",
    context: "vs previous 14 days",
  },
  {
    label: "Tokens",
    value: "96.4M",
    delta: "-3.2%",
    deltaDirection: "down",
    context: "vs previous 14 days",
  },
];

export type DayPoint = { day: string; sessions: number };

export const sessionsPerDay: DayPoint[] = [
  { day: "Day 1", sessions: 62 },
  { day: "Day 2", sessions: 71 },
  { day: "Day 3", sessions: 58 },
  { day: "Day 4", sessions: 84 },
  { day: "Day 5", sessions: 92 },
  { day: "Day 6", sessions: 77 },
  { day: "Day 7", sessions: 66 },
  { day: "Day 8", sessions: 88 },
  { day: "Day 9", sessions: 104 },
  { day: "Day 10", sessions: 97 },
  { day: "Day 11", sessions: 81 },
  { day: "Day 12", sessions: 110 },
  { day: "Day 13", sessions: 95 },
  { day: "Day 14", sessions: 118 },
];

export type ModelRow = {
  model: string;
  sessions: number;
  tokens: string;
  success: string;
};

export const models: ModelRow[] = [
  { model: "model-a", sessions: 486, tokens: "41.2M", success: "98.4%" },
  { model: "model-b", sessions: 352, tokens: "28.7M", success: "97.9%" },
  { model: "model-c", sessions: 214, tokens: "15.9M", success: "97.1%" },
  { model: "model-d", sessions: 126, tokens: "7.4M", success: "96.8%" },
  { model: "model-e", sessions: 70, tokens: "3.2M", success: "95.9%" },
];

export type SessionRow = {
  id: string;
  title: string;
  model: string;
  messages: number;
  toolCalls: number;
  duration: string;
};

export const longestSessions: SessionRow[] = [
  {
    id: "session-1042",
    title: "Refactor a data pipeline",
    model: "model-a",
    messages: 212,
    toolCalls: 486,
    duration: "3h 41m",
  },
  {
    id: "session-0977",
    title: "Debug a failing build",
    model: "model-b",
    messages: 184,
    toolCalls: 402,
    duration: "3h 05m",
  },
  {
    id: "session-0913",
    title: "Migrate a component library",
    model: "model-a",
    messages: 167,
    toolCalls: 358,
    duration: "2h 48m",
  },
  {
    id: "session-0880",
    title: "Audit an API surface",
    model: "model-c",
    messages: 149,
    toolCalls: 311,
    duration: "2h 22m",
  },
  {
    id: "session-0841",
    title: "Write an integration test suite",
    model: "model-b",
    messages: 132,
    toolCalls: 274,
    duration: "2h 04m",
  },
];

export type OutlierRow = {
  signal: string;
  session: string;
  detail: string;
  severity: "High" | "Medium" | "Low";
};

export const outliers: OutlierRow[] = [
  {
    signal: "Repeated tool failures",
    session: "session-0977",
    detail: "14 failed calls in one hour, mostly timeouts",
    severity: "High",
  },
  {
    signal: "Token spike",
    session: "session-1042",
    detail: "3.1x the median session token count",
    severity: "Medium",
  },
  {
    signal: "Long idle gap",
    session: "session-0880",
    detail: "52 minutes between consecutive messages",
    severity: "Low",
  },
  {
    signal: "Retry loop",
    session: "session-0913",
    detail: "Same command retried 9 times unchanged",
    severity: "Medium",
  },
  {
    signal: "Context near limit",
    session: "session-0841",
    detail: "Peak context reached 94% of the window",
    severity: "Low",
  },
];

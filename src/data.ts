// Static placeholder data for the public demo, reshaped to the Space's
// ApiResponse shapes (see server/src/actions.ts in the agent-insights
// Space). Every number, model name and session below is invented for
// layout purposes. Nothing here comes from a real account, transcript or
// usage report. Timestamps are relative to load time so the freshness
// header reads sensibly.

type Num = number | null | undefined;

interface Dist {
  count?: Num;
  min?: Num;
  median?: Num;
  mean?: Num;
  max?: Num;
}

interface NameCount {
  name: string;
  count: number;
}

interface TokenWindow {
  input?: Num;
  output?: Num;
  cache_read?: Num;
  cache_write?: Num;
}

interface MuseWindow {
  input?: Num;
  output?: Num;
  total?: Num;
  input_chars?: Num;
  output_chars?: Num;
}

interface GoWindowData {
  percent?: Num;
  resets_at?: string | null;
}

export interface InsightsResponse {
  ok: boolean;
  error: string | null;
  report_file: string | null;
  report_mtime: string | null;
  generated_at: string | null;
  served_at: string | null;
  live: {
    muse_context_items?: Num;
    muse_messages?: Num;
    pi_sessions?: Num;
    muse_latest_item_at?: string | null;
  } | null;
  live_error: string | null;
  tokens: {
    pi?: {
      today?: TokenWindow;
      all_time?: TokenWindow;
      note?: string | null;
    };
    muse_estimate?: {
      today?: MuseWindow;
      all_time?: MuseWindow;
    };
  } | null;
  cluster_labels: {
    generated_at?: string | null;
    clusters?: {
      id: number;
      label: string;
      description: string;
      stale?: boolean;
      examples?: { session_id: string; snippet: string }[];
    }[];
  } | null;
  report: {
    stats?: {
      muse?: {
        sessions?: Num;
        agents?: Num;
        messages?: Num;
        context_items?: Num;
        tool_calls?: Num;
        by_day?: { day_sgt: string; messages?: Num; tool_calls?: Num }[];
        by_tool?: {
          tool: string;
          calls: number;
          success_rate?: Num;
        }[];
        errors?: {
          tool_failures?: Num;
          tool_failure_rate?: Num;
          rate_limit_messages?: Num;
          failures_by_tool?: NameCount[];
          note?: string | null;
        };
        turns_per_session?: Dist;
        agent_duration_seconds?: Dist;
      };
      pi?: {
        sessions?: Num;
        messages?: Num;
        tool_calls?: Num;
        thinking_parts?: Num;
        by_model?: {
          model: string;
          assistant_messages?: Num;
          output_tokens?: Num;
          tool_calls?: Num;
        }[];
        by_project?: {
          project: string;
          sessions?: Num;
          output_tokens?: Num;
        }[];
        by_tool?: NameCount[];
        errors?: {
          error_messages?: Num;
          error_rate?: Num;
          rate_limit_429?: Num;
          by_error_message?: NameCount[];
        };
      };
    };
    patterns?: {
      retry_bursts?: { count?: Num; threshold?: Num; window_minutes?: Num };
      repeated_tool_file?: {
        count?: Num;
        loops?: {
          session_id?: string | null;
          tool?: string | null;
          target_path?: string | null;
          count: number;
        }[];
      };
      read_edit_fail_read_cycles?: { count?: Num };
      no_write_edit_sessions?: { count?: Num; tool_call_threshold?: Num };
      long_sessions?: {
        by_duration?: {
          session_id: string;
          source?: string | null;
          project?: string | null;
          messages?: Num;
          tool_calls?: Num;
          duration_seconds?: Num;
        }[];
      };
    };
    sentiment?: {
      label?: string | null;
      scored_messages?: Num;
      totals?: { frustrated?: Num; neutral?: Num; satisfied?: Num };
      by_day?: {
        day_sgt: string;
        frustrated?: Num;
        neutral?: Num;
        satisfied?: Num;
      }[];
    };
    go_usage?: {
      snapshot_at?: string | null;
      rolling?: GoWindowData;
      weekly?: GoWindowData;
      monthly?: GoWindowData;
    }[];
    embeddings?: {
      available?: boolean;
      status?: string | null;
      dimension?: Num;
      sessions_embedded?: Num;
      muse_sessions?: Num;
      pi_sessions?: Num;
      model_quant?: string | null;
    };
    clusters?: {
      n_clusters?: Num;
      clusters?: { id: number; name: string; size: number }[];
    };
    similarity?: {
      centroid?: { accuracy?: Num };
      knn?: { accuracy?: Num; k?: Num };
      outliers?: {
        session_id: string;
        project?: string | null;
        best_centroid_similarity?: Num;
        nearest_centroid?: string | null;
      }[];
    };
    suggestions?: {
      suggestion: string;
      evidence?: string | null;
      count?: Num;
    }[];
  } | null;
}

const NOW = Date.now();
const isoAgo = (ms: number): string => new Date(NOW - ms).toISOString();
const isoAhead = (ms: number): string => new Date(NOW + ms).toISOString();
const dayAgo = (days: number): string =>
  new Date(NOW - days * 86_400_000).toISOString().slice(0, 10);

const MUSE_MESSAGES_BY_DAY = [
  812, 904, 766, 1021, 1130, 985, 873, 1044, 1218, 1152, 996, 1268, 1197, 1326,
];
const MUSE_TOOLS_BY_DAY = [
  1840, 2012, 1718, 2290, 2511, 2190, 1933, 2362, 2710, 2554, 2219, 2801, 2644,
  2908,
];

export const INSIGHTS: InsightsResponse = {
  ok: true,
  error: null,
  report_file: "demo-report.json",
  report_mtime: isoAgo(8 * 60_000),
  generated_at: isoAgo(8 * 60_000),
  served_at: isoAgo(30_000),
  live: {
    muse_context_items: 18932,
    muse_messages: 17240,
    pi_sessions: 86,
    muse_latest_item_at: isoAgo(6 * 60_000),
  },
  live_error: null,
  tokens: {
    pi: {
      today: {
        input: 412_000,
        output: 2_840_000,
        cache_read: 1_200_000,
        cache_write: 48_000,
      },
      all_time: {
        input: 8_900_000,
        output: 96_400_000,
        cache_read: 31_000_000,
        cache_write: 920_000,
      },
      note: "Placeholder figures for the demo layout.",
    },
    muse_estimate: {
      today: { input: 96_000, output: 640_000 },
      all_time: { input: 2_410_000, output: 28_700_000 },
    },
  },
  cluster_labels: {
    generated_at: isoAgo(50 * 60_000),
    clusters: [
      {
        id: 1,
        label: "Pipeline refactors",
        description: "Sessions reshaping data pipelines and build scripts.",
        examples: [
          {
            session_id: "session-1042-long",
            snippet: "Refactor the ingest pipeline into smaller stages…",
          },
        ],
      },
      {
        id: 2,
        label: "Build debugging",
        description: "Chasing failing builds and flaky tests.",
        examples: [
          {
            session_id: "session-0977-long",
            snippet: "The build fails on the second step every time…",
          },
        ],
      },
      {
        id: 3,
        label: "Component work",
        description: "Editing component libraries and UI surfaces.",
      },
      {
        id: 4,
        label: "API audits",
        description: "Reviewing API surfaces for consistency.",
      },
      {
        id: 5,
        label: "Test suites",
        description: "Writing integration tests around existing code.",
      },
      {
        id: 6,
        label: "Miscellaneous",
        description: "One-off questions and small fixes.",
      },
    ],
  },
  report: {
    stats: {
      muse: {
        sessions: 1183,
        agents: 1183,
        messages: 17240,
        context_items: 18932,
        tool_calls: 39840,
        by_day: MUSE_MESSAGES_BY_DAY.map((messages, i) => ({
          day_sgt: dayAgo(13 - i),
          messages,
          tool_calls: MUSE_TOOLS_BY_DAY[i] ?? 0,
        })),
        by_tool: [
          { tool: "exec", calls: 11240, success_rate: 0.963 },
          { tool: "read_file", calls: 9840, success_rate: 0.995 },
          { tool: "edit_file", calls: 7210, success_rate: 0.971 },
          { tool: "search", calls: 5310, success_rate: 0.998 },
          { tool: "write_file", calls: 3240, success_rate: 0.989 },
          { tool: "web_fetch", calls: 3000, success_rate: 0.982 },
        ],
        errors: {
          tool_failures: 875,
          tool_failure_rate: 0.022,
          rate_limit_messages: 96,
          failures_by_tool: [
            { name: "exec", count: 412 },
            { name: "edit_file", count: 208 },
            { name: "read_file", count: 149 },
            { name: "web_fetch", count: 106 },
          ],
          note: "Placeholder failure breakdown for the demo.",
        },
        turns_per_session: { median: 14 },
        agent_duration_seconds: { median: 660 },
      },
      pi: {
        sessions: 86,
        messages: 1692,
        tool_calls: 2770,
        thinking_parts: 3418,
        by_model: [
          {
            model: "model-a",
            assistant_messages: 486,
            output_tokens: 41_200_000,
            tool_calls: 982,
          },
          {
            model: "model-b",
            assistant_messages: 352,
            output_tokens: 28_700_000,
            tool_calls: 711,
          },
          {
            model: "model-c",
            assistant_messages: 214,
            output_tokens: 15_900_000,
            tool_calls: 433,
          },
          {
            model: "model-d",
            assistant_messages: 126,
            output_tokens: 7_400_000,
            tool_calls: 255,
          },
          {
            model: "model-e",
            assistant_messages: 70,
            output_tokens: 3_200_000,
            tool_calls: 141,
          },
        ],
        by_project: [
          { project: "alpha-app", sessions: 31, output_tokens: 38_900_000 },
          { project: "beta-tools", sessions: 24, output_tokens: 27_300_000 },
          { project: "gamma-site", sessions: 18, output_tokens: 19_800_000 },
          { project: "delta-scripts", sessions: 13, output_tokens: 10_400_000 },
        ],
        by_tool: [
          { name: "read", count: 812 },
          { name: "edit", count: 640 },
          { name: "exec", count: 588 },
          { name: "search", count: 402 },
          { name: "write", count: 328 },
        ],
        errors: {
          error_messages: 38,
          error_rate: 0.022,
          rate_limit_429: 4,
          by_error_message: [
            { name: "command timed out after 120s", count: 14 },
            { name: "file not found", count: 11 },
            { name: "429 rate limited", count: 4 },
            { name: "unexpected end of JSON input", count: 9 },
          ],
        },
      },
    },
    patterns: {
      retry_bursts: { count: 18, threshold: 5, window_minutes: 10 },
      repeated_tool_file: {
        count: 24,
        loops: [
          {
            session_id: "session-0977-x",
            tool: "exec",
            target_path: "scripts/build.sh",
            count: 9,
          },
          {
            session_id: "session-0913-x",
            tool: "edit_file",
            target_path: "src/widget.tsx",
            count: 7,
          },
          {
            session_id: "session-0841-x",
            tool: "read_file",
            target_path: "docs/notes.md",
            count: 6,
          },
        ],
      },
      read_edit_fail_read_cycles: { count: 11 },
      no_write_edit_sessions: { count: 31, tool_call_threshold: 40 },
      long_sessions: {
        by_duration: [
          {
            session_id: "session-1042-long",
            source: "Muse",
            project: "alpha-app",
            messages: 212,
            tool_calls: 486,
            duration_seconds: 13260,
          },
          {
            session_id: "session-0977-long",
            source: "Pi",
            project: "beta-tools",
            messages: 184,
            tool_calls: 402,
            duration_seconds: 10800,
          },
          {
            session_id: "session-0913-long",
            source: "Muse",
            project: "gamma-site",
            messages: 167,
            tool_calls: 358,
            duration_seconds: 9000,
          },
          {
            session_id: "session-0880-long",
            source: "Pi",
            project: "alpha-app",
            messages: 149,
            tool_calls: 311,
            duration_seconds: 7440,
          },
          {
            session_id: "session-0841-long",
            source: "Muse",
            project: "delta-scripts",
            messages: 132,
            tool_calls: 274,
            duration_seconds: 6600,
          },
        ],
      },
    },
    sentiment: {
      label: "keyword-based, not a model judgement",
      scored_messages: 8640,
      totals: { frustrated: 212, neutral: 7988, satisfied: 440 },
      by_day: MUSE_MESSAGES_BY_DAY.map((_, i) => ({
        day_sgt: dayAgo(13 - i),
        frustrated: [9, 12, 7, 18, 11, 8, 10, 14, 21, 16, 12, 19, 15, 17][i],
        neutral: [
          402, 448, 381, 512, 563, 491, 436, 521, 609, 576, 498, 632, 596, 661,
        ][i],
        satisfied: [18, 21, 15, 24, 27, 22, 19, 26, 31, 28, 23, 33, 30, 35][i],
      })),
    },
    go_usage: [
      {
        snapshot_at: isoAgo(26 * 3_600_000),
        rolling: { percent: 22, resets_at: isoAhead(2 * 3_600_000) },
        weekly: { percent: 35, resets_at: isoAhead(3 * 86_400_000) },
        monthly: { percent: 48, resets_at: isoAhead(12 * 86_400_000) },
      },
      {
        snapshot_at: isoAgo(2 * 3_600_000),
        rolling: { percent: 31, resets_at: isoAhead(1 * 3_600_000) },
        weekly: { percent: 44, resets_at: isoAhead(2 * 86_400_000) },
        monthly: { percent: 57, resets_at: isoAhead(11 * 86_400_000) },
      },
      {
        snapshot_at: isoAgo(20 * 60_000),
        rolling: { percent: 38, resets_at: isoAhead(40 * 60_000) },
        weekly: { percent: 52, resets_at: isoAhead(2 * 86_400_000) },
        monthly: { percent: 64, resets_at: isoAhead(11 * 86_400_000) },
      },
    ],
    embeddings: {
      available: true,
      dimension: 512,
      sessions_embedded: 1269,
      muse_sessions: 1183,
      pi_sessions: 86,
      model_quant: "placeholder",
    },
    clusters: {
      n_clusters: 6,
      clusters: [
        { id: 1, name: "alpha-app", size: 402 },
        { id: 2, name: "beta-tools", size: 318 },
        { id: 3, name: "gamma-site", size: 241 },
        { id: 4, name: "delta-scripts", size: 173 },
        { id: 5, name: "alpha-app", size: 92 },
        { id: 6, name: "misc", size: 43 },
      ],
    },
    similarity: {
      centroid: { accuracy: 0.994 },
      knn: { accuracy: 0.97, k: 5 },
      outliers: [
        {
          session_id: "session-0550-x",
          project: "delta-scripts",
          best_centroid_similarity: 0.112,
          nearest_centroid: "Pipeline refactors",
        },
        {
          session_id: "session-0618-x",
          project: "gamma-site",
          best_centroid_similarity: 0.147,
          nearest_centroid: "Component work",
        },
        {
          session_id: "session-0731-x",
          project: "beta-tools",
          best_centroid_similarity: 0.171,
          nearest_centroid: "Build debugging",
        },
      ],
    },
    suggestions: [
      {
        suggestion: "Add a timeout guard around long-running exec calls",
        evidence: "14 timeouts in the placeholder failure breakdown",
        count: 14,
      },
      {
        suggestion: "Cap retry bursts at three attempts per command",
        evidence: "18 sessions with 5+ repeats in 10 minutes",
        count: 18,
      },
      {
        suggestion: "Split sessions that run 40+ tool calls without a write",
        evidence: "31 placeholder sessions crossed that threshold",
        count: 31,
      },
    ],
  },
};

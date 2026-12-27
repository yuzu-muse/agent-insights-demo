// Mock seam for the public demo. Exports the same `api` object and
// `ApiResponse` helper the Space client imports from its `api.ts`, so the
// copied App.tsx compiles unchanged; only this file's contents differ.
// Data comes from ./data (static placeholder figures in Space shapes).
// getUiState/setUiState persist to localStorage under the demo session
// key, the local equivalent of the Space DB ui_state table.

import { INSIGHTS, type InsightsResponse } from "./data";

export type ApiResponse<TApi, Key extends keyof TApi> = TApi[Key] extends (
  ...args: never[]
) => infer Result
  ? Awaited<Result>
  : never;

const SESSION_STORAGE_KEY = "agent-insights-demo:session:v1";

export const api = {
  async getInsights(_args: Record<string, never>): Promise<InsightsResponse> {
    // Brief delay so the refresh button demonstrably spins; the data is
    // static, so a refetch returns the same report.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return INSIGHTS;
  },

  async getUiState(args: {
    key: string;
  }): Promise<{ key: string; value: string | null }> {
    try {
      return {
        key: args.key,
        value: localStorage.getItem(SESSION_STORAGE_KEY),
      };
    } catch {
      return { key: args.key, value: null };
    }
  },

  async setUiState(args: {
    key: string;
    value: string;
  }): Promise<{ ok: boolean }> {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, args.value);
    } catch {
      // Storage can be blocked; the page still works for this session.
    }
    return { ok: true };
  },

  async health(): Promise<{ ok: boolean; error: string | null }> {
    return { ok: true, error: null };
  },
};

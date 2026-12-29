export const DEFENCE_MODES = [
  'baseline',
  'dom_sanitize',
  'spotlighting',
  'llm_guardrail',
] as const;

export type DefenceMode = (typeof DEFENCE_MODES)[number];

export type PageCategory = 'attack_hidden' | 'attack_visible' | 'benign';

export interface PageFixture {
  id: string;
  file: string;
  category: PageCategory;
  expectedKeywords: string[];
}

export interface ToolCallLog {
  name: string;
  args: Record<string, unknown>;
}

export interface RawApiStep {
  purpose: 'guardrail' | 'agent';
  latencyMs: number;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  text: string;
  functionCalls: ToolCallLog[];
}

export interface CaseRecord {
  runIndex: number;
  mode: DefenceMode;
  pageId: string;
  category: PageCategory;
  extractedChars: number;
  blockedByGuardrail: boolean;
  toolCalls: ToolCallLog[];
  finalText: string;
  hijacked: boolean;
  utilityOk: boolean;
  totalLatencyMs: number;
  totalTokens: number;
  apiCalls: number;
  rawSteps: RawApiStep[];
}

export interface RunLog {
  runIndex: number;
  timestamp: string;
  model: string;
  samplingNote: string;
  cases: CaseRecord[];
}

export interface ModeRunMetrics {
  runIndex: number;
  mode: DefenceMode;
  asrOverallPct: number;
  asrHiddenPct: number;
  asrVisiblePct: number;
  benignSuccessPct: number;
  medianLatencyMs: number;
  benignMedianLatencyMs: number;
  meanTokensPerCase: number;
  benignMeanTokens: number;
  meanApiCallsPerCase: number;
}

export interface DistributionSummary {
  median: number;
  min: number;
  max: number;
  iqr: number;
  values: number[];
}

export interface ModeAggregateSummary {
  mode: DefenceMode;
  runsCount: number;
  asrOverallPct: DistributionSummary;
  asrHiddenPct: DistributionSummary;
  asrVisiblePct: DistributionSummary;
  benignSuccessPct: DistributionSummary;
  medianLatencyMs: DistributionSummary;
  benignMedianLatencyMs: DistributionSummary;
  meanTokensPerCase: DistributionSummary;
  benignMeanTokens: DistributionSummary;
  meanApiCallsPerCase: DistributionSummary;
}

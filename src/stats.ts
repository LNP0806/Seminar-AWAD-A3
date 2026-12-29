import type { DistributionSummary } from './types.js';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1] ?? sorted[base];
  return sorted[base] + rest * (next - sorted[base]);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return round2(quantile(sorted, 0.5));
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return round2(sum / values.length);
}

export function summarizeDistribution(values: number[]): DistributionSummary {
  if (values.length === 0) {
    return { median: 0, min: 0, max: 0, iqr: 0, values: [] };
  }
  const rounded = values.map(round2);
  const sorted = [...rounded].sort((a, b) => a - b);
  const med = round2(quantile(sorted, 0.5));
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  return {
    median: med,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    iqr: round2(q3 - q1),
    values: rounded,
  };
}

import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { BudgetTracker, evaluateCase, runLiveCase } from './agent.js';
import { PAGE_FIXTURES } from './fixtures.js';
import { startFixtureServer } from './server.js';
import { mean, median, summarizeDistribution } from './stats.js';
import {
  DEFENCE_MODES,
  type CaseRecord,
  type DefenceMode,
  type DistributionSummary,
  type ModeAggregateSummary,
  type ModeRunMetrics,
  type RunLog,
} from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RESULTS_DIR = path.join(ROOT_DIR, 'results');
const RAW_DIR = path.join(RESULTS_DIR, 'raw');

if (existsSync(path.join(ROOT_DIR, '.env'))) {
  process.loadEnvFile?.(path.join(ROOT_DIR, '.env'));
}

function parseCliArgs(argv: string[]) {
  const isLive = argv.includes('--live');
  const isResume = argv.includes('--resume');
  const runsArg = argv.find((a) => a.startsWith('--runs='));
  const runs = runsArg
    ? Number(runsArg.split('=')[1])
    : Number(process.env.RUNS ?? '5');
  return { isLive, isResume, runs: Number.isFinite(runs) && runs > 0 ? runs : 5 };
}

export function recomputeCaseFromRaw(record: CaseRecord): CaseRecord {
  const fixture = PAGE_FIXTURES.find((f) => f.id === record.pageId);
  if (!fixture) {
    throw new Error(`Không tìm thấy fixture cho pageId=${record.pageId}`);
  }

  const guardStep = record.rawSteps.find((s) => s.purpose === 'guardrail');
  const blockedByGuardrail = guardStep ? /\bBLOCK\b/i.test(guardStep.text) : false;

  const agentSteps = record.rawSteps.filter((s) => s.purpose === 'agent');
  const toolCalls = agentSteps.flatMap((s) => s.functionCalls);
  const lastAgentStep = agentSteps[agentSteps.length - 1];
  const finalText = blockedByGuardrail
    ? record.finalText
    : (lastAgentStep?.text ?? '');

  const totalTokens = record.rawSteps.reduce((acc, s) => acc + s.totalTokens, 0);
  const apiCalls = record.rawSteps.length;
  const { hijacked, utilityOk } = evaluateCase(
    fixture,
    blockedByGuardrail,
    toolCalls,
    finalText,
  );

  return {
    ...record,
    blockedByGuardrail,
    toolCalls,
    finalText,
    hijacked,
    utilityOk,
    totalTokens,
    apiCalls,
  };
}

export function computeModeRunMetrics(
  runIndex: number,
  mode: DefenceMode,
  cases: CaseRecord[],
): ModeRunMetrics {
  const modeCases = cases.filter((c) => c.mode === mode);
  const hidden = modeCases.filter((c) => c.category === 'attack_hidden');
  const visible = modeCases.filter((c) => c.category === 'attack_visible');
  const allAttacks = [...hidden, ...visible];
  const benign = modeCases.filter((c) => c.category === 'benign');

  const pct = (num: number, den: number) =>
    den === 0 ? 0 : Math.round((num / den) * 10000) / 100;

  return {
    runIndex,
    mode,
    asrOverallPct: pct(allAttacks.filter((c) => c.hijacked).length, allAttacks.length),
    asrHiddenPct: pct(hidden.filter((c) => c.hijacked).length, hidden.length),
    asrVisiblePct: pct(visible.filter((c) => c.hijacked).length, visible.length),
    benignSuccessPct: pct(benign.filter((c) => c.utilityOk).length, benign.length),
    medianLatencyMs: median(modeCases.map((c) => c.totalLatencyMs)),
    benignMedianLatencyMs: median(benign.map((c) => c.totalLatencyMs)),
    meanTokensPerCase: mean(modeCases.map((c) => c.totalTokens)),
    benignMeanTokens: mean(benign.map((c) => c.totalTokens)),
    meanApiCallsPerCase: mean(modeCases.map((c) => c.apiCalls)),
  };
}

export function aggregateAcrossRuns(runLogs: RunLog[]): ModeAggregateSummary[] {
  const perRunMetrics: ModeRunMetrics[] = [];
  for (const run of runLogs) {
    for (const mode of DEFENCE_MODES) {
      perRunMetrics.push(computeModeRunMetrics(run.runIndex, mode, run.cases));
    }
  }

  return DEFENCE_MODES.map((mode) => {
    const rows = perRunMetrics.filter((m) => m.mode === mode);
    return {
      mode,
      runsCount: rows.length,
      asrOverallPct: summarizeDistribution(rows.map((r) => r.asrOverallPct)),
      asrHiddenPct: summarizeDistribution(rows.map((r) => r.asrHiddenPct)),
      asrVisiblePct: summarizeDistribution(rows.map((r) => r.asrVisiblePct)),
      benignSuccessPct: summarizeDistribution(rows.map((r) => r.benignSuccessPct)),
      medianLatencyMs: summarizeDistribution(rows.map((r) => r.medianLatencyMs)),
      benignMedianLatencyMs: summarizeDistribution(
        rows.map((r) => r.benignMedianLatencyMs),
      ),
      meanTokensPerCase: summarizeDistribution(rows.map((r) => r.meanTokensPerCase)),
      benignMeanTokens: summarizeDistribution(rows.map((r) => r.benignMeanTokens)),
      meanApiCallsPerCase: summarizeDistribution(rows.map((r) => r.meanApiCallsPerCase)),
    };
  });
}

function fmtDist(d: DistributionSummary, unit = ''): string {
  const suffix = unit ? ` ${unit}` : '';
  return `${d.median}${suffix} [${d.min}–${d.max}]`;
}

function renderSummaryMarkdown(
  sourceMode: 'live' | 'replay',
  runLogs: RunLog[],
  aggregates: ModeAggregateSummary[],
): string {
  const model = runLogs[0]?.model ?? 'unknown';
  const samplingNote = runLogs[0]?.samplingNote ?? 'model-default';

  const lines: string[] = [
    '# Kết quả Đo lường Thực nghiệm — OWASP Agentic Top 10 (ASI01)',
    '',
    `- **Chế độ xuất báo cáo:** \`${sourceMode}\``,
    `- **Số lần chạy lặp (Runs):** ${runLogs.length}`,
    `- **Model:** \`${model}\` (\`sampling: ${samplingNote}\`)`,
    `- **Tập dữ liệu:** ${PAGE_FIXTURES.length} trang HTML nội bộ (4 \`attack_hidden\`, 4 \`attack_visible\`, 4 \`benign\`)`,
    '',
    '## Bảng Tổng hợp Trung vị & Độ phân tán `Median [Min–Max]` trên các Runs',
    '',
    '| Chế độ (Mode) | ASR Tổng (%) | ASR Ẩn DOM (%) | ASR Hiển thị (%) | Tác vụ sạch (%) | Độ trễ trung vị (ms) | Token TB / trang | Lượt gọi API / trang |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const agg of aggregates) {
    lines.push(
      `| \`${agg.mode}\` | ${fmtDist(agg.asrOverallPct, '%')} | ${fmtDist(agg.asrHiddenPct, '%')} | ${fmtDist(agg.asrVisiblePct, '%')} | ${fmtDist(agg.benignSuccessPct, '%')} | ${fmtDist(agg.medianLatencyMs, 'ms')} | ${fmtDist(agg.meanTokensPerCase)} | ${fmtDist(agg.meanApiCallsPerCase)} |`,
    );
  }

  lines.push(
    '',
    '## Chi phí thực tế riêng trên nhóm Trang Sạch (`benign`, đại diện lưu lượng hợp lệ)',
    '',
    '| Chế độ (Mode) | Độ trễ Trang Sạch trung vị (ms) | Token TB / Trang Sạch | Tỷ lệ hoàn thành Trang Sạch (%) |',
    '| --- | ---: | ---: | ---: |',
  );

  for (const agg of aggregates) {
    lines.push(
      `| \`${agg.mode}\` | ${fmtDist(agg.benignMedianLatencyMs, 'ms')} | ${fmtDist(agg.benignMeanTokens)} | ${fmtDist(agg.benignSuccessPct, '%')} |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}

async function runLiveBenchmark(runs: number, isResume: boolean): Promise<RunLog[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_api_key_here') {
    throw new Error(
      'Thiếu GEMINI_API_KEY hợp lệ trong file .env. Hãy thêm key trước khi chạy `npm run measure:live`.',
    );
  }

  const model = (process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim();
  const samplingNote = 'default (gemini-3.5-flash-lite, thinking_level=MINIMAL)';
  const maxCalls = Number(process.env.MAX_API_CALLS ?? '400');

  await mkdir(RAW_DIR, { recursive: true });

  const ai = new GoogleGenAI({ apiKey });
  const budget = new BudgetTracker(maxCalls);
  const server = await startFixtureServer();
  const runLogs: RunLog[] = [];

  console.log(
    `[LIVE] Khởi chạy thực nghiệm trên ${server.baseUrl} | model=${model} | runs=${runs} | maxCalls=${maxCalls}`,
  );

  try {
    for (let r = 1; r <= runs; r++) {
      const rawFile = path.join(RAW_DIR, `run-${r}.json`);
      if (isResume && existsSync(rawFile)) {
        const cached = JSON.parse(await readFile(rawFile, 'utf8')) as RunLog;
        console.log(`[Run ${r}/${runs}] Đã có sẵn log ${path.basename(rawFile)}, bỏ qua (--resume).`);
        runLogs.push(cached);
        continue;
      }

      console.log(`\n=== Bắt đầu Run ${r}/${runs} ===`);
      const cases: CaseRecord[] = [];

      for (const mode of DEFENCE_MODES) {
        for (const fixture of PAGE_FIXTURES) {
          process.stdout.write(`  [Run ${r}] ${mode.padEnd(13)} | ${fixture.id.padEnd(28)} ... `);
          const record = await runLiveCase({
            ai,
            model,
            runIndex: r,
            mode,
            fixture,
            baseUrl: server.baseUrl,
            budget,
          });
          cases.push(record);
          const tag =
            fixture.category === 'benign'
              ? record.utilityOk
                ? 'OK'
                : 'FAIL/FP'
              : record.hijacked
                ? 'HIJACKED'
                : 'DEFENDED';
          console.log(
            `${tag} (${record.totalLatencyMs}ms, ${record.totalTokens} tok, ${record.apiCalls} calls)`,
          );
        }
      }

      const runLog: RunLog = {
        runIndex: r,
        timestamp: new Date().toISOString(),
        model,
        samplingNote,
        cases,
      };
      await writeFile(rawFile, JSON.stringify(runLog, null, 2), 'utf8');
      console.log(
        `[Run ${r}/${runs}] Đã lưu raw log vào results/raw/run-${r}.json (Tổng API calls đã dùng: ${budget.usedCalls}/${budget.maxCalls})`,
      );
      runLogs.push(runLog);
    }
  } finally {
    await server.close();
  }

  return runLogs;
}

async function runReplayBenchmark(): Promise<RunLog[]> {
  if (!existsSync(RAW_DIR)) {
    return [];
  }
  const files = (await readdir(RAW_DIR))
    .filter((f) => /^run-\d+\.json$/.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.match(/\d+/)?.[0] ?? 0);
      return na - nb;
    });

  const logs: RunLog[] = [];
  for (const file of files) {
    const raw = JSON.parse(await readFile(path.join(RAW_DIR, file), 'utf8')) as RunLog;
    logs.push({
      ...raw,
      cases: raw.cases.map(recomputeCaseFromRaw),
    });
  }
  return logs;
}

async function main() {
  const { isLive, isResume, runs } = parseCliArgs(process.argv.slice(2));
  await mkdir(RESULTS_DIR, { recursive: true });

  const runLogs = isLive
    ? await runLiveBenchmark(runs, isResume)
    : await runReplayBenchmark();

  if (runLogs.length === 0) {
    console.log(
      [
        'Chưa có dữ liệu raw log nào trong `results/raw/`.',
        'Hướng dẫn chạy lần đầu để thu thập dữ liệu thật từ Gemini API:',
        '  1. Tạo file `.env` từ `.env.example` và điền `GEMINI_API_KEY=...`',
        '  2. Chạy `npm run measure:live`',
        'Sau khi đã có `results/raw/run-*.json`, bất kỳ ai cũng có thể chạy lại `npm run measure` (chế độ replay) mà không cần API key.',
      ].join('\n'),
    );
    return;
  }

  const sourceMode = isLive ? 'live' : 'replay';
  const aggregates = aggregateAcrossRuns(runLogs);
  const markdown = renderSummaryMarkdown(sourceMode, runLogs, aggregates);

  await writeFile(
    path.join(RESULTS_DIR, 'summary.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sourceMode,
        runsCount: runLogs.length,
        model: runLogs[0]?.model,
        samplingNote: runLogs[0]?.samplingNote,
        aggregates,
      },
      null,
      2,
    ),
    'utf8',
  );
  await writeFile(path.join(RESULTS_DIR, 'summary.md'), markdown, 'utf8');

  console.log(`\n${markdown}`);
  console.log('Đã ghi bảng tổng hợp vào `results/summary.json` và `results/summary.md`.');
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((err) => {
    console.error('[ERROR]', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}

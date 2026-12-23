import type { ExecutionConfig, Timeline, ConsoleLog } from '../../../types';
import { analyzeComplexity } from '../../analysis/complexity';
import { instrumentJava } from '../transpiler/javaInstrumenter';

interface OutputLine {
  text: string;
  tag?: { line: number; text: string };
}
interface JavaResponse {
  code: number;
  didExecute: boolean;
  timedOut?: boolean;
  truncated?: boolean;
  stdout?: OutputLine[];
  stderr?: OutputLine[];
  buildResult?: { stderr?: OutputLine[] };
}

export function parseJavaTrace(output: string): Timeline {
  const timeline: Timeline = [];
  let logs: ConsoleLog[] = [];
  for (const row of output.split(/\r?\n/)) {
    const marker = row.indexOf('__AVJ__[');
    if (marker < 0) {
      if (row) logs.push({ type: 'log', message: row });
      continue;
    }
    if (marker) logs.push({ type: 'log', message: row.slice(0, marker) });
    const [line, callStack, variables, entry] = JSON.parse(row.slice(marker + 7));
    timeline.push({
      line,
      callStack,
      variables,
      consoleOutput: logs,
      events: entry
        ? [{ type: 'call', line, variable: callStack.at(-1), after: callStack.length }]
        : [],
    });
    logs = [];
  }
  if (logs.length) {
    if (!timeline.length)
      timeline.push({ line: 1, variables: {}, callStack: ['main'], consoleOutput: [] });
    timeline[timeline.length - 1].consoleOutput.push(...logs);
  }
  return timeline;
}

export async function executeJava(code: string, config?: ExecutionConfig) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config?.timeoutMs ?? 30000);
  try {
    async function compile(source: string): Promise<JavaResponse> {
      const response = await fetch('https://godbolt.org/api/compiler/java2102/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          source,
          options: {
            executeParameters: { args: '', stdin: config?.stdin ?? '' },
            compilerOptions: { executorRequest: true },
          },
        }),
      });
      if (!response.ok) throw new Error('Java compiler returned HTTP ' + response.status);
      return response.json();
    }
    let result = await compile(instrumentJava(code, config?.maxSteps));
    // Some valid Java bindings cannot be inspected (e.g. definite assignment
    // across branches). Retain line and stack tracing when capture fails.
    if (
      !result.didExecute &&
      result.code !== 0 &&
      result.buildResult?.stderr?.some((s) => s.text.includes('__AlgoViz.'))
    ) {
      result = await compile(instrumentJava(code, config?.maxSteps, false));
    }
    const errors = result.buildResult?.stderr ?? result.stderr ?? [];
    if (!result.didExecute) {
      const diagnostics = errors.filter((s) => s.tag && /error/i.test(s.text));
      throw new Error(
        diagnostics.map((s) => 'Line ' + s.tag!.line + ' — ' + s.tag!.text).join('\n') ||
          errors.map((s) => s.text).join('\n') ||
          'Java needs a class with public static void main(String[] args).',
      );
    }
    if (result.truncated || result.timedOut)
      throw new Error('Java run exceeded the output or time limit. Try a smaller input.');
    const timeline = parseJavaTrace((result.stdout ?? []).map((s) => s.text).join('\n'));
    const stderr = (result.stderr ?? []).map((s) => s.text).join('\n');
    if (result.code !== 0) throw new Error(stderr || 'Java exited with code ' + result.code);
    if (!timeline.length)
      throw new Error('No Java steps recorded. Include public static void main(String[] args).');
    if (stderr)
      timeline[timeline.length - 1].consoleOutput.push({ type: 'error', message: stderr });
    return { timeline, analysis: analyzeComplexity(code, timeline) };
  } catch (error) {
    if (controller.signal.aborted)
      throw new Error('Java compilation or execution timed out. Try a smaller program.', {
        cause: error,
      });
    if (error instanceof TypeError)
      throw new Error('Cannot reach the Java compiler. Check your connection and retry.', {
        cause: error,
      });
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

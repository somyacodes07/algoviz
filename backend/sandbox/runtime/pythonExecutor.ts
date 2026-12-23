import type { ExecutionConfig, Timeline } from '../../../types';
import { analyzeComplexity, type ComplexityHints } from '../../analysis/complexity';

export async function executePython(code: string, config?: ExecutionConfig) {
  let hints: ComplexityHints | undefined;
  const timeline = await new Promise<Timeline>((resolve, reject) => {
    const worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
    let timer = setTimeout(() => finish('Python took too long to load. Check your connection.'), 30000);
    function finish(error?: string, steps?: Timeline) {
      clearTimeout(timer);
      worker.terminate();
      if (error || !steps?.length) reject(new Error(error || 'No Python statements to run.'));
      else resolve(steps);
    }
    worker.onerror = e => finish(e.message || 'Python could not start in this browser.');
    worker.onmessage = ({data}) => {
      if (data.ready) {
        clearTimeout(timer);
        timer = setTimeout(() => finish('Python timed out. Check for an infinite loop.'), config?.timeoutMs ?? 5000);
      } else {
        hints = data.hints;
        finish(data.error, data.timeline);
      }
    };
    worker.postMessage({ code, stdin: config?.stdin ?? '', limit: config?.maxSteps ?? 2000 });
  });
  return { timeline, analysis: analyzeComplexity(code, timeline, hints) };
}

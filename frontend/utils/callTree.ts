import type { Timeline } from '../../types';

export interface Invocation {
  name: string;
  start: number;
  end: number;
  depth: number;
  parent: number;
  detail: string;
  line: number;
  children: number[];
}

// Keep identical sibling calls separate, even when no caller snapshot occurs
// between two operands of the same expression (fib(n-1) + fib(n-2)).
export function buildCallTree(timeline: Timeline) {
  const calls: Invocation[] = [];
  const path: number[] = [];
  const active: number[] = [];
  timeline.forEach((step, index) => {
    const stack = step.callStack ?? [];
    let keep = 0;
    while (keep < path.length && keep < stack.length && calls[path[keep]].name === stack[keep])
      keep++;
    for (const event of step.events ?? []) {
      if (event.type === 'call' && typeof event.after === 'number' && event.after > 0)
        keep = Math.min(keep, event.after - 1);
    }
    while (path.length > keep) calls[path.pop()!].end = index - 1;
    for (let depth = keep; depth < stack.length; depth++) {
      const parent = path.at(-1) ?? -1;
      const id = calls.length;
      const detail =
        depth === stack.length - 1
          ? Object.entries(step.variables)
              .filter(
                ([, value]) =>
                  typeof value === 'number' ||
                  (typeof value === 'string' && value !== '[Function]') ||
                  typeof value === 'boolean',
              )
              // Parameters and locals are usually added after outer bindings.
              .filter(([key]) => key !== 'this' && key !== 'args')
              .slice(-2)
              .map(([key, value]) => key + '=' + String(value).slice(0, 24))
              .join(', ')
          : '';
      if (parent >= 0) calls[parent].children.push(id);
      calls.push({
        name: stack[depth],
        start: index,
        end: timeline.length - 1,
        depth,
        parent,
        line: step.line,
        detail,
        children: [],
      });
      path.push(id);
    }
    active.push(path.at(-1) ?? -1);
  });
  return { calls, active };
}

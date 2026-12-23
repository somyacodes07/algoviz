import { analyzeComplexity, type ComplexityHints } from '../backend/analysis/complexity';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPyodide } from 'pyodide';
import { PYTHON_TEMPLATES } from '../frontend/templates/pythonTemplates';
import { inputLine } from '../frontend/utils/programInput';
import type { Timeline } from '../types';

const runtime = await loadPyodide();
const tracer = readFileSync(new URL('../backend/sandbox/runtime/pythonTrace.py', import.meta.url), 'utf8');
function trace(source: string, limit = 2000): { hints?: ComplexityHints; timeline?: Timeline; error?: string } {
  runtime.globals.set('_source', source);
  runtime.globals.set('_stdin', '11 4 2\n');
  runtime.globals.set('_limit', limit);
  return JSON.parse(runtime.runPython(tracer));
}

const expected = [
  '[1, 2, 3, 5, 8]', '[2, 4, 11]', '8', '4', "{'red': 2, 'blue': 1, 'green': 1}",
  '10', '0\n1\n2\n3', '3', '1\n2\n3', 'nohtyP', '1\n3\n5\n8', '15',
  '[1, 2]', '[1, 2, 2, 4, 7]', '[1, 2, 2, 5, 7]', 'True\nFalse', 'baec', '6', '2', '3',
  '[0, 2, 1, 4]', '[0, 1, 2, 3]', '[[2, 2, 0], [2, 0, 0], [0, 0, 1]]',
  '[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]',
  '[2, 3, 5, 7, 11, 13, 17, 19]', '21', 'True', '11\n9',
];
assert.equal(PYTHON_TEMPLATES.length, expected.length);
for (const [index, { name, code }] of PYTHON_TEMPLATES.entries()) {
  const { timeline, error, hints } = trace(code);
  assert.ok(timeline?.length, name + ' ' + error);
  assert.ok(timeline.every(step => step.line > 0 && step.line <= code.split('\n').length), name);
  assert.equal(timeline.flatMap(step => step.consoleOutput.map(log => log.message)).join('\n'), expected[index], name);
  assert.equal(Boolean(inputLine(code, 'python')), name === 'Read and Sort', name);
  const estimate = analyzeComplexity(code, timeline, hints).estimate.notation;
  if (name === 'Bubble Sort') assert.equal(estimate, 'O(n^2)');
  if (name === 'Binary Search') assert.equal(estimate, 'O(log n)');
  if (name === 'Fibonacci') assert.equal(estimate, 'O(2^n)');
  if (name === 'Fibonacci') assert.ok(timeline.some(step => step.callStack.length >= 5));
  if (name === 'Bubble Sort') assert.deepEqual(timeline.at(-1)?.variables.nums, [1, 2, 3, 5, 8]);
}
assert.match(trace('x = 1\nprint(x / 0)').error!, /Line 2 .*ZeroDivisionError/);
assert.match(trace('if True').error!, /SyntaxError/);
assert.match(trace('for i in range(100):\n    x = i', 4).error!, /Trace limit/);
console.log(`Verified ${expected.length} Python templates, diagnostics and trace limits.`);

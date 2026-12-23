import { buildCallTree } from '../frontend/utils/callTree';
import { processTimelineDiffEngine } from '../frontend/utils/timelineStateEngine';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { instrumentJava } from '../backend/sandbox/transpiler/javaInstrumenter';
import { parseJavaTrace } from '../backend/sandbox/runtime/javaExecutor';
import { JAVA_TEMPLATES } from '../frontend/templates/javaTemplates';

const dir = mkdtempSync(join(tmpdir(), 'algoviz-java-'));
const expected = [
  '[1, 2, 3, 5, 8]',
  '4',
  '8',
  '{red=2, blue=1, green=1}',
  '[[1, 4], [2, 5], [3, 6]]',
  '3',
  '1\n2\n3',
  '0\n1\n2\n3',
  'avaJ',
  '[2, 4, 11]',
  '[4, 16]',
  '1\n3\n7\n8',
  '[1, 2]',
  '[1, 2, 2, 4, 7]',
  'true',
  '2',
  '6',
  '11\n9',
  '21',
  '[0, 1, 2, 3]',
];

function run(source: string, main = 'Main') {
  writeFileSync(join(dir, 'example.java'), instrumentJava(source));
  execFileSync('javac', ['--release', '21', 'example.java'], { cwd: dir, timeout: 15000 });
  const output = execFileSync('java', ['-cp', dir, main], {
    input: '11 4 2\n',
    encoding: 'utf8',
    timeout: 5000,
  });
  const steps = parseJavaTrace(output);
  assert.ok(
    steps.length && steps.every((step) => step.line > 0 && step.line <= source.split('\n').length),
  );
  return steps;
}

try {
  assert.equal(JAVA_TEMPLATES.length, expected.length);
  for (const [i, template] of JAVA_TEMPLATES.entries()) {
    const steps = run(template.code);
    assert.equal(
      steps.flatMap((s) => s.consoleOutput.map((log) => log.message)).join('\n'),
      expected[i],
      template.name,
    );
    if (template.name === 'Bubble Sort') {
      const trace = processTimelineDiffEngine(steps).steps;
      assert.ok(
        trace.some((s) =>
          s.events?.some((e) => e.type === 'swap' && e.indices?.join(',') === '0,1'),
        ),
      );
      assert.deepEqual(steps.at(-1)?.variables.nums, [1, 2, 3, 5, 8]);
    }
    if (template.name === 'Fibonacci') {
      const tree = buildCallTree(processTimelineDiffEngine(steps).steps);
      assert.equal(tree.calls.filter((c) => c.name === 'fib').length, 25);
      assert.equal(tree.calls[1].children.length, 2);
      assert.ok(steps.some((s) => s.callStack.length >= 5 && s.variables.n === 1));
    }
    if (template.name === 'Reverse Linked List')
      assert.equal(steps.at(-1)?.variables.prev.next.next.val, 1);
  }
  const custom = run(
    `package lesson;
public class Demo {
    record Point(int x, int y) {}
    public static void main(String[] args) {
        Point p = new Point(1, 2);
        String text = "Hi \\"Java\\"";
        try { throw new IllegalArgumentException(); }
        catch (Exception e) { System.out.print(text); }
    }
}`,
    'Demo',
  );
  assert.deepEqual(custom.at(-1)?.variables.p, { x: 1, y: 2 });
  assert.equal(custom.at(-1)?.consoleOutput[0].message, 'Hi "Java"');
  const branches = run(
    `class Branches {
    public static void main(String... args) {
      int x;
      x = 2;
      switch (x) {
        case 2 -> x++;
        default -> x--;
      }
      System.out.println(x);
    }
  }`,
    'Branches',
  );
  assert.ok(branches.some((s) => s.line === 6 && s.variables.x === 3));
  console.log(`Passed ${JAVA_TEMPLATES.length} Java templates and custom class checks`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

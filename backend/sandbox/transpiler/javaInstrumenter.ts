import { parser } from '@lezer/java';
import type { SyntaxNode } from '@lezer/common';
import { javaTrace } from './javaTrace';

function children(node: SyntaxNode) {
  const nodes: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) nodes.push(child);
  return nodes;
}

// Compiler Explorer compiles example.java. Preserve line numbers while allowing
// arbitrary public class names and normal package declarations in pasted files.
export function instrumentJava(source: string, maxSteps = 2000, capture = true) {
  const root = parser.parse(source).topNode;
  const text = (n: SyntaxNode) => source.slice(n.from, n.to);
  const edits = new Map<number, string[]>();
  const insert = (at: number, value: string) => {
    const parts = edits.get(at) ?? [];
    parts.push(value);
    edits.set(at, parts);
  };
  const chars = source.split('');
  const erase = (n: SyntaxNode) => {
    for (let i = n.from; i < n.to; i++) if (!/\s/.test(chars[i])) chars[i] = ' ';
  };
  for (const node of children(root)) {
    if (node.name === 'PackageDeclaration') erase(node);
    const modifier = node.getChild('Modifiers')?.getChild('public');
    if (modifier) erase(modifier);
  }

  const declarations = (node: SyntaxNode) =>
    node
      .getChildren('VariableDeclarator')
      .filter((v) => v.getChild('AssignOp'))
      .map((v) => v.getChild('Definition'))
      .filter(Boolean)
      .map((n) => text(n!));
  const probe = (names: string[], entry = false) => {
    const args = capture
      ? [...new Set(names)].map((name) => ',"' + name + '",(Object)' + name).join('')
      : '';
    return '__AlgoViz.step(' + (entry ? '1' : '0') + args + ');';
  };

  // Only read definitely initialized bindings. Never evaluate a user expression twice.
  function walk(node: SyntaxNode, scope: string[], main = false) {
    if (node.name === 'Block' || node.name === 'ConstructorBody') {
      const local = [...scope];
      const statements = children(node).filter(
        (n) => !['{', '}', 'LineComment', 'BlockComment'].includes(n.name),
      );
      if (
        statements[0]?.name !== 'ExplicitConstructorInvocation' &&
        !(main && statements[0]?.name === 'LocalVariableDeclaration')
      )
        insert(
          node.from + 1,
          probe(
            local,
            node.parent?.name === 'MethodDeclaration' || node.name === 'ConstructorBody',
          ),
        );
      for (const stmt of statements) {
        if (stmt.name === 'LocalVariableDeclaration') local.push(...declarations(stmt));
        // A declaration without an initializer becomes readable after a simple assignment.
        const lhs = stmt.getChild('AssignmentExpression')?.firstChild;
        if (lhs?.name === 'Identifier' && !local.includes(text(lhs))) local.push(text(lhs));
        if (/^(Return|Throw|Break|Continue|Yield)Statement$/.test(stmt.name))
          insert(stmt.from, probe(local));
        walk(stmt, local);
        if (
          [
            'LocalVariableDeclaration',
            'ExpressionStatement',
            'ExplicitConstructorInvocation',
          ].includes(stmt.name)
        )
          insert(stmt.to, probe(local, stmt.name === 'ExplicitConstructorInvocation'));
      }
      return;
    }
    if (node.name === 'ForStatement' || node.name === 'EnhancedForStatement') {
      const spec = node.getChild('ForSpec');
      const decl = spec?.getChild('LocalVariableDeclaration');
      const item = spec?.getChild('Definition');
      scope = scope.concat(decl ? declarations(decl) : item ? [text(item)] : []);
    }
    if (node.name === 'CatchClause') {
      const param = node.getChild('CatchFormalParameter')?.getChild('Definition');
      if (param) scope = scope.concat(text(param));
    }
    for (const child of children(node)) {
      if (['Block', 'CatchClause', 'Finally', 'SwitchBlock', 'SwitchRule'].includes(child.name))
        walk(child, scope);
      else if (child.name.endsWith('Statement') && node.name !== 'LabeledStatement') {
        // Keep a single-statement branch (including a dangling else) together.
        insert(child.from, '{' + probe(scope));
        walk(child, scope);
        insert(child.to, (child.name === 'ExpressionStatement' ? probe(scope) : '') + '}');
      }
    }
  }
  function visit(node: SyntaxNode) {
    if (node.name === 'MethodDeclaration' || node.name === 'ConstructorDeclaration') {
      const body = node.getChild('Block') ?? node.getChild('ConstructorBody');
      if (!body) return;
      const formal = node.getChild('FormalParameters');
      const params = formal
        ? children(formal).filter((p) => ['FormalParameter', 'SpreadParameter'].includes(p.name))
        : [];
      const ids = params.map(
        (p) => p.getChild('Definition') ?? p.getChild('VariableDeclarator')?.getChild('Definition'),
      );
      const names = ids.filter(Boolean).map((p) => text(p!));
      const isStatic = node.getChild('Modifiers')?.getChild('static');
      const method = node.getChild('Definition');
      const main = !!isStatic && !!method && text(method) === 'main';
      // The hosted launcher supplies its own "-cp /app". Keep it out of user
      // calculations and diagrams while preserving explicitly passed arrays.
      const param = ids[0];
      if (
        main &&
        param &&
        params.length === 1 &&
        /\bString\b/.test(text(params[0])) &&
        /\[|\.\.\./.test(text(params[0]))
      ) {
        const id = text(param);
        erase(param);
        insert(param.from, '__avLauncherArgs');
        insert(body.from + 1, 'String[] ' + id + '=__AlgoViz.arguments(__avLauncherArgs);');
        if (!text(body).includes(id)) names.shift();
      }
      const fields = node.parent?.getChildren('FieldDeclaration') ?? [];
      for (const field of fields) {
        if (!field.getChild('Modifiers')?.getChild('static')) continue;
        for (const v of field.getChildren('VariableDeclarator')) {
          const id = v.getChild('Definition');
          if (id && !names.includes(text(id))) names.push(text(id));
        }
      }
      if (!isStatic && node.name === 'MethodDeclaration') names.push('this');
      walk(body, names, main);
      return;
    }
    for (const child of children(node)) visit(child);
  }
  visit(root);
  for (const [offset, parts] of edits) chars[offset] = parts.join('') + (chars[offset] ?? '');
  return chars.join('') + '\n' + javaTrace(Math.min(5000, Math.max(1, Math.trunc(maxSteps))));
}

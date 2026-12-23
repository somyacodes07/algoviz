"""Trace a single user script. Executed in a disposable Pyodide worker."""
import ast
import contextlib
import io
import json
import math
import sys
import types
from collections import deque


def complexity_hints(tree):
    depth = 0
    sort = branching = halves = False
    stack = [(tree, 0)]
    while stack:
        node, level = stack.pop()
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            level = 0
            # Count sibling recursive calls on decreasing scalar arguments.
            for statement in node.body:
                if isinstance(statement, ast.Return):
                    calls = [c for c in ast.walk(statement) if isinstance(c, ast.Call)
                             and isinstance(c.func, ast.Name) and c.func.id == node.name
                             and c.args and isinstance(c.args[0], ast.BinOp)
                             and isinstance(c.args[0].op, ast.Sub)]
                    branching |= len(calls) > 1
        if isinstance(node, (ast.For, ast.While, ast.AsyncFor)):
            level += 1
            if isinstance(node, ast.While):
                halves |= any(isinstance(n, ast.BinOp) and isinstance(n.op, ast.FloorDiv)
                              and isinstance(n.right, ast.Constant) and n.right.value == 2
                              for n in ast.walk(node))
        if isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            level += len(node.generators)
        depth = max(depth, level)
        if isinstance(node, ast.Call):
            sort |= (isinstance(node.func, ast.Name) and node.func.id == 'sorted'
                     or isinstance(node.func, ast.Attribute) and node.func.attr == 'sort')
        stack.extend((child, level) for child in ast.iter_child_nodes(node))
    return dict(maxLoopDepth=depth, hasArraySort=sort, hasBranchingRecursion=branching,
                hasLogarithmicLoop=halves and depth == 1)


def run_script(source, stdin, limit):
    steps, frames, pending = [], [], {}
    output, errors = io.StringIO(), io.StringIO()
    size = 0
    last_line = 1

    def snapshot(value, path, budget):
        budget[0] -= 1
        if budget[0] < 0 or len(path) >= 9:
            return '…'
        if value is None or isinstance(value, bool):
            return value
        if isinstance(value, int):
            return value if abs(value) < 2**53 else str(value)[:256]
        if isinstance(value, float):
            return value if math.isfinite(value) else str(value)
        if isinstance(value, str):
            return value[:512]
        if id(value) in path:
            return '[Circular]'
        path = path | {id(value)}
        if isinstance(value, (list, tuple, set, frozenset, deque)):
            result = []
            for item in value:
                if budget[0] <= 0:
                    result.append('…')
                    break
                result.append(snapshot(item, path, budget))
            return result
        fields = value if isinstance(value, dict) else getattr(value, '__dict__', None)
        if isinstance(fields, dict):
            result = {}
            for key, item in fields.items():
                if budget[0] <= 0:
                    break
                result[str(key)[:100]] = snapshot(item, path, budget)
            return result
        return '<' + type(value).__name__ + '>'

    def emit(frame, line, entry=False):
        nonlocal size
        if len(steps) >= limit or size > 4_000_000:
            raise RuntimeError('Trace limit reached. Try a smaller input.')
        values = {}
        budget = [1024]
        for name, value in frame.f_locals.items():
            if name.startswith('__') or isinstance(value, (types.ModuleType, types.FunctionType, type)):
                continue
            if budget[0] <= 0:
                break
            try:
                values[name] = snapshot(value, set(), budget)
            except Exception:
                values[name] = '<' + type(value).__name__ + '>'
        logs = []
        for stream, kind in ((output, 'log'), (errors, 'error')):
            if stream.tell() > 100000:
                raise RuntimeError('Too much console output.')
            logs.extend(dict(type=kind, message=text) for text in stream.getvalue().splitlines())
            stream.seek(0)
            stream.truncate()
        events = [dict(type='call', line=line, variable=frames[-1], after=len(frames))] if entry else []
        step = dict(line=line, variables=values, callStack=frames.copy(), consoleOutput=logs, events=events)
        size += len(json.dumps(step))
        steps.append(step)

    def trace(frame, event, arg):
        nonlocal last_line
        if frame.f_code.co_filename != 'main.py':
            return None
        if event == 'call':
            name = frame.f_code.co_name
            frames.append('main' if name == '<module>' else name)
            if len(frames) > 1:
                emit(frame, frame.f_lineno, True)
        elif event in ('line', 'return'):
            previous = pending.pop(frame, None)
            if previous is not None:
                emit(frame, previous)
            if event == 'line':
                last_line = frame.f_lineno
                pending[frame] = last_line
            else:
                frames.pop()
        return trace

    original = sys.stdin
    try:
        tree = ast.parse(source, 'main.py')
        program = compile(tree, 'main.py', 'exec')
        hints = complexity_hints(tree)
        sys.stdin = io.StringIO(stdin)
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(errors):
            sys.settrace(trace)
            try:
                exec(program, {'__name__': '__main__', '__file__': 'main.py'})
            finally:
                sys.settrace(None)
    except BaseException as exc:
        tb = exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == 'main.py':
                last_line = tb.tb_lineno
            tb = tb.tb_next
        last_line = getattr(exc, 'lineno', None) or last_line
        message = getattr(exc, 'msg', None) or str(exc)
        return json.dumps({'error': f'Line {last_line} — {type(exc).__name__}: {message}'})
    finally:
        sys.stdin = original
    return json.dumps({'timeline': steps, 'hints': hints})


run_script(_source, _stdin, _limit)

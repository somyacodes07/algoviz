"""Trace a single user script. Executed in a disposable Pyodide worker."""
import contextlib
import io
import json
import math
import sys
import types
from collections import deque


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
        program = compile(source, 'main.py', 'exec')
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
    return json.dumps({'timeline': steps})


run_script(_source, _stdin, _limit)

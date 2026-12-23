import tracer from './pythonTrace.py?raw';

self.onmessage = async ({ data }) => {
  try {
    const indexURL = new URL('/python-runtime/', self.location.origin).href;
    const runtime = indexURL + 'pyodide.mjs';
    const { loadPyodide } = await import(/* @vite-ignore */ runtime);
    const py = await loadPyodide({ indexURL });
    self.postMessage({ ready: true });
    py.globals.set('_source', data.code);
    py.globals.set('_stdin', data.stdin);
    py.globals.set('_limit', data.limit);
    self.postMessage(JSON.parse(py.runPython(tracer)));
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Could not start Python.' });
  }
};

import React, { useEffect, useRef } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';

interface CodeEditorProps {
  code: string;
  language?: string;
  onChange: (value: string | undefined) => void;
  currentLine?: number;
  readOnly?: boolean;
  isError?: boolean;
  diagnostic?: string | null;
  theme?: 'light' | 'dark';
  themeColor?: 'saffron' | 'blue' | 'crimson' | 'emerald';
  breakpoints?: Set<number>;
  onToggleBreakpoint?: (line: number) => void;
}

const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  language = 'javascript',
  onChange,
  currentLine,
  readOnly = false,
  isError, diagnostic,
  theme = 'light',
  themeColor = 'saffron',
  breakpoints,
  onToggleBreakpoint,
}) => {
  const [monaco, setMonaco] = React.useState<Monaco | null>(null);
  const editorRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);
  const breakpointDecorationsRef = useRef<string[]>([]);

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    setMonaco(monaco);
    editorRef.current = editor;

    // Listen for gutter clicks to toggle breakpoints
    editor.onMouseDown((e: any) => {
      if (e.target?.type === 2 || e.target?.type === 3 || e.target?.type === 4) {
        // Types 2, 3, 4 = gutter margin, line numbers, glyph margin
        const line = e.target.position?.lineNumber;
        if (line && onToggleBreakpoint) {
          onToggleBreakpoint(line);
        }
      }
    });
    // Bind Cmd+Enter / Ctrl+Enter shortcut inside Monaco
    if (monaco) {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        const runBtn = document.querySelector('button[title*="Run Code"]') as HTMLButtonElement;
        if (runBtn) runBtn.click();
      });
    }
  };

  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!model || !monaco) return;
    if (diagnostic && currentLine) {
      monaco.editor.setModelMarkers(model, 'algoviz', [{
        severity: monaco.MarkerSeverity.Error, message: diagnostic,
        startLineNumber: currentLine, endLineNumber: currentLine,
        startColumn: 1, endColumn: model.getLineMaxColumn(currentLine),
      }]);
      editor.revealLineInCenterIfOutsideViewport(currentLine);
    }
    return () => { if (!model.isDisposed()) monaco.editor.setModelMarkers(model, 'algoviz', []); };
  }, [diagnostic, currentLine, monaco]);

  // Line highlight decorations
  useEffect(() => {
    if (!editorRef.current || !monaco || !editorRef.current.getModel()) return;

    if (!currentLine) {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
      return;
    }

    const lineToHighlight = currentLine;

    let className = '';
    let glyphClass = '';

    if (isError) {
      className = theme === 'dark' ? 'editor-line-error-dark' : 'editor-line-error-light';
      glyphClass = 'bg-red-500 w-2';
    } else {
      if (themeColor === 'saffron') {
        className =
          theme === 'dark' ? 'editor-line-active-saffron-dark' : 'editor-line-active-saffron-light';
        glyphClass = 'editor-glyph-saffron';
      } else {
        className =
          theme === 'dark' ? 'editor-line-active-blue-dark' : 'editor-line-active-blue-light';
        glyphClass = 'editor-glyph-blue';
      }
    }

    try {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, [
        {
          range: new monaco.Range(lineToHighlight, 1, lineToHighlight, 1),
          options: {
            isWholeLine: true,
            className: className,
            glyphMarginClassName: glyphClass,
          },
        },
      ]);

      editorRef.current.revealLineInCenterIfOutsideViewport(lineToHighlight);
    } catch (e) {
      console.warn('Monaco Editor error:', e);
    }
  }, [currentLine, monaco, isError, theme, themeColor]);

  // Breakpoint decorations
  useEffect(() => {
    if (!editorRef.current || !monaco || !editorRef.current.getModel()) return;

    const bpDecorations = (Array.from(breakpoints || []) as number[]).map((line: number) => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        isWholeLine: false,
        glyphMarginClassName: 'breakpoint-glyph',
        stickiness: 1, // AlwaysGrowsWhenTypingAtEdges
      },
    }));

    breakpointDecorationsRef.current = editorRef.current.deltaDecorations(
      breakpointDecorationsRef.current,
      bpDecorations,
    );
  }, [breakpoints, monaco]);

  // Define Custom IDE Themes before the editor mounts to prevent light theme flash
  const handleEditorWillMount = (monaco: any) => {
    // Light Theme
    monaco.editor.defineTheme('algoviz-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#ffffff',
        'editor.lineHighlightBackground': '#f1f5f9',
        'editorLineNumber.foreground': '#94a3b8',
        'editorGutter.background': '#ffffff',
      },
    });

    // Dark Saffron Theme
    monaco.editor.defineTheme('algoviz-dark-saffron', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#221c14',
        'editor.lineHighlightBackground': '#2c241a',
        'editorLineNumber.foreground': '#78716c',
        'editorGutter.background': '#221c14',
      },
    });

    // Dark Blue Theme
    monaco.editor.defineTheme('algoviz-dark-blue', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#141c30',
        'editor.lineHighlightBackground': '#1a253e',
        'editorLineNumber.foreground': '#475569',
        'editorGutter.background': '#141c30',
      },
    });
    monaco.editor.defineTheme('algoviz-dark-crimson', {
      base: 'vs-dark', inherit: true, rules: [],
      colors: {
        'editor.background': '#25191e',
        'editorGutter.background': '#25191e',
        'editor.lineHighlightBackground': '#38202b',
        'editorLineNumber.foreground': '#ab8793',
      },
    });
    monaco.editor.defineTheme('algoviz-dark-emerald', {
      base: 'vs-dark', inherit: true, rules: [],
      colors: {
        'editor.background': '#10251f',
        'editorGutter.background': '#10251f',
        'editor.lineHighlightBackground': '#163e33',
        'editorLineNumber.foreground': '#85b5a6',
      },
    });
  };

  // Map our language IDs to Monaco's
  const monacoLanguage = language === 'c++' ? 'cpp' : language;
  const activeTheme = theme === 'light' ? 'algoviz-light' : `algoviz-dark-${themeColor}`;

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        language={monacoLanguage}
        theme={activeTheme}
        value={code}
        onChange={onChange}
        beforeMount={handleEditorWillMount}
        onMount={handleEditorDidMount}
        options={{
          minimap: { enabled: false },
          lineNumbersMinChars: 2,
          lineDecorationsWidth: 7,
          scrollbar: { verticalScrollbarSize: 7, horizontalScrollbarSize: 7 },
          fontSize: 14,
          fontFamily: 'JetBrains Mono',
          lineHeight: 24,
          padding: { top: 16 },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          renderLineHighlight: 'all',
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          overviewRulerBorder: false,
          readOnly: readOnly,
          glyphMargin: true,
        }}
      />
    </div>
  );
};

export default CodeEditor;

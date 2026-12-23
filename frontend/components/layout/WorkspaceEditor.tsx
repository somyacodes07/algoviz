import type { Accent } from '../../languages';
import React, { useState } from 'react';
import { Code, BookOpen, Check, Link2, Play, Loader2, StickyNote, X, Pencil } from 'lucide-react';
import CodeEditor from '../CodeEditor';
import { ThemeColor } from '../../theme/theme';
import { motion, AnimatePresence } from 'framer-motion';

interface WorkspaceEditorProps {
  language: string;
  accent: Accent;
  hasInput: boolean;
  needsInput: boolean;
  onInput: () => void;
  theme: 'dark' | 'light';
  themeColor: ThemeColor;
  code: string;
  executionError?: string | null;
  errorLine?: number;
  cppCompiler: 'api' | 'wasm';
  onClearError: () => void;
  isPlaying: boolean;
  isExecuting?: boolean;
  currentStepLine: number;
  breakpoints: Set<number>;
  linkCopied: boolean;
  onCodeChange: (newCode: string | undefined) => void;
  onRun: () => Promise<boolean>;
  onShare: () => void;
  onOpenTemplates: () => void;
  onToggleBreakpoint: (line: number) => void;
  // Annotation props (optional)
  annotationMode?: boolean;
  currentAnnotation?: string;
  currentStepIndex?: number;
  onSaveAnnotation?: (stepIndex: number, text: string) => void;
}

const WorkspaceEditor: React.FC<WorkspaceEditorProps> = ({
  language, accent, hasInput, needsInput, onInput,
  theme,
  themeColor,
  code,
  executionError, errorLine, cppCompiler, onClearError,
  isPlaying,
  isExecuting,
  currentStepLine,
  breakpoints,
  linkCopied,
  onCodeChange,
  onRun,
  onShare,
  onOpenTemplates,
  onToggleBreakpoint,
  annotationMode,
  currentAnnotation,
  currentStepIndex = 0,
  onSaveAnnotation,
}) => {
  const diagnostic = executionError?.match(/(?:line\s+|(?:<source>|[\w.-]+\.(?:cpp|java|cc))[:(]|\()(\d+)(?=[:)\s])/i);
  const line = Number(diagnostic?.[1] ?? errorLine);
  const validLine = executionError && line > 0 && line <= code.split('\n').length ? line : undefined;
  const remote = language === 'java' || language === 'c++';
  const [editingNote, setEditingNote] = useState(false);
  const [noteText, setNoteText] = useState('');

  const isSaffron = themeColor === 'saffron';
  const iconTextClass = isSaffron ? 'text-saffron-500' : 'text-blue-500';
  const toolbarBtnClass =
    'flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[var(--dark-surface)] border-[2px] border-slate-900 dark:border-[var(--dark-border)] shadow-[2px_2px_0_rgba(15,23,42,1)] dark:shadow-[2px_2px_0_var(--dark-shadow)] transition-all hover:bg-white dark:hover:bg-[var(--dark-surface-3)] active:translate-y-[2px] active:shadow-none';

  const showAnnotationBar = annotationMode || !!currentAnnotation;

  const handleStartEdit = () => {
    setNoteText(currentAnnotation || '');
    setEditingNote(true);
  };

  const handleSaveNote = () => {
    onSaveAnnotation?.(currentStepIndex, noteText);
    setEditingNote(false);
  };

  const handleCancelNote = () => {
    setNoteText(currentAnnotation || '');
    setEditingNote(false);
  };

  return (
    <div
      className="source-pane flex flex-col h-full w-full min-h-0 bg-white dark:bg-[var(--dark-surface-2)] border-[2px] border-slate-900 dark:border-[var(--dark-border)] shadow-[4px_4px_0_#0f172a] dark:shadow-[3px_3px_0_var(--dark-shadow)] transition-all duration-200 ease-out overflow-hidden"
    >
      {/* Toolbar */}
      <div className="source-toolbar flex justify-between items-center px-3 sm:px-4 py-2 sm:py-3 gap-2 border-b-[2px] border-slate-900 dark:border-[var(--dark-border)] bg-slate-50 dark:bg-[var(--dark-surface)]">
        <div className="flex items-center gap-3">
          <span className="source-label text-slate-800 dark:text-slate-200 text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Code size={16} className={iconTextClass} />
            Source Code
          </span>
          <div className="relative ml-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenTemplates();
              }}
              className={toolbarBtnClass}
              title="Open Template Palette (Cmd+K)"
            >
              <BookOpen size={12} />
              Templates
              <span className="ml-1 border-[2px] border-slate-300 dark:border-[var(--dark-border-dim)] bg-white dark:bg-[var(--dark-surface-2)] px-1 text-[9px] leading-4 text-slate-500 dark:text-slate-400">
                ⌘K
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onShare}
            className={`${toolbarBtnClass} ${
              linkCopied
                ? 'border-green-300 bg-green-100 text-green-700 shadow-[2px_2px_0_#bbf7d0] dark:border-green-700 dark:bg-green-950/30 dark:text-green-400 dark:shadow-[2px_2px_0_rgba(20,83,45,0.5)]'
                : ''
            }`}
            title="Copy shareable link"
          >
            {linkCopied ? <Check size={14} /> : <Link2 size={14} />}
            <span className="share-label">{linkCopied ? 'Copied' : 'Share'}</span>
          </button>

          <button
            onClick={() => void onRun()}
            disabled={isExecuting}
            title="Run Code (Cmd/Ctrl + Enter)"
            className={`theme-accent-button flex items-center justify-center gap-2 border-[2px] border-slate-900 dark:border-[var(--dark-border)] px-6 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] shadow-[2px_2px_0_rgba(15,23,42,1)] dark:shadow-[2px_2px_0_var(--dark-shadow)] transition-all hover:-translate-y-[1px] active:translate-y-[2px] active:shadow-none min-w-[90px] ${isExecuting ? 'animate-pulse cursor-wait' : ''}`}
          >
            {isExecuting ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
            {isExecuting ? 'Running' : 'Run'}
          </button>
        </div>
      </div>

      {(needsInput || remote) && <div className="source-input flex items-center gap-2 shrink-0 border-b-2 border-slate-900 dark:border-[var(--dark-border)] px-3 py-1 text-xs">
        {needsInput && <button type="button" onClick={onInput} disabled={isExecuting}
          className="font-bold whitespace-nowrap underline underline-offset-2 py-1">{hasInput ? 'Edit input' : 'Input'}</button>}
        {remote && <span className="ml-auto truncate text-[11px]">
          {language === 'c++' && cppCompiler === 'wasm' ? 'Godbolt fallback' : needsInput ? 'Code + input → Godbolt' : 'Code → Godbolt'}
        </span>}
      </div>}

      {executionError && (
        <div role="alert" className="run-error flex items-start gap-2 border-b border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900 dark:bg-red-950 dark:text-red-100">
          <div className="min-w-0 flex-1 overflow-auto">
            {!executionError.startsWith('Line ') && <strong>{validLine ? 'Line ' + validLine : 'Run failed'}</strong>}
            <pre className="mt-1 whitespace-pre font-mono">{executionError}</pre>
          </div>
          <button type="button" title="Dismiss error" onClick={onClearError}><X size={16}/></button>
        </div>
      )}

      {/* Code Editor — takes all remaining space */}
      <div className="flex-1 relative overflow-hidden bg-white dark:bg-transparent min-h-0">
        <CodeEditor
          code={code}
          language={language}
          theme={theme}
          readOnly={isPlaying}
          onChange={onCodeChange}
          currentLine={validLine ?? currentStepLine}
          diagnostic={validLine ? executionError : null}
          isError={!!executionError}
          themeColor={accent}
          breakpoints={breakpoints}
          onToggleBreakpoint={onToggleBreakpoint}
        />

      </div>

      {/* Annotation Panel — appears as a bottom dock when active */}
      <AnimatePresence>
        {showAnnotationBar && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden border-t-[2px] border-slate-900 dark:border-[var(--dark-border)] flex-shrink-0"
          >
            <div className={`${currentAnnotation ? 'bg-amber-50 dark:bg-amber-950/20' : 'bg-slate-50 dark:bg-[var(--dark-surface)]'}`}>
              {/* Annotation header */}
              <div className="flex items-center justify-between px-4 py-2 border-b-[1px] border-slate-200 dark:border-[var(--dark-border)]">
                <div className="flex items-center gap-2">
                  <StickyNote size={12} className={currentAnnotation ? 'text-amber-500' : 'text-slate-400'} />
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    Step {currentStepIndex + 1} Note
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {!editingNote && annotationMode && (
                    <button
                      onClick={handleStartEdit}
                      className={`flex items-center gap-1 px-2 py-0.5 border-[2px] border-slate-900 dark:border-[var(--dark-border)] text-[9px] font-black uppercase tracking-[0.1em] shadow-[1px_1px_0_rgba(15,23,42,1)] dark:shadow-[1px_1px_0_var(--dark-shadow)] active:translate-y-[1px] active:shadow-none transition-all ${
                        isSaffron
                          ? 'bg-saffron-100 dark:bg-saffron-900/20 text-saffron-700 dark:text-saffron-400'
                          : 'bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      <Pencil size={9} />
                      {currentAnnotation ? 'Edit' : 'Add Note'}
                    </button>
                  )}
                  {editingNote && (
                    <>
                      <button
                        onClick={handleSaveNote}
                        className="px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em] border-[2px] border-emerald-700 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 shadow-[1px_1px_0_rgba(15,23,42,1)] active:translate-y-[1px] active:shadow-none"
                      >
                        <Check size={11} />
                      </button>
                      <button onClick={handleCancelNote} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300">
                        <X size={13} />
                      </button>
                    </>
                  )}
                  {currentAnnotation && !editingNote && (
                    <button
                      onClick={() => onSaveAnnotation?.(currentStepIndex, '')}
                      className="p-0.5 text-slate-300 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* Note body */}
              {editingNote ? (
                <textarea
                  autoFocus
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSaveNote();
                    if (e.key === 'Escape') handleCancelNote();
                  }}
                  placeholder="Write a note for this step… (⌘/Ctrl+Enter to save)"
                  className="w-full px-4 py-2 text-xs text-slate-800 dark:text-slate-200 bg-transparent resize-none focus:outline-none min-h-[56px] placeholder-slate-400 dark:placeholder-slate-600"
                />
              ) : currentAnnotation ? (
                <p className="px-4 py-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{currentAnnotation}</p>
              ) : (
                <p className="px-4 py-2 text-[10px] text-slate-400 dark:text-slate-600 italic">
                  Click "Add Note" to annotate this execution step.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WorkspaceEditor;

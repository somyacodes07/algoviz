import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Code2,
  Layers,
  Network,
  Terminal as TerminalIcon,
} from 'lucide-react';
import CallTreePanel from '../CallTreePanel';
import VariablesPanel from '../VariablesPanel';
import CallStackPanel from '../CallStackPanel';
import PerformancePanel from '../PerformancePanel';
import ConsolePanel from '../ConsolePanel';
import StructureVisualizer, { PlayerControlsProps } from '../StructureVisualizer';
import { ThemeColor } from '../../theme/theme';
import { ExecutionStep, Timeline, ComplexityAnalysis } from '../../../types';
import { AppSettings } from '../SettingsModal';
import { describeStep, valuesEqual } from '../../utils/describeStep';

type WorkspacePanel = 'variables' | 'stack' | 'performance' | 'diagrams' | 'calls';

interface WorkspaceVisualizerProps {
  activeTab: WorkspacePanel;
  setActiveTab: (tab: WorkspacePanel) => void;
  consoleExpanded: boolean;
  setConsoleExpanded: (expanded: boolean) => void;
  themeColor: ThemeColor;
  currentStep: ExecutionStep;
  prevStepVariables: { variables: Record<string, any> };
  timeline: Timeline;
  currentStepIndex: number;
  complexityAnalysis: ComplexityAnalysis | null;
  settings: AppSettings;
  onSeekStep?: (index: number) => void;
  playerControlsProps?: PlayerControlsProps;
  code?: string;
}

const WorkspaceVisualizer: React.FC<WorkspaceVisualizerProps> = ({
  activeTab,
  setActiveTab,
  consoleExpanded,
  setConsoleExpanded,
  themeColor,
  currentStep,
  prevStepVariables,
  timeline,
  currentStepIndex,
  complexityAnalysis,
  settings,
  onSeekStep,
  playerControlsProps,
  code,
}) => {
  const [hasStructure, setHasStructure] = useState(false);
  const [pinnedVars, setPinnedVars] = useState<Set<string>>(new Set());
  const [panelMenuOpen, setPanelMenuOpen] = useState(false);
  const panelMenuRef = useRef<HTMLDivElement>(null);
  const panelMenuButtonRef = useRef<HTMLButtonElement>(null);
  const isSaffron = themeColor === 'saffron';
  const accentBg = isSaffron ? 'bg-saffron-500' : 'bg-blue-500';
  const panel = activeTab === 'diagrams' && !hasStructure ? 'variables' : activeTab;

  const handleTogglePin = useCallback((name: string) => {
    setPinnedVars((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const previousStep = timeline[currentStepIndex - 1];
  const sourceLines = useMemo(() => code?.split('\n'), [code]);
  const insight = useMemo(() => currentStepIndex < 0 ? 'Run your code to explore each step.'
    : describeStep(currentStep, previousStep, sourceLines?.[currentStep.line-1]), [currentStep, previousStep, currentStepIndex, sourceLines]);
  const [showInsight, setShowInsight] = useState(false);
  const loopWarning = useMemo(() => {
    if (currentStepIndex < 100) return null;
    const slice = timeline.slice(Math.max(0, currentStepIndex - 100), currentStepIndex + 1);
    const firstLine = slice[0]?.line;
    if (!firstLine || !slice.every((step) => step.line === firstLine)) return null;
    if (valuesEqual(slice[0]?.variables ?? {}, slice[slice.length - 1]?.variables ?? {})) return firstLine;
    return null;
  }, [timeline, currentStepIndex]);

  const panelOptions: { id: WorkspacePanel; label: string }[] = [
    { id: 'diagrams', label: 'Visualization' },
    { id: 'variables', label: 'Variables' },
    { id: 'stack', label: 'Call stack' },
    { id: 'calls', label: 'Call tree' },
    { id: 'performance', label: 'Complexity' },
  ];

  const panelHeading = panelOptions.find((option) => option.id === panel)?.label || 'Visualization';

  useEffect(() => {
    if (!panelMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!panelMenuRef.current?.contains(event.target as Node)) setPanelMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanelMenuOpen(false);
        panelMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [panelMenuOpen]);

  return (
    <div className="visual-pane relative h-full min-h-0 w-full flex flex-col flex-1 bg-slate-50 dark:bg-[var(--dark-surface)] border-[2px] border-slate-900 dark:border-[var(--dark-border)] shadow-[2px_2px_0_#1e293b] dark:shadow-[3px_3px_0_var(--dark-shadow)] z-10 overflow-hidden">
      <div className="visual-toolbar flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 border-b-[2px] border-slate-900 dark:border-[var(--dark-border)] bg-white dark:bg-[var(--dark-surface)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {panel === 'diagrams' ? <Network size={16} className={isSaffron ? 'text-saffron-500' : 'text-blue-500'} /> : panel === 'variables' ? <Code2 size={16} className={isSaffron ? 'text-saffron-500' : 'text-blue-500'} /> : panel === 'stack' ? <Layers size={16} className={isSaffron ? 'text-saffron-500' : 'text-blue-500'} /> : <Activity size={16} className={isSaffron ? 'text-saffron-500' : 'text-blue-500'} />}
          <span className="visual-label text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">Workspace</span>
          {currentStep.line > 0 && <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">Line {currentStep.line}</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0">

          <div
            ref={panelMenuRef}
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPanelMenuOpen(false);
            }}
          >
            <button
              ref={panelMenuButtonRef}
              type="button"
              aria-label="Workspace panel"
              aria-haspopup="menu"
              aria-expanded={panelMenuOpen}
              onClick={() => setPanelMenuOpen((open) => !open)}
              onKeyDown={(event) => {
                if (panelMenuOpen || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
                event.preventDefault();
                setPanelMenuOpen(true);
                requestAnimationFrame(() => {
                  const items = panelMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled)');
                  const item = event.key === 'ArrowUp' ? items?.[items.length - 1] : items?.[0];
                  item?.focus();
                });
              }}
              className={`flex max-w-[165px] items-center gap-2 border-[2px] border-slate-900 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide shadow-[2px_2px_0_#0f172a] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-[var(--dark-border)] dark:shadow-[2px_2px_0_var(--dark-shadow)] sm:text-xs ${
                isSaffron
                  ? 'bg-saffron-50 text-saffron-800 hover:bg-saffron-100 dark:bg-[var(--dark-surface-2)] dark:text-orange-200 dark:hover:bg-[var(--dark-surface-3)]'
                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100 dark:bg-[var(--dark-surface-2)] dark:text-blue-100 dark:hover:bg-[var(--dark-surface-3)]'
              }`}
            >
              <span className="truncate">{panelHeading}</span>
              <ChevronDown size={13} className={`shrink-0 transition-transform ${panelMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {panelMenuOpen && (
              <div
                role="menu"
                aria-label="Workspace panels"
                className="workspace-menu absolute right-0 top-[calc(100%+8px)] z-50 min-w-[190px] overflow-y-auto border-2 border-slate-900 bg-white p-1.5 shadow-[4px_4px_0_#0f172a] dark:border-[var(--dark-border-bright)] dark:bg-[var(--dark-surface-2)] dark:shadow-[4px_4px_0_var(--dark-shadow)]"
              >
                {panelOptions.map((option) => {
                  const selected = option.id === panel;
                  const disabled = option.id === 'diagrams' && !hasStructure;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      disabled={disabled}
                      onKeyDown={(event) => {
                        const items: HTMLButtonElement[] = Array.from(panelMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled)') || []);
                        const index = items.indexOf(event.currentTarget);
                        let nextIndex = index;
                        if (event.key === 'ArrowDown') nextIndex = (index + 1) % items.length;
                        else if (event.key === 'ArrowUp') nextIndex = (index - 1 + items.length) % items.length;
                        else if (event.key === 'Home') nextIndex = 0;
                        else if (event.key === 'End') nextIndex = items.length - 1;
                        else return;
                        event.preventDefault();
                        items[nextIndex]?.focus();
                      }}
                      onClick={() => {
                        setActiveTab(option.id);
                        setPanelMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-4 px-3 py-2.5 text-left text-[11px] font-black uppercase tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? isSaffron
                            ? 'bg-saffron-100 text-saffron-800 dark:bg-saffron-900/35 dark:text-orange-200'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/35 dark:text-blue-100'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[var(--dark-surface-3)]'
                      }`}
                    >
                      <span>{option.label}</span>
                      {selected && <span className={isSaffron ? 'text-saffron-600 dark:text-orange-300' : 'text-blue-600 dark:text-blue-300'} aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {settings.showExplanations && <button type="button" className="step-insight" aria-expanded={showInsight}
        title={insight} onClick={() => setShowInsight(open => !open)}>
        <span className={`w-2 h-2 rounded-full shrink-0 ${accentBg}`} />
        <span aria-live="polite" className={showInsight ? 'break-words min-w-0' : 'truncate'}>{insight}</span>
        {showInsight ? <ChevronUp size={13}/> : <ChevronDown size={13}/>}
      </button>}

      {loopWarning && (
        <div className="flex items-center gap-2 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-300 dark:border-amber-800 shrink-0">
          <AlertTriangle size={14} />
          <span>Line {loopWarning} has repeated without a visible state change.</span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-transparent p-3 relative">
        <div className={panel === 'diagrams' ? 'h-full' : 'absolute inset-0 invisible pointer-events-none'} aria-hidden={panel !== 'diagrams'}>
          <StructureVisualizer
            variables={currentStep.variables || {}}
            prevVariables={prevStepVariables.variables || {}}
            events={currentStep.events || []}
            themeColor={themeColor}
            currentStepIndex={currentStepIndex}
            arrayViewType={settings.arrayViewType}
            playerControlsProps={playerControlsProps}
            onStructureAvailabilityChange={setHasStructure}
            code={code}
            callDepth={(currentStep.callStack || []).length}
            line={currentStep.line}
          />
        </div>
        {panel === 'variables' && (
          <VariablesPanel variables={currentStep.variables || {}} prevVariables={prevStepVariables.variables || {}} themeColor={themeColor} pinnedVars={pinnedVars} onTogglePin={handleTogglePin} timeline={timeline} currentStepIndex={currentStepIndex} onSeekStep={onSeekStep} />
        )}
        {panel === 'calls' && <CallTreePanel timeline={timeline} index={currentStepIndex} seek={(step) => {
          if (playerControlsProps?.isPlaying) playerControlsProps.onPlayPause();
          onSeekStep?.(step);
        }} />}
        {panel === 'stack' && <CallStackPanel stack={currentStep.callStack || []} themeColor={themeColor} timeline={timeline} currentStepIndex={currentStepIndex} />}
        {panel === 'performance' && <PerformancePanel timeline={timeline} currentStepIndex={currentStepIndex} analysis={complexityAnalysis} themeColor={themeColor} />}
      </div>

      <div className={`workspace-console flex flex-col border-t-[2px] border-slate-900 dark:border-[var(--dark-border)] bg-white dark:bg-[var(--dark-base)] transition-[height] duration-200 ease-out ${consoleExpanded ? 'h-40 sm:h-48 shrink-0' : 'h-10 shrink-0'}`}>
        <button
          type="button"
          className="h-10 flex flex-shrink-0 items-center justify-between px-4 hover:bg-slate-50 dark:hover:bg-[var(--dark-surface-2)] transition-colors w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-500"
          onClick={() => setConsoleExpanded(!consoleExpanded)}
          aria-expanded={consoleExpanded}
        >
          <div className="flex items-center gap-2">
            <TerminalIcon size={16} className={isSaffron ? 'text-saffron-500' : 'text-blue-500'} />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-300">Console</span>
            {!consoleExpanded && currentStep.consoleOutput?.length ? (
              <span className="border border-slate-900 dark:border-[var(--dark-border)] bg-slate-200 dark:bg-[var(--dark-surface-3)] px-1.5 py-0.5 text-[9px] font-bold text-slate-700 dark:text-slate-300">{currentStep.consoleOutput.length}</span>
            ) : null}
          </div>
          {consoleExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
        <AnimatePresence initial={false}>
          {consoleExpanded && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
              <ConsolePanel logs={currentStep.consoleOutput || []} themeColor={themeColor} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default WorkspaceVisualizer;

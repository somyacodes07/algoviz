import { languages, type Accent } from './frontend/languages';
import { PYTHON_TEMPLATES } from './frontend/templates/pythonTemplates';
import ProgramInput from './frontend/components/ProgramInput';
import { inputLine } from './frontend/utils/programInput';
import { playLaunchTransition } from './frontend/components/landing/launchTransition';
import { JAVA_TEMPLATES } from './frontend/templates/javaTemplates';
import React, { lazy, Suspense, useState, useEffect, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { Analytics } from "@vercel/analytics/react";

import { useExecutionEngine } from "./frontend/hooks/useExecutionEngine";
import { useSeoMetadata } from "./frontend/hooks/useSeoMetadata";
import { useSnapshots } from "./frontend/hooks/useSnapshots";
import { useAnnotations } from "./frontend/hooks/useAnnotations";
import type { CodeTemplate } from "./frontend/codeTemplates";
import { getSeoConfig } from "./frontend/seo";
import { prewarmWasmEngines } from "./backend/sandbox/transpiler/parser";
import { AppPage, AppLanguage, getPathForState, getStateFromPath, ROUTES } from "./frontend/routes";
import type { AppSettings } from "./frontend/components/SettingsModal";
import { LoadingSkeleton } from "./frontend/components/layout/LoadingSkeleton";

const Controls = lazy(() => import("./frontend/components/Controls"));
const HomePage = lazy(() => import("./frontend/components/HomePage"));
const TemplatePalette = lazy(() => import("./frontend/components/TemplatePalette"));
const DocsPage = lazy(() => import("./frontend/components/DocsPage"));
const WorkspaceHeader = lazy(() => import("./frontend/components/layout/WorkspaceHeader"));
const WorkspaceEditor = lazy(() => import("./frontend/components/layout/WorkspaceEditor"));
const WorkspaceVisualizer = lazy(() => import("./frontend/components/layout/WorkspaceVisualizer"));
const SnapshotsDrawer = lazy(() => import("./frontend/components/SnapshotsDrawer"));
const SettingsModal = lazy(() => import("./frontend/components/SettingsModal").then((module) => ({ default: module.SettingsModal })));

const JS_DEFAULT_CODE = `// Welcome to AlgoViz!
// Edit this code and click the Play button below.

let sum = 0;
const limit = 5;

function addToSum(val) {
  let multiplier = 2;
  return val * multiplier;
}

for (let i = 1; i <= limit; i++) {
  console.log("Processing item", i);
  if (i % 2 === 0) {
    sum += addToSum(i);
  } else {
    sum += i;
  }
}

console.log("Final Sum:", sum);
`;

const CPP_DEFAULT_CODE = `// C++ Visualizer (Beta)
#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

int findMax(vector<int> arr) {
    int maxVal = arr[0];
    for (int i = 1; i < arr.size(); i++) {
        if (arr[i] > maxVal) {
            maxVal = arr[i];
        }
    }
    return maxVal;
}

int main() {
    vector<int> numbers = {64, 25, 12, 22, 11};
    cout << "Original: " << endl;
    
    for (int i = 0; i < numbers.size(); i++) {
        cout << numbers[i] << " " << endl;
    }
    
    // Sort the array
    sort(numbers.begin(), numbers.end());
    
    cout << "Sorted!" << endl;
    
    int biggest = findMax(numbers);
    
    int sum = 0;
    for (int x : numbers) {
        sum = sum + x;
    }
    
    cout << "Max: " << biggest << endl;
    cout << "Sum: " << sum << endl;
    
    return 0;
}
`;

function encodeShareLink(code: string, lang: string): string {
  const payload = JSON.stringify({ code, lang });
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  return `${window.location.origin}${window.location.pathname}#share=${encoded}`;
}

function decodeShareLink(): { code: string; lang: string } | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith("#share=")) return null;
    const encoded = hash.slice(7);
    const payload = decodeURIComponent(escape(atob(encoded)));
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

function getDefaultCode(language: AppLanguage): string {
  if (language === "python") return PYTHON_TEMPLATES[0].code;
  if (language === "java") return JAVA_TEMPLATES[0].code;
  return language === "c++" ? CPP_DEFAULT_CODE : JS_DEFAULT_CODE;
}

function normalizeLanguage(lang?: string): AppLanguage {
  if (lang === "python") return "python";
  if (lang === "java") return "java";
  return lang === "c++" || lang === "cpp" ? "c++" : "javascript";
}

function readDraft(language: AppLanguage) {
  try {
    return localStorage.getItem('algoviz-draft-' + language) ?? getDefaultCode(language);
  } catch {
    return getDefaultCode(language);
  }
}

function saveDraft(language: AppLanguage, value: string) {
  try {
    localStorage.setItem('algoviz-draft-' + language, value);
  } catch {
    // Private browsing or a full storage quota must not interrupt editing.
  }
}

function getInitialAppState(): {
  page: AppPage;
  language: AppLanguage;
  code: string;
} {
  const shared = decodeShareLink();
  const routedState = getStateFromPath(window.location.pathname);
  const language = shared
    ? normalizeLanguage(shared.lang)
    : routedState.language;

  return {
    page: shared ? "editor" : routedState.page,
    language,
    code: shared?.code ?? readDraft(language),
  };
}

const App: React.FC = () => {
  const [initialAppState] = useState(getInitialAppState);
  const [page, setPage] = useState<AppPage>(initialAppState.page);
  const [language, setLanguage] = useState<AppLanguage>(initialAppState.language);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  });

  const [stdin, setStdin] = useState<string | null>(null);
  const [inputOpen, setInputOpen] = useState(false);
  const [code, setCode] = useState<string>(initialAppState.code);
  const readLine = React.useMemo(() => inputLine(code, language), [code, language]);
  const [activeTab, setActiveTab] = useState<"variables" | "stack" | "performance" | "diagrams" | "calls">("diagrams");
  const [mobileWorkspaceView, setMobileWorkspaceView] = useState<"code" | "workspace">("code");
  const [linkCopied, setLinkCopied] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [templates, setTemplates] = useState<CodeTemplate[]>([]);
  const [consoleExpanded, setConsoleExpanded] = useState(false);
  const [snapshotsOpen, setSnapshotsOpen] = useState(false);
  const [annotationMode, setAnnotationMode] = useState(false);

  // Embed mode: ?embed=true hides the header for iframe usage
  const embedMode = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === 'true';

  // Draggable Split Ratio State
  const [splitRatio, setSplitRatio] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('algoviz-split-ratio');
      if (stored) {
        const val = parseFloat(stored);
        if (!isNaN(val) && val >= 20 && val <= 80) return val;
      }
    } catch (e) {}
    return 50;
  });

  const [isResizing, setIsResizing] = useState(false);
  const mainContainerRef = useRef<HTMLDivElement>(null);

  const handleDividerMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!mainContainerRef.current) return;
      const rect = mainContainerRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const percentage = (relativeX / rect.width) * 100;
      const clamped = Math.max(25, Math.min(75, percentage));
      setSplitRatio(clamped);
      try {
        localStorage.setItem('algoviz-split-ratio', String(clamped));
      } catch (err) {}
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // Settings Panel States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => {
    const defaultSettings: AppSettings = {
      themeColor: 'auto',
      showExplanations: true,
      cppCompiler: 'api',
      arrayViewType: 'cells',
    };
    try {
      const stored = localStorage.getItem('algoviz-settings');
      if (stored) {
        return { ...defaultSettings, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error('Error loading settings from localStorage', e);
    }
    return defaultSettings;
  });

  // Persist settings to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('algoviz-settings', JSON.stringify(settings));
    } catch (e) {
      console.error('Error saving settings to localStorage', e);
    }
  }, [settings]);

  const { state, controls } = useExecutionEngine();
  const {
    timeline,
    complexityAnalysis,
    currentStepIndex,
    isPlaying,
    isExecuting,
    speed,
    executionError,
    breakpoints,
  } = state;
  const {
    handleRun,
    clearExecution,
    setIsPlaying,
    setSpeed,
    togglePlayPause,
    nextStep,
    prevStep,
    jumpToStep,
    toggleBreakpoint,
    clearError,
  } = controls;

  useEffect(() => {
    controls.setBreakpointLines([]);
    setActiveTab('diagrams');
    setMobileWorkspaceView('code');
    setConsoleExpanded(false);
  }, [language]);

  // Snapshots & Annotations
  const { snapshots, saveSnapshot, deleteSnapshot } = useSnapshots();
  const { setAnnotation, getAnnotation, hasAnnotation } = useAnnotations(code);

  const runProgram = useCallback(async (supplied = stdin) => {
    if (isExecuting) return false;
    setIsPlaying(false);
    if (readLine && supplied === null) {
      setInputOpen(true);
      return false;
    }
    const text = readLine ? supplied ?? '' : '';
    const config = language === 'javascript'
      ? { inputValues: text ? text.replace(/\r?\n$/, '').split(/\r?\n/) : [] }
      : { stdin: text, cppCompiler: settings.cppCompiler };
    setConsoleExpanded(false);
    const success = await handleRun(code, language, config);
    if (success && window.matchMedia('(max-width: 767px)').matches) setMobileWorkspaceView('workspace');
    return success;
  }, [stdin, isExecuting, setIsPlaying, readLine, language, settings.cppCompiler, handleRun, code]);

  const accent: Accent = settings.themeColor === 'auto' ? languages[language].accent : settings.themeColor;
  const themeColor = accent === 'saffron' ? 'saffron' : 'blue';
  const [hoverThemeColor, setHoverThemeColor] = useState<Accent | null>(null);
  const activeAccent = page === 'home' ? hoverThemeColor ?? accent : accent;
  const effectiveThemeColor = activeAccent === 'saffron' ? 'saffron' : 'blue';
  const previousPage = useRef(page);
  React.useLayoutEffect(() => {
    setInputOpen(false);
    if (previousPage.current === 'editor' && page === 'home') {
      playLaunchTransition(document.body, {
        name: languages[language].file, lang: language, returning: true,
        reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        navigate: () => {},
      });
    }
    previousPage.current = page;
  }, [page, language]);

  const seoConfig = getSeoConfig(window.location.origin, page, language);

  useEffect(() => {
    prewarmWasmEngines();
  }, []);

  useEffect(() => {
    if (page === "home") {
      document.documentElement.classList.remove("page-workbench");
      document.body.classList.remove("page-workbench");
      document.documentElement.style.overflowY = "auto";
      // Body must not become a scroll container: the landing page relies on position: sticky.
      document.body.style.overflowY = "";
    } else {
      document.documentElement.classList.add("page-workbench");
      document.body.classList.add("page-workbench");
      document.documentElement.style.overflowY = "hidden";
      document.body.style.overflowY = "hidden";
    }
  }, [page]);

  useSeoMetadata(seoConfig);

  const syncUrl = useCallback(
    (
      nextPage: AppPage,
      nextLanguage: AppLanguage,
      options?: { replace?: boolean; preserveShareHash?: boolean },
    ) => {
      const path = getPathForState(nextPage, nextLanguage);
      const hash =
        options?.preserveShareHash && window.location.hash.startsWith("#share=")
          ? window.location.hash
          : "";
      const nextUrl = `${path}${hash}`;
      const currentUrl = `${window.location.pathname}${window.location.hash}`;

      if (currentUrl === nextUrl) return;

      if (options?.replace) {
        window.history.replaceState(null, "", nextUrl);
        return;
      }

      window.history.pushState(null, "", nextUrl);
    },
    [],
  );

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Sync the language-based warmth class on the root element
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("theme-saffron", "theme-blue");
    root.classList.toggle('theme-java', activeAccent === 'crimson' && page !== 'docs');
    root.classList.toggle('theme-python', activeAccent === 'emerald' && page !== 'docs');
    root.classList.add(`theme-${effectiveThemeColor}`);
  }, [effectiveThemeColor, activeAccent, page]);

  useEffect(() => {
    if (
      page === "editor" &&
      window.location.pathname === ROUTES.home &&
      window.location.hash.startsWith("#share=")
    ) {
      syncUrl("editor", language, {
        replace: true,
        preserveShareHash: true,
      });
    }
  }, [page, language, syncUrl]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? "dark" : "light");
    };
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } else if ("addListener" in mediaQuery) {
      // @ts-ignore
      mediaQuery.addListener(handleChange);
      // @ts-ignore
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  // Auto-run has been removed per user request. 
  // Execution will only start when the user explicitly clicks the "Run" button.

  // VS Code Extension Integration
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.command === 'setContext') {
        const newLang = normalizeLanguage(message.language);
        clearExecution();
        setStdin(null);
        setLanguage(newLang);
        setCode(message.code || getDefaultCode(newLang));
        setPage('editor');
        setIsPlaying(false);
      }
    };
    window.addEventListener('message', handleMessage);
    
    // Notify VS Code that the React app has loaded and is ready to receive context
    // We use a global variable to avoid acquireVsCodeApi error on multiple calls (Strict Mode)
    // @ts-ignore
    if (typeof acquireVsCodeApi === 'function') {
      // @ts-ignore
      if (!window.vscodeApi) {
        // @ts-ignore
        window.vscodeApi = acquireVsCodeApi();
      }
      // @ts-ignore
      window.vscodeApi.postMessage({ command: 'webviewReady' });
    }

    return () => window.removeEventListener('message', handleMessage);
  }, [clearExecution, setIsPlaying]);

  useEffect(() => {
    const handlePopState = () => {
      const shared = decodeShareLink();
      const routedState = getStateFromPath(window.location.pathname);
      const nextPage = shared ? "editor" : routedState.page;
      const nextLanguage = shared
        ? normalizeLanguage(shared.lang)
        : routedState.language;

      setPage(nextPage);
      setIsPlaying(false);
      setTemplateMenuOpen(false);
      setLinkCopied(false);

      if (nextPage === "editor") {
        clearExecution();
        controls.setBreakpointLines([]);
        setStdin(null);
        setLanguage(nextLanguage);
        if (shared?.code !== undefined) {
          setCode(shared.code);
        } else {
          setCode(readDraft(nextLanguage));
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [clearExecution, language, setIsPlaying]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.closest(".monaco-editor")
      ) {
        return;
      }

      if (inputOpen || page !== "editor" || templateMenuOpen || snapshotsOpen || isSettingsOpen ||
          target.closest('select, summary, [role="menu"]') || (e.code === 'Space' && target.closest('button'))) return;

      switch (e.code) {
        case "Space":
          if (!timeline.length) return;
          e.preventDefault();
          togglePlayPause();
          break;
        case "ArrowRight":
          e.preventDefault();
          nextStep();
          break;
        case "ArrowLeft":
          e.preventDefault();
          prevStep();
          break;
        case "Enter":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            runProgram();
          }
          break;
        case "KeyR":
          if (e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          runProgram();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [page, togglePlayPause, nextStep, prevStep, runProgram, inputOpen, templateMenuOpen, snapshotsOpen, isSettingsOpen, timeline.length]);

  useEffect(() => {
    if (!templateMenuOpen) return;
    const handleClick = () => setTemplateMenuOpen(false);
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, [templateMenuOpen]);

  const handleCodeChange = (newCode: string | undefined) => {
    if (newCode !== undefined && newCode !== code) {
      clearExecution();
      setCode(newCode);
      saveDraft(language, newCode);
      if (window.location.hash.startsWith('#share=')) syncUrl('editor', language, { replace: true });
      setIsPlaying(false);
    }
  };

  const handleOpenDocs = useCallback(() => {
    setIsPlaying(false);
    setPage("docs");
    syncUrl("docs", language);
  }, [language, setIsPlaying, syncUrl]);

  const handleGoHome = useCallback(() => {
    setIsPlaying(false);
    setPage("home");
    syncUrl("home", language);
  }, [language, setIsPlaying, syncUrl]);

  const handleLanguageSelect = (lang: string, startingCode?: string) => {
    const nextLanguage = normalizeLanguage(lang);

    clearExecution();
    setIsPlaying(false);
    setStdin(null);
    setLanguage(nextLanguage);
    setCode(startingCode ?? readDraft(nextLanguage));
    setMobileWorkspaceView('code');
    setPage("editor");
    setTemplateMenuOpen(false);
    syncUrl("editor", nextLanguage);
  };

  const handleTemplateSelect = (template: CodeTemplate) => {
    clearExecution();
    setStdin(null);
    setCode(template.code);
    saveDraft(language, template.code);
    syncUrl('editor', language, { replace: true });
    controls.setBreakpointLines([]);
    setIsPlaying(false);
    setTemplateMenuOpen(false);
  };

  const handleOpenTemplates = useCallback(async () => {
    if (language === 'python') {
      setTemplates(PYTHON_TEMPLATES);
    } else if (language === 'java') {
      setTemplates(JAVA_TEMPLATES);
    } else if (language === 'c++') {
      const { CPP_TEMPLATES } = await import('./frontend/templates/cppTemplates');
      setTemplates(CPP_TEMPLATES);
    } else {
      const { JS_TEMPLATES } = await import('./frontend/templates/jsTemplates');
      setTemplates(JS_TEMPLATES);
    }
    setTemplateMenuOpen(true);
  }, [language]);

  useEffect(() => {
    const handleTemplateShortcut = (event: KeyboardEvent) => {
      if (page !== 'editor' || templateMenuOpen || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.closest('.monaco-editor')) return;
      event.preventDefault();
      void handleOpenTemplates();
    };
    window.addEventListener('keydown', handleTemplateShortcut);
    return () => window.removeEventListener('keydown', handleTemplateShortcut);
  }, [page, templateMenuOpen, handleOpenTemplates]);

  const handleCopyLink = useCallback(() => {
    const url = encodeShareLink(code, language);
    
    // In VS Code Webviews, navigator.clipboard might be restricted or undefined.
    // We try it first, then fallback to execCommand.
    const copyToClipboard = async () => {
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          return true;
        }
      } catch (e) {
        console.warn('navigator.clipboard failed, using fallback', e);
      }
      
      try {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const success = document.execCommand('copy');
        textArea.remove();
        return success;
      } catch (e) {
        console.error('Fallback copy failed', e);
        return false;
      }
    };

    copyToClipboard().then((success) => {
      if (success) {
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      }
    });

    syncUrl("editor", language, { replace: true, preserveShareHash: true });
  }, [code, language, syncUrl]);

  const isTransitioning = useRef(false);

  const toggleTheme = useCallback((e?: React.MouseEvent<HTMLElement> | MouseEvent) => {
    if (isTransitioning.current) return;
    const target = theme === 'light' ? 'dark' : 'light';

    let x = window.innerWidth - 40;
    let y = 28;

    // Get exact center of button from event or querySelector fallback
    const targetEl = (e?.currentTarget as HTMLElement) || (e?.target as HTMLElement)?.closest('button') || document.querySelector('[data-theme-toggle]');
    if (targetEl && targetEl.getBoundingClientRect) {
      const r = targetEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
    } else if (e && 'clientX' in e && (e.clientX !== 0 || e.clientY !== 0)) {
      x = e.clientX;
      y = e.clientY;
    }

    if (document.startViewTransition) {
      isTransitioning.current = true;
      document.documentElement.classList.add('view-transitioning');

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setTheme(target);
          document.documentElement.classList.toggle('dark', target === 'dark');
        });
      });

      transition.ready.then(() => {
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        const anim = document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 550,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );

        anim.onfinish = () => {
          document.documentElement.classList.remove('view-transitioning');
        };
      });

      transition.finished.then(() => {
        isTransitioning.current = false;
        document.documentElement.classList.remove('view-transitioning');
      });
    } else {
      setTheme(target);
      document.documentElement.classList.toggle('dark', target === 'dark');
    }
  }, [theme]);

  // ── Hover Language Color Change ──────────────────
  const handleHoverLanguage = useCallback((lang: string | null) => {
    setHoverThemeColor(lang ? languages[normalizeLanguage(lang)].accent : null);
  }, []);
  const currentStep = timeline[currentStepIndex] || {
    line: 0,
    variables: {},
    callStack: [],
    consoleOutput: [],
  };

  const shownOutput = useRef<typeof timeline | null>(null);
  useEffect(() => {
    if (shownOutput.current !== timeline && currentStep.consoleOutput?.some(log => !log.message.startsWith('[input] → '))) {
      shownOutput.current = timeline;
      setConsoleExpanded(true);
    }
  }, [timeline, currentStep.consoleOutput]);
  const prevStepVariables = timeline[currentStepIndex - 1] || { variables: {} };
  const progress = timeline.length > 1 ? (currentStepIndex / (timeline.length - 1)) * 100 : 0;
  const routeVariants: Variants = {
    initial: { opacity: 0, y: 24, scale: 0.985, filter: "blur(10px)" },
    animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] }, transitionEnd: { filter: "none" } },
    exit: { opacity: 0, y: -18, scale: 1.01, filter: "blur(8px)", transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } },
  };

  return (
    <div
      className={`flex min-w-0 flex-col w-full text-slate-800 dark:text-slate-200 ${
        page === "home" ? "w-full min-h-screen" : "h-[100dvh] h-screen overflow-hidden overscroll-none"
      } ${
        page === "home" ? "bg-[#f7f0e3] dark:bg-[var(--dark-base)]" : theme === "dark" ? (effectiveThemeColor === "blue" ? "bg-mesh-dark-blue" : "bg-mesh-dark-saffron") : "bg-mesh-light"
      }`}
    >
      <Analytics />
      <AnimatePresence initial={false} mode="wait">
        {page === "home" ? (
          <motion.div key="home" variants={routeVariants} initial="initial" animate="animate" exit="exit" className="relative w-full h-full">
            <Suspense fallback={<div className="min-h-screen" />}>
              <HomePage
                language={language}
                onSelectLanguage={handleLanguageSelect}
                onOpenDocs={handleOpenDocs}
                docsHref={ROUTES.docs}
                javascriptHref={ROUTES.visualizerJavascript}
                cppHref={ROUTES.visualizerCpp}
                javaHref={ROUTES.visualizerJava}
                toggleTheme={toggleTheme}
                theme={theme}
                onHoverLanguage={handleHoverLanguage}
              />
            </Suspense>
          </motion.div>
        ) : page === "docs" ? (
          <motion.div key="docs" variants={routeVariants} initial="initial" animate="animate" exit="exit" className="h-full w-full will-change-transform">
            <Suspense fallback={<LoadingSkeleton variant="docs" />}>
              <DocsPage
                onBack={handleGoHome}
                theme={theme}
                toggleTheme={toggleTheme}
                homeHref={ROUTES.home}
                javascriptHref={ROUTES.visualizerJavascript}
                cppHref={ROUTES.visualizerCpp}
                javaHref={ROUTES.visualizerJava}
              />
            </Suspense>
          </motion.div>
        ) : (
          <motion.div key="editor" variants={routeVariants} initial="initial" animate="animate" exit="exit" className="flex h-full w-full flex-col will-change-transform">
            {!embedMode && (
              <Suspense fallback={<LoadingSkeleton variant="header" />}>
                <WorkspaceHeader
                  language={language}
                  theme={theme}
                  onLanguageChange={handleLanguageSelect}
                  onGoHome={handleGoHome}
                  onOpenDocs={handleOpenDocs}
                  toggleTheme={toggleTheme}
                  onOpenSettings={() => setIsSettingsOpen(true)}
                  onOpenSnapshots={() => setSnapshotsOpen(true)}
                  annotationMode={annotationMode}
                  onToggleAnnotationMode={() => setAnnotationMode(prev => !prev)}
                />
              </Suspense>
            )}

            <main ref={mainContainerRef} className="min-h-0 flex-1 flex flex-col md:flex-row overflow-hidden p-2 sm:p-3 md:p-5 pb-2 md:pb-4 gap-2 md:gap-3 bg-[#faf9f6]/95 dark:bg-[var(--dark-base)] z-10 relative">
              <div role="group" aria-label="Mobile workspace view" className="grid grid-cols-2 gap-1 border-[2px] border-slate-900 dark:border-[var(--dark-border)] bg-white dark:bg-[var(--dark-surface)] p-1 shadow-[2px_2px_0_#0f172a] dark:shadow-[2px_2px_0_var(--dark-shadow)] md:hidden shrink-0">
                {([{ id: 'code', label: 'Code' }, { id: 'workspace', label: 'Workspace' }] as const).map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    aria-pressed={mobileWorkspaceView === view.id}
                    onClick={() => setMobileWorkspaceView(view.id)}
                    className={`min-h-10 px-3 text-xs font-black uppercase tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${mobileWorkspaceView === view.id ? themeColor === 'saffron' ? 'bg-saffron-500 text-slate-950' : 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[var(--dark-surface-2)]'}`}
                  >
                    {view.label}
                  </button>
                ))}
              </div>

              <div style={{ '--editor-split': `${splitRatio}%` } as React.CSSProperties} className={`workspace-editor-pane min-w-0 w-full min-h-0 flex-col md:h-full md:min-h-0 md:shrink ${mobileWorkspaceView === 'code' ? 'flex' : 'hidden'} md:flex`}>
                <Suspense fallback={<LoadingSkeleton variant="editor" />}>
                  <WorkspaceEditor
                    key={language}
                    onClearError={clearError}
                    cppCompiler={settings.cppCompiler}
                    errorLine={timeline.at(-1)?.isError ? timeline.at(-1)?.line : undefined}
                    accent={accent}
                    hasInput={stdin !== null}
                    needsInput={!!readLine}
                    onInput={() => { setIsPlaying(false); setInputOpen(true); }}
                    language={language}
                    theme={theme}
                    themeColor={themeColor}
                    code={code}
                    executionError={executionError}
                    isPlaying={isPlaying}
                    isExecuting={isExecuting}
                    currentStepLine={currentStep.line}
                    breakpoints={breakpoints}
                    linkCopied={linkCopied}
                    onCodeChange={handleCodeChange}
                    onRun={() => runProgram()}
                    onShare={handleCopyLink}
                    onOpenTemplates={handleOpenTemplates}
                    onToggleBreakpoint={toggleBreakpoint}
                    annotationMode={annotationMode}
                    currentAnnotation={getAnnotation(currentStepIndex)}
                    currentStepIndex={currentStepIndex}
                    onSaveAnnotation={setAnnotation}
                  />
                </Suspense>
              </div>

              {/* Draggable Divider Handle */}
              <div
                onMouseDown={handleDividerMouseDown}
                onDoubleClick={() => {
                  setSplitRatio(50);
                  try { localStorage.setItem('algoviz-split-ratio', '50'); } catch (e) {}
                }}
                title="Drag to resize panels (Double-click to reset 50/50)"
                className="hidden md:flex items-center justify-center w-2.5 cursor-col-resize z-20 group transition-all shrink-0 select-none -mx-1"
              >
                <div
                  className={`w-1 h-10 rounded-full transition-all duration-150 ${
                    isResizing
                      ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)] scale-y-110'
                      : 'bg-slate-300/80 dark:bg-[var(--dark-border)] group-hover:bg-amber-500 dark:group-hover:bg-saffron-500'
                  }`}
                />
              </div>

              <div className={`flex-1 flex-col min-w-0 min-h-0 w-full md:h-full md:shrink ${mobileWorkspaceView === 'workspace' ? 'flex' : 'hidden'} md:flex`}>
                <Suspense fallback={<LoadingSkeleton variant="workspace" />}>
                  <WorkspaceVisualizer
                    key={language}
                    code={code}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    consoleExpanded={consoleExpanded}
                    setConsoleExpanded={setConsoleExpanded}
                    themeColor={themeColor}
                    currentStep={currentStep}
                    prevStepVariables={prevStepVariables}
                    timeline={timeline}
                    currentStepIndex={currentStepIndex}
                    complexityAnalysis={complexityAnalysis}
                    settings={settings}
                    onSeekStep={jumpToStep}
                    playerControlsProps={{
                      isPlaying,
                      onPlayPause: togglePlayPause,
                      onNext: nextStep,
                      onPrev: prevStep,
                      onReset: () => runProgram(),
                      canNext: currentStepIndex < timeline.length - 1,
                      canPrev: currentStepIndex > 0,
                      speed,
                      setSpeed,
                      progress,
                      onSeek: (p) => {
                        const targetIndex = Math.floor((p / 100) * (timeline.length - 1));
                        controls.jumpToStep(targetIndex);
                      },
                      totalSteps: timeline.length,
                      breakpointCount: breakpoints.size,
                    }}
                  />
                </Suspense>
              </div>
            </main>

            <Suspense fallback={<LoadingSkeleton variant="controls" />}>
            <Controls
              isPlaying={isPlaying}
              onPlayPause={togglePlayPause}
              onNext={nextStep}
              onPrev={prevStep}
              onReset={() => runProgram()}
              canNext={currentStepIndex < timeline.length - 1}
              canPrev={currentStepIndex > 0}
              speed={speed}
              setSpeed={setSpeed}
              progress={progress}
              onSeek={(p) => {
                const targetIndex = Math.floor((p / 100) * (timeline.length - 1));
                controls.jumpToStep(targetIndex);
              }}
              themeColor={themeColor}
              currentStep={currentStepIndex}
              totalSteps={timeline.length}
              breakpointCount={breakpoints.size}
            />
            </Suspense>

            <Suspense fallback={null}><TemplatePalette
              isOpen={templateMenuOpen}
              onClose={() => setTemplateMenuOpen(false)}
              templates={templates}
              onSelect={handleTemplateSelect}
              language={language}
            /></Suspense>

            {inputOpen && <ProgramInput language={language} line={readLine} value={stdin ?? ''}
              localCpp={language === 'c++' && settings.cppCompiler === 'wasm'}
              close={() => setInputOpen(false)} run={text => {
                setStdin(text);
                setInputOpen(false);
                void runProgram(text);
              }} />}
            <Suspense fallback={null}><SettingsModal
              isOpen={isSettingsOpen}
              onClose={() => setIsSettingsOpen(false)}
              settings={settings}
              onUpdateSettings={setSettings}
              activeThemeColor={themeColor}
            /></Suspense>

            {/* Snapshots Drawer */}
            <Suspense fallback={null}><SnapshotsDrawer
              isOpen={snapshotsOpen}
              onClose={() => setSnapshotsOpen(false)}
              snapshots={snapshots}
              currentCode={code}
              currentLanguage={language}
              themeColor={themeColor}
              onSave={saveSnapshot}
              onLoad={(snap) => {
                clearExecution();
                setStdin(null);
                syncUrl("editor", snap.language as AppLanguage);
                setCode(snap.code);
                saveDraft(normalizeLanguage(snap.language), snap.code);
                controls.setBreakpointLines([]);
                setMobileWorkspaceView('code');
                setLanguage(snap.language as AppLanguage);
                setSnapshotsOpen(false);
                setIsPlaying(false);
              }}
              onDelete={deleteSnapshot}
            /></Suspense>
          </motion.div>

        )}
      </AnimatePresence>
    </div>
  );
};

export default App;

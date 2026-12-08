'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  CheckCircle2,
  Code2,
  FilePlus2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';

const CodeMirror = dynamic(() => import('@uiw/react-codemirror'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center text-xs font-mono text-zinc-500">
      Initializing Code Editor...
    </div>
  ),
});

export interface ProjectFile {
  path: string;
  language: 'html' | 'css' | 'javascript';
  content: string;
}

export interface TestCaseSpec {
  id: string;
  name: string;
  description?: string;
  assertion_js?: string;
  is_hidden?: boolean;
  weight?: number;
}

export interface TestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  error?: string;
}

interface Props {
  initialFiles: ProjectFile[];
  starterFiles?: ProjectFile[];
  testCases?: TestCaseSpec[];
  onAutosave?: (files: ProjectFile[]) => void;
  onChange?: (files: ProjectFile[], lastTestResults: TestCaseResult[]) => void;
  readOnly?: boolean;
  heightClass?: string;
}

function inferLanguage(path: string): 'html' | 'css' | 'javascript' {
  const lower = path.toLowerCase();
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'javascript';
  return 'html';
}

export function buildBundledSandboxSrcDoc(
  files: ProjectFile[],
  runId: string,
  testCases: TestCaseSpec[] = []
): string {
  const entryHtml =
    files.find((f) => f.path.toLowerCase() === 'index.html')?.content ||
    files.find((f) => f.language === 'html')?.content ||
    '<!DOCTYPE html><html><body></body></html>';

  // Map CSS & JS files by normalized filename so relative <link href="style.css"> & <script src="script.js"> resolve cleanly inside srcDoc
  const cssMap = new Map<string, string>();
  const jsMap = new Map<string, string>();

  for (const f of files) {
    const clean = f.path.replace(/^\.?\//, '');
    if (f.language === 'css' || clean.endsWith('.css')) {
      cssMap.set(clean, f.content);
    } else if (f.language === 'javascript' || clean.endsWith('.js')) {
      jsMap.set(clean, f.content);
    }
  }

  let processedHtml = entryHtml;
  const injectedCss = new Set<string>();
  const injectedJs = new Set<string>();

  // Replace matching <link rel="stylesheet" href="...">
  processedHtml = processedHtml.replace(
    /<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi,
    (fullMatch, href) => {
      const cleanHref = String(href).replace(/^\.?\//, '');
      if (cssMap.has(cleanHref)) {
        injectedCss.add(cleanHref);
        return `<style data-file="${cleanHref}">\n${cssMap.get(cleanHref)}\n</style>`;
      }
      return fullMatch;
    }
  );

  // Replace matching <script src="..."></script>
  processedHtml = processedHtml.replace(
    /<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (fullMatch, src) => {
      const cleanSrc = String(src).replace(/^\.?\//, '');
      if (jsMap.has(cleanSrc)) {
        injectedJs.add(cleanSrc);
        return `<script data-file="${cleanSrc}">\n${jsMap.get(cleanSrc)}\n</script>`;
      }
      return fullMatch;
    }
  );

  // Inject any remaining CSS files not explicitly linked
  let extraStyles = '';
  cssMap.forEach((code, name) => {
    if (!injectedCss.has(name)) {
      extraStyles += `<style data-file="${name}">\n${code}\n</style>\n`;
    }
  });

  // Inject any remaining JS files not explicitly linked
  let extraScripts = '';
  jsMap.forEach((code, name) => {
    if (!injectedJs.has(name)) {
      extraScripts += `<script data-file="${name}">\n${code}\n</script>\n`;
    }
  });

  // Strict CSP locking network & external exfiltration while allowing inline styles/scripts inside isolated opaque sandbox
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: https:; font-src data:; connect-src 'none';" />`;

  const bridgeScript = `
<script>
(function() {
  const RUN_ID = ${JSON.stringify(runId)};
  function send(type, payload) {
    try {
      parent.postMessage({ source: 'vektor-sandbox', runId: RUN_ID, type: type, payload: payload }, '*');
    } catch (_) {}
  }

  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;

  function fmt(args) {
    return Array.from(args).map(a => {
      if (typeof a === 'object') {
        try { return JSON.stringify(a); } catch (_) { return String(a); }
      }
      return String(a);
    }).join(' ');
  }

  console.log = function() { send('console', { level: 'log', text: fmt(arguments) }); origLog.apply(console, arguments); };
  console.warn = function() { send('console', { level: 'warn', text: fmt(arguments) }); origWarn.apply(console, arguments); };
  console.error = function() { send('console', { level: 'error', text: fmt(arguments) }); origError.apply(console, arguments); };

  window.addEventListener('error', function(ev) {
    send('console', { level: 'error', text: (ev.message || 'Runtime Error') + (ev.lineno ? ' (line ' + ev.lineno + ')' : '') });
  });
  window.addEventListener('unhandledrejection', function(ev) {
    send('console', { level: 'error', text: 'Unhandled Promise Rejection: ' + String(ev.reason) });
  });

  window.addEventListener('load', async function() {
    const specs = ${JSON.stringify(testCases || [])};
    if (!specs.length) return;
    const results = [];
    for (const tc of specs) {
      try {
        const fn = new Function(tc.assertion_js || 'return false;');
        const out = await Promise.resolve(fn());
        results.push({ id: tc.id, name: tc.name, passed: Boolean(out) });
      } catch (err) {
        results.push({ id: tc.id, name: tc.name, passed: false, error: err && err.message ? err.message : String(err) });
      }
    }
    send('test_results', results);
  });
})();
</script>`;

  if (/<head\b[^>]*>/i.test(processedHtml)) {
    processedHtml = processedHtml.replace(
      /<head\b[^>]*>/i,
      (m) => `${m}\n${cspMeta}\n${bridgeScript}\n${extraStyles}`
    );
  } else {
    processedHtml = `${cspMeta}\n${bridgeScript}\n${extraStyles}\n${processedHtml}`;
  }

  if (extraScripts) {
    if (/<\/body>/i.test(processedHtml)) {
      processedHtml = processedHtml.replace(/<\/body>/i, `${extraScripts}\n</body>`);
    } else {
      processedHtml += `\n${extraScripts}`;
    }
  }

  return processedHtml;
}

export default function MultiFilePlayground({
  initialFiles,
  starterFiles,
  testCases = [],
  onAutosave,
  onChange,
  readOnly = false,
  heightClass = 'h-[560px]',
}: Props) {
  const [files, setFiles] = useState<ProjectFile[]>(initialFiles);
  const [activePath, setActivePath] = useState<string>(initialFiles[0]?.path || 'index.html');
  const [logs, setLogs] = useState<Array<{ level: string; text: string }>>([]);
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [bottomTab, setBottomTab] = useState<'console' | 'tests'>(testCases.length > 0 ? 'tests' : 'console');
  const [liveMode, setLiveMode] = useState<boolean>(true);
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [runNonce, setRunNonce] = useState<number>(1);
  const [newFileName, setNewFileName] = useState<string>('');
  const [showAddFile, setShowAddFile] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const runId = useMemo(() => `run-${runNonce}`, [runNonce]);
  const activeFile = files.find((f) => f.path === activePath) || files[0];

  const srcDoc = useMemo(
    () => buildBundledSandboxSrcDoc(files, runId, testCases),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveMode ? files : runNonce, runId, testCases]
  );

  // Listen for isolated iframe console & test case postMessage telemetry
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'vektor-sandbox' || data.runId !== runId) return;
      if (data.type === 'console') {
        setLogs((prev) => [...prev.slice(-99), data.payload]);
      } else if (data.type === 'test_results') {
        setTestResults(data.payload || []);
        onChange?.(files, data.payload || []);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [runId, files, onChange]);

  // Debounced autosave
  const autosaveTimer = useRef<NodeJS.Timeout | null>(null);
  const triggerChange = useCallback(
    (nextFiles: ProjectFile[]) => {
      setFiles(nextFiles);
      onChange?.(nextFiles, testResults);
      if (!readOnly && onAutosave) {
        if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
        autosaveTimer.current = setTimeout(() => {
          onAutosave(nextFiles);
          setLastSavedAt(new Date().toLocaleTimeString());
        }, 1200);
      }
    },
    [onAutosave, onChange, readOnly, testResults]
  );

  const handleManualRun = () => {
    setLogs([]);
    setRunNonce((n) => n + 1);
  };

  const handleReset = () => {
    const base = starterFiles && starterFiles.length ? starterFiles : initialFiles;
    setLogs([]);
    setFiles(base);
    setActivePath(base[0]?.path || 'index.html');
    setRunNonce((n) => n + 1);
    onChange?.(base, []);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFileName.trim().replace(/[^a-zA-Z0-9._/-]/g, '');
    if (!cleaned) return;
    if (files.some((f) => f.path.toLowerCase() === cleaned.toLowerCase())) return;
    const lang = inferLanguage(cleaned);
    const next: ProjectFile[] = [
      ...files,
      {
        path: cleaned,
        language: lang,
        content:
          lang === 'css'
            ? `/* ${cleaned} */\n`
            : lang === 'javascript'
            ? `// ${cleaned}\n`
            : `<!-- ${cleaned} -->\n`,
      },
    ];
    triggerChange(next);
    setActivePath(cleaned);
    setNewFileName('');
    setShowAddFile(false);
  };

  const handleDeleteFile = (pathToRemove: string) => {
    if (files.length <= 1) return;
    const next = files.filter((f) => f.path !== pathToRemove);
    triggerChange(next);
    if (activePath === pathToRemove) {
      setActivePath(next[0].path);
    }
  };

  const cmExtensions = useMemo(() => {
    if (!activeFile) return [javascript()];
    if (activeFile.language === 'html') return [html()];
    if (activeFile.language === 'css') return [css()];
    return [javascript()];
  }, [activeFile]);

  return (
    <div
      className={`${
        fullscreen ? 'fixed inset-3 z-50' : `relative w-full ${heightClass}`
      } flex flex-col rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0d0d10] overflow-hidden shadow-sm`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#121024]">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Code2 className="w-4 h-4 text-emerald-500 shrink-0 mr-1" />
          {files.map((file) => {
            const active = file.path === activeFile?.path;
            return (
              <div
                key={file.path}
                className={`group flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono cursor-pointer border transition-colors ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70'
                }`}
                onClick={() => setActivePath(file.path)}
              >
                <span>{file.path}</span>
                {!readOnly && files.length > 1 && file.path !== 'index.html' && (
                  <button
                    type="button"
                    title="Delete file"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDeleteFile(file.path);
                    }}
                    className="opacity-60 hover:opacity-100 hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {!readOnly && (
            <>
              {showAddFile ? (
                <form onSubmit={handleCreateFile} className="flex items-center gap-1 ml-1">
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="utils.js"
                    className="px-2 py-0.5 text-xs font-mono rounded bg-zinc-900 border border-zinc-700 text-zinc-100 w-28 focus:outline-none focus:border-emerald-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 text-xs bg-emerald-600 text-white rounded"
                  >
                    Add
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddFile(true)}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  title="Create new file"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>New File</span>
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {lastSavedAt && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500">
              <Save className="w-3 h-3 text-emerald-500" /> Saved {lastSavedAt}
            </span>
          )}

          <label className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={liveMode}
              onChange={(e) => setLiveMode(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            Live
          </label>

          <button
            type="button"
            onClick={handleManualRun}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold btn-violet-glow text-white transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Run
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={handleReset}
              title="Reset starter files"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#191534] text-zinc-600 dark:text-zinc-300 hover:border-emerald-400"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            title="Toggle Fullscreen"
            className="inline-flex items-center p-1 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Split Editor + Isolated Sandbox Preview */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-zinc-800">
        {/* CodeMirror Editor */}
        <div className="h-full overflow-auto bg-[#1e1e24] text-sm">
          {activeFile && (
            <CodeMirror
              value={activeFile.content}
              height="100%"
              theme="dark"
              editable={!readOnly}
              extensions={cmExtensions}
              onChange={(val) => {
                if (readOnly) return;
                const updated = files.map((f) =>
                  f.path === activeFile.path ? { ...f, content: val } : f
                );
                triggerChange(updated);
              }}
              basicSetup={{
                lineNumbers: true,
                foldGutter: true,
                autocompletion: true,
                bracketMatching: true,
                highlightActiveLine: true,
              }}
              className="h-full font-mono text-[13px]"
            />
          )}
        </div>

        {/* Right Side: Sandboxed Live Preview + Console/Tests */}
        <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#090814]">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-[#121216] text-[11px] font-mono text-zinc-500">
            <span>SANDBOXED PREVIEW (ISOLATED ORIGIN)</span>
            <span className="inline-flex items-center gap-1 text-emerald-500">
              <ShieldCheck className="w-3.5 h-3.5" /> CSP Locked
            </span>
          </div>

          <div className="flex-1 min-h-[180px] bg-white relative">
            {/* Crucial security boundary: sandbox="allow-scripts" WITHOUT allow-same-origin isolates cookies, storage & parent DOM */}
            <iframe
              key={runId}
              title="Isolated Student Code Sandbox"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className="w-full h-full border-0 bg-white"
            />
          </div>

          {/* Console & Spec Test Runner Output */}
          <div className="h-40 border-t border-zinc-200 dark:border-zinc-800 flex flex-col bg-zinc-950 text-zinc-200">
            <div className="flex items-center justify-between px-3 py-1 border-b border-zinc-800 text-xs font-mono">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBottomTab('console')}
                  className={`inline-flex items-center gap-1 py-0.5 ${
                    bottomTab === 'console' ? 'text-emerald-400 font-semibold' : 'text-zinc-500'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" /> Console ({logs.length})
                </button>
                {testCases.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBottomTab('tests')}
                    className={`inline-flex items-center gap-1 py-0.5 ${
                      bottomTab === 'tests' ? 'text-emerald-400 font-semibold' : 'text-zinc-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Spec Checks (
                    {testResults.filter((r) => r.passed).length}/{testCases.length})
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-[11px] text-zinc-500 hover:text-zinc-300"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 font-mono text-xs space-y-1">
              {bottomTab === 'console' ? (
                logs.length === 0 ? (
                  <div className="text-zinc-600">Console output ready.</div>
                ) : (
                  logs.map((l, i) => (
                    <div
                      key={i}
                      className={
                        l.level === 'error'
                          ? 'text-red-400'
                          : l.level === 'warn'
                          ? 'text-amber-300'
                          : 'text-zinc-300'
                      }
                    >
                      [{l.level.toUpperCase()}] {l.text}
                    </div>
                  ))
                )
              ) : (
                <div className="space-y-1.5">
                  {testCases.map((tc) => {
                    const res = testResults.find((r) => r.id === tc.id);
                    return (
                      <div
                        key={tc.id}
                        className="flex items-start justify-between gap-2 px-2 py-1 rounded bg-zinc-900/80 border border-zinc-800/80"
                      >
                        <div className="flex items-center gap-2">
                          {res?.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                          )}
                          <span>{tc.is_hidden ? 'Hidden Edge-Case Check' : tc.name}</span>
                        </div>
                        <span
                          className={`text-[11px] ${
                            res?.passed ? 'text-emerald-400' : 'text-zinc-500'
                          }`}
                        >
                          {res ? (res.passed ? 'PASS' : res.error || 'FAIL') : 'PENDING'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

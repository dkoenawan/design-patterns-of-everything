import { lazy, Suspense, useEffect, useRef, useState } from 'react';

// Sandpack is ~620 kB of JavaScript, so it is fetched only when the
// playground comes within a screen of the viewport, not on page load.
const SandpackFrame = lazy(() => import('./SandpackFrame'));

/** Editor and output pane height, in px. */
const PANE_HEIGHT = 380;

interface SandpackPlaygroundProps {
  files: Record<string, string>;
  /** File shown first, and the first one run. */
  entry?: string;
  title?: string;
}

/**
 * Each template's bundler entry. The playground owns this file (it is never
 * shown as a tab) and points it at whichever example tab is open, so the
 * "before" and "after" files both run, one at a time.
 *
 * - `.ts` examples are scripts whose output is `console.log`, so they run in
 *   `vanilla-ts` and the right-hand pane is a console.
 * - `.tsx` examples `export default` a React component, so they run in
 *   `react-ts` and the right-hand pane is the rendered preview.
 */
const RUNNERS = {
  'vanilla-ts': {
    path: '/index.ts',
    code: (mod: string) => `import "${mod}";\n`,
  },
  'react-ts': {
    path: '/index.tsx',
    // No StrictMode: its double render would inflate the render counts the
    // state-management example displays.
    code: (mod: string) =>
      `import { createRoot } from "react-dom/client";\n` +
      `import App from "${mod}";\n\n` +
      `createRoot(document.getElementById("root")!).render(<App />);\n`,
  },
} as const;

type Template = keyof typeof RUNNERS;

const templateFor = (entry: string): Template =>
  entry.endsWith('.tsx') ? 'react-ts' : 'vanilla-ts';

/** "/after.ts" → "./after" */
const toModule = (path: string) => '.' + path.replace(/\.tsx?$/, '');

// Celestial Atlas theme mapped to Sandpack's custom theme format.
const atlasTheme = {
  colors: {
    surface1: '#0d1120',
    surface2: '#141928',
    surface3: '#1c2235',
    clickable: '#a39570',
    base: '#e8dcb8',
    disabled: '#5a4f33',
    hover: '#d4b15e',
    accent: '#d4b15e',
    error: '#c46a55',
    errorSurface: '#2a1515',
  },
  syntax: {
    plain: '#e8dcb8',
    comment: { color: '#5a4f33', fontStyle: 'italic' as const },
    keyword: '#d4b15e',
    tag: '#7aa3d4',
    punctuation: '#a39570',
    definition: '#f1d98a',
    property: '#9ec48a',
    static: '#c8a4d4',
    string: '#9ec48a',
  },
  font: {
    body: "'JetBrains Mono', 'Courier New', monospace",
    mono: "'JetBrains Mono', 'Courier New', monospace",
    size: '13px',
    lineHeight: '1.6',
  },
};

export default function SandpackPlayground({
  files,
  entry = '/index.ts',
  title,
}: SandpackPlaygroundProps) {
  const template = templateFor(entry);
  const runner = RUNNERS[template];
  const visibleFiles = Object.keys(files);
  const near = useNearViewport<HTMLDivElement>();
  return (
    <div style={wrapStyle} ref={near.ref}>
      {title && <p style={labelStyle}>{title}</p>}
      {near.reached ? (
        <Suspense fallback={<Placeholder />}>
          <SandpackFrame
            files={{ ...files, [runner.path]: runner.code(toModule(entry)) }}
            visibleFiles={visibleFiles}
            entry={entry}
            template={template}
            runnerPath={runner.path}
            runnerCode={runActiveFile[template]}
            theme={atlasTheme}
            height={PANE_HEIGHT}
          />
        </Suspense>
      ) : (
        <Placeholder />
      )}
    </div>
  );
}

// Stable per template, so the frame's tab-switch effect does not re-run on
// every render.
const runActiveFile = {
  'vanilla-ts': (path: string) => RUNNERS['vanilla-ts'].code(toModule(path)),
  'react-ts': (path: string) => RUNNERS['react-ts'].code(toModule(path)),
};

/**
 * True once the element is within one viewport height of the screen, and
 * stays true. Falls back to true where IntersectionObserver is missing.
 */
function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null);
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reached) return;
    if (typeof IntersectionObserver === 'undefined') {
      setReached(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setReached(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reached]);
  return { ref, reached };
}

/** Holds the playground's space until Sandpack arrives, so nothing jumps. */
function Placeholder() {
  return (
    <div style={placeholderStyle} aria-busy="true">
      Loading the live example…
    </div>
  );
}

const wrapStyle: React.CSSProperties = {
  margin: '32px 0',
  fontFamily: "'JetBrains Mono', monospace",
};

const labelStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace",
  fontStyle: 'normal',
  fontSize: '10px',
  letterSpacing: '2px',
  textTransform: 'uppercase',
  color: '#a39570',
  marginBottom: '10px',
};

const placeholderStyle: React.CSSProperties = {
  height: PANE_HEIGHT,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '0.5px solid rgba(212,177,94,0.35)',
  background: '#0d1120',
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: '11px',
  letterSpacing: '1px',
  color: '#a39570',
};

import { useEffect } from 'react';
import {
  SandpackProvider,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  SandpackLayout,
  useSandpack,
} from '@codesandbox/sandpack-react';
import type { SandpackTheme } from '@codesandbox/sandpack-react';

/**
 * The Sandpack half of SandpackPlayground. It sits in its own module because
 * @codesandbox/sandpack-react is ~620 kB, and SandpackPlayground only imports
 * this when the playground nears the viewport.
 */
export interface SandpackFrameProps {
  /** Example files plus the hidden runner file. */
  files: Record<string, string>;
  /** Example files only: the tabs the reader sees. */
  visibleFiles: string[];
  entry: string;
  template: 'vanilla-ts' | 'react-ts';
  runnerPath: string;
  /** Runner source that imports the given module path. */
  runnerCode: (path: string) => string;
  theme: SandpackTheme;
  height: number;
}

/** Re-points the runner at the open tab whenever the reader switches tabs. */
function RunActiveFile({
  files,
  runnerPath,
  runnerCode,
}: Pick<SandpackFrameProps, 'runnerPath' | 'runnerCode'> & { files: string[] }) {
  const { sandpack } = useSandpack();
  const { activeFile, updateFile } = sandpack;
  useEffect(() => {
    if (!files.includes(activeFile)) return;
    const code = runnerCode(activeFile);
    if (sandpack.files[runnerPath]?.code !== code) updateFile(runnerPath, code);
    // sandpack.files is read only to skip redundant updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile, runnerPath, runnerCode, updateFile, files]);
  return null;
}

export default function SandpackFrame({
  files,
  visibleFiles,
  entry,
  template,
  runnerPath,
  runnerCode,
  theme,
  height,
}: SandpackFrameProps) {
  return (
    <SandpackProvider
      files={files}
      theme={theme}
      template={template}
      options={{ activeFile: entry, visibleFiles }}
    >
      <RunActiveFile files={visibleFiles} runnerPath={runnerPath} runnerCode={runnerCode} />
      <SandpackLayout style={{ borderRadius: 0, border: '0.5px solid rgba(212,177,94,0.35)' }}>
        <SandpackCodeEditor showLineNumbers showTabs style={{ height }} />
        {template === 'react-ts' ? (
          <SandpackPreview style={{ height }} showOpenInCodeSandbox={false} />
        ) : (
          <SandpackConsole standalone resetOnPreviewRestart showSyntaxError style={{ height }} />
        )}
      </SandpackLayout>
    </SandpackProvider>
  );
}

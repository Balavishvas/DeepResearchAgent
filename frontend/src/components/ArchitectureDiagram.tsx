import { useEffect, useId, useState, type FormEvent } from 'react';
import { Download, LoaderCircle, Workflow } from 'lucide-react';
import { generateArchitecture } from '../services/api';

const EXAMPLE_PROMPT = 'Show how a research dashboard sends a topic to a FastAPI backend, plans subqueries, searches and reads sources, streams a report, and saves it in SQLite.';
const EXAMPLE_SOURCE = `flowchart TB
    User(["Researcher"]) --> Web["React dashboard"]
    subgraph backend ["FastAPI backend"]
        API["Research WebSocket"] --> Planner["Query planner"]
        Planner --> Search["Web search"]
        Search --> Reader["Source reader"]
        Reader --> Synthesis["Report synthesis"]
    end
    Web -->|"Submit topic"| API
    Search -->|"Find pages"| Sources["Web sources"]
    Sources -->|"Read pages"| Reader
    Synthesis -->|"Stream report"| Web
    Synthesis -->|"Save report"| DB[("SQLite")]`;

const actionClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink-border-subtle px-3 py-2 text-sm font-semibold hover:bg-paper-subtle disabled:cursor-not-allowed disabled:opacity-50';
const flowchartHeader = /^(\s*(?:flowchart|graph)[ \t]+)(TB|TD|LR|RL|BT)\b/;

let renderer: Promise<typeof import('mermaid').default> | undefined;

function loadRenderer() {
  renderer ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      htmlLabels: false,
      fontFamily: 'Arial, sans-serif',
      theme: 'base',
      themeVariables: {
        primaryColor: '#fff2e8',
        primaryTextColor: '#1c1917',
        primaryBorderColor: '#c2410c',
        lineColor: '#574a43',
        clusterBkg: '#f8f6f3',
        clusterBorder: '#b9aba1',
        edgeLabelBackground: '#ffffff',
      },
      flowchart: { useMaxWidth: false },
    });
    return mermaid;
  }).catch((error) => {
    renderer = undefined;
    throw error;
  });
  return renderer;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ArchitectureDiagram({ onOpenSettings }: { onOpenSettings: () => void }) {
  const renderId = `architecture-${useId().replace(/[^a-z0-9-]/gi, '')}`;
  const [prompt, setPrompt] = useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [preview, setPreview] = useState<{ source: string; url: string; svg: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [exportMessage, setExportMessage] = useState('');
  const currentPreview = source === preview?.source ? preview : null;
  const direction = source.match(flowchartHeader)?.[2];
  const horizontal = direction === 'LR' || direction === 'RL';

  useEffect(() => {
    setPreview(null);
    setPreviewError('');
    if (!source.trim()) return;

    let cancelled = false;
    let url: string | undefined;
    const timer = window.setTimeout(async () => {
      try {
        if (!flowchartHeader.test(source) ||
            /%%\{|@\s*\{/.test(source) || source.length > 12000) {
          throw new Error('Use a Mermaid flowchart with a direction and plain text labels.');
        }
        const mermaid = await loadRenderer();
        if (cancelled) return;
        const { svg } = await mermaid.render(renderId, source);
        if (cancelled) return;
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        url = URL.createObjectURL(blob);
        setPreview({ source, url, svg });
      } catch {
        if (!cancelled) setPreviewError('Could not render this flowchart. Check the Mermaid source and try again.');
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, renderId]);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isGenerating || prompt.trim().length < 3) return;
    setIsGenerating(true);
    setGenerationError('');
    setExportMessage('');
    try {
      const diagram = await generateArchitecture(prompt.trim());
      setTitle(diagram.title);
      setSource(diagram.source);
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Could not generate the diagram.');
    } finally {
      setIsGenerating(false);
    }
  }

  function loadExample() {
    setPrompt(EXAMPLE_PROMPT);
    setTitle('Deep Research Agent architecture');
    setSource(EXAMPLE_SOURCE);
    setGenerationError('');
    setExportMessage('');
  }

  function changeDirection(next: 'LR' | 'TB') {
    setSource((current) => current.replace(flowchartHeader, (_header, prefix: string) => prefix + next));
    setExportMessage('');
  }

  const filename = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'architecture-diagram';

  async function exportPng() {
    if (!currentPreview) return;
    try {
      const image = new Image();
      image.src = currentPreview.url;
      await image.decode();
      const scale = Math.min(2, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) download(blob, `${filename}.png`);
        else setExportMessage('Could not export PNG. Try downloading SVG.');
      }, 'image/png');
    } catch {
      setExportMessage('Could not export PNG. Try downloading SVG.');
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <div className="no-print">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">Architecture Diagram</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Describe your system to generate a Mermaid flowchart you can edit and insert into a report.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="no-print rounded-xl border border-ink-border-subtle bg-paper-card p-4 sm:p-5">
        <label htmlFor="architecture-prompt" className="mb-2 block text-sm font-semibold">Describe the system</label>
        <textarea
          id="architecture-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="For example, draw a library system with a student portal, catalog service, borrowing service, and database. Show the flow from search to checkout."
          maxLength={4000}
          rows={4}
          className="w-full rounded-lg border border-ink-border-subtle bg-paper p-3 text-sm leading-relaxed placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-accent"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={isGenerating || prompt.trim().length < 3} className="editorial-btn-accent inline-flex items-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50">
            {isGenerating ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Workflow className="h-4 w-4" />}
            {isGenerating ? 'Generating diagram…' : 'Generate diagram'}
          </button>
          <button type="button" disabled={isGenerating} onClick={loadExample} className={actionClass}>Load example</button>
        </div>
        {generationError && (
          <div role="alert" className="mt-3 text-sm text-accent">
            {generationError}{' '}
            <button type="button" onClick={onOpenSettings} className="font-semibold underline">Open Settings</button>
          </div>
        )}
      </form>

      {title && (
        <div className="space-y-4">
          <div className="architecture-page min-w-0 overflow-hidden rounded-xl border border-ink-border-subtle bg-paper-card" data-orientation={horizontal ? 'landscape' : 'portrait'}>
            <div className="architecture-page-header flex flex-wrap items-center justify-between gap-2 border-b border-ink-border-subtle p-4">
              <h2 className="font-semibold">{title}</h2>
              <div className="no-print flex flex-wrap gap-2">
                <div role="group" aria-label="Diagram orientation" className="inline-flex rounded-lg border border-ink-border-subtle bg-paper-subtle p-0.5">
                  <button type="button" aria-pressed={Boolean(direction && horizontal)} disabled={!direction}
                    onClick={() => changeDirection('LR')} className="rounded-md px-2 py-1.5 text-sm font-semibold aria-pressed:bg-paper-card aria-pressed:text-accent disabled:opacity-50">
                    Horizontal
                  </button>
                  <button type="button" aria-pressed={Boolean(direction && !horizontal)} disabled={!direction}
                    onClick={() => changeDirection('TB')} className="rounded-md px-2 py-1.5 text-sm font-semibold aria-pressed:bg-paper-card aria-pressed:text-accent disabled:opacity-50">
                    Vertical
                  </button>
                </div>
                {currentPreview ? (
                  <a className={actionClass} href={currentPreview.url} download={`${filename}.svg`}
                    onClick={() => setExportMessage('SVG download requested. If your browser blocks it, use Copy SVG.')}>
                    <Download className="h-4 w-4" aria-hidden="true" /> SVG
                  </a>
                ) : <button type="button" disabled className={actionClass}>SVG</button>}
                <button type="button" className={actionClass} disabled={!currentPreview} onClick={async () => {
                  if (!currentPreview) return;
                  try {
                    await navigator.clipboard.writeText(currentPreview.svg);
                    setExportMessage('SVG copied. Paste into a text file and save it with the .svg extension.');
                  } catch {
                    setExportMessage('Clipboard unavailable. Use the SVG link to save the image.');
                  }
                }}>Copy SVG</button>
                <button type="button" className={actionClass} disabled={!currentPreview} onClick={exportPng}>
                  <Download className="h-4 w-4" aria-hidden="true" /> PNG
                </button>
                <button type="button" className={actionClass} disabled={!currentPreview} onClick={() => window.print()}>
                  Print / PDF
                </button>
              </div>
            </div>
            {currentPreview ? (
              <div className="architecture-figure bg-white p-4 sm:p-6">
                <img src={currentPreview.url} alt={title} className="mx-auto h-auto max-h-[70vh] w-full object-contain" />
              </div>
            ) : (
              <p className="p-5 text-sm text-ink-muted" role="status">
                {previewError || (source.trim() ? 'Rendering preview…' : 'Enter Mermaid source to preview the diagram.')}
              </p>
            )}
          </div>
          <p role="status" className="no-print text-sm text-ink-muted">{exportMessage}</p>
          <details className="no-print min-w-0 rounded-xl border border-ink-border-subtle bg-paper-card p-4">
            <summary className="cursor-pointer font-semibold">Edit Mermaid source</summary>
            <label htmlFor="architecture-source" className="sr-only">Mermaid source</label>
            <textarea
              id="architecture-source"
              value={source}
              onChange={(event) => { setSource(event.target.value); setExportMessage(''); }}
              maxLength={12000}
              rows={14}
              spellCheck={false}
              className="mt-3 block w-full resize-y rounded-lg border border-ink-border-subtle bg-paper p-3 font-mono text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-accent"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className={actionClass} disabled={!source.trim()} onClick={async () => {
                try {
                  await navigator.clipboard.writeText(source);
                  setExportMessage('Mermaid source copied.');
                } catch {
                  setExportMessage('Could not access the clipboard. You can select and copy the source above.');
                }
              }}>Copy Mermaid</button>

            </div>
          </details>
        </div>
      )}
    </section>
  );
}

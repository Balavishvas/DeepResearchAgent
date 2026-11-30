import React, { useState, useEffect, useRef } from 'react';
import { Header, ThemeName } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ResearchInput } from './components/ResearchInput';
import { LiveProgress } from './components/LiveProgress';
import { SourcesGrid } from './components/SourcesGrid';
import { ReportView } from './components/ReportView';
import { SettingsModal } from './components/SettingsModal';
import { TemplatesModal } from './components/TemplatesModal';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { 
  Report, 
  Source, 
  SystemSettings, 
  ReportType, 
  ToneType, 
  DepthType, 
  SearchEngineType 
} from './types';
import { 
  fetchReports, 
  fetchReport, 
  deleteReportApi, 
  fetchSettings, 
  ResearchWebSocket 
} from './services/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { AlertCircle } from 'lucide-react';

export function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const [currentTheme, setCurrentTheme] = useState<ThemeName>(() => {
    const savedTheme = localStorage.getItem('theme_preference');
    return savedTheme === 'black' || savedTheme === 'dark' ? 'black' : 'orange';
  });

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [architectureOpen, setArchitectureOpen] = useState(false);

  // Active research session state
  const [isResearching, setIsResearching] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>('idle');
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [liveSubqueries, setLiveSubqueries] = useState<string[]>([]);
  const [liveSources, setLiveSources] = useState<Source[]>([]);
  const [liveReportContent, setLiveReportContent] = useState<string>('');
  const [activeTopic, setActiveTopic] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<ResearchWebSocket | null>(null);

  useEffect(() => {
    loadReports();
    loadSettings();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = currentTheme;
    localStorage.setItem('theme_preference', currentTheme);
  }, [currentTheme]);

  const loadReports = async () => {
    try {
      const data = await fetchReports();
      setReports(data);
    } catch (err) {
      console.error('Failed to load reports', err);
    }
  };

  const loadSettings = async () => {
    try {
      const data = await fetchSettings();
      setSettings(data);
    } catch (err) {
      console.error('Failed to load settings', err);
    }
  };

  const handleSelectReport = async (id: string) => {
    if (isResearching) return;
    try {
      const report = await fetchReport(id);
      setArchitectureOpen(false);
      setActiveReport(report);
      setLiveReportContent('');
      setLiveSources([]);
      setLiveLogs([]);
      setLiveSubqueries([]);
      setLiveStatus('completed');
    } catch (err) {
      console.error('Failed to load report', err);
    }
  };

  const handleDeleteReport = async (id: string) => {
    try {
      await deleteReportApi(id);
      if (activeReport?.id === id) {
        setActiveReport(null);
      }
      loadReports();
    } catch (err) {
      console.error('Failed to delete report', err);
    }
  };

  const handleStartResearch = async (params: {
    topic: string;
    report_type: ReportType;
    tone: ToneType;
    depth: DepthType;
    search_engine: SearchEngineType;
  }) => {
    if (isResearching) return;

    setArchitectureOpen(false);
    setIsResearching(true);
    setActiveReport(null);
    setActiveTopic(params.topic);
    setLiveStatus('planning');
    setLiveLogs([`Analyzing research inquiry "${params.topic}"...`]);
    setLiveSubqueries([]);
    setLiveSources([]);
    setLiveReportContent('');
    setErrorMessage(null);

    const ws = new ResearchWebSocket(
      (event) => {
        handleWsEvent(event);
      },
      (err) => {
        console.error('WebSocket error:', err);
        setErrorMessage('Connection error occurred during research session.');
        setIsResearching(false);
      }
    );

    wsRef.current = ws;

    try {
      await ws.connect();
      ws.send({
        action: 'start',
        topic: params.topic,
        report_type: params.report_type,
        tone: params.tone,
        depth: params.depth,
        search_engine: params.search_engine,
      });
    } catch (err) {
      console.error('Failed to connect to research agent', err);
      setErrorMessage('Could not establish connection to Deep Research Agent backend.');
      setIsResearching(false);
    }
  };

  const handleWsEvent = (event: any) => {
    const { type, data } = event;

    switch (type) {
      case 'status':
        setLiveStatus(data);
        break;
      case 'log':
        setLiveLogs((prev) => [...prev, data]);
        break;
      case 'subqueries':
        setLiveSubqueries(data);
        break;
      case 'source_found':
        setLiveSources((prev) => [...prev, data]);
        break;
      case 'report_chunk':
        setLiveReportContent((prev) => prev + data);
        break;
      case 'done':
        setIsResearching(false);
        setActiveReport(data);
        loadReports();
        break;
      case 'error':
        setErrorMessage(data);
        setIsResearching(false);
        break;
      default:
        break;
    }
  };

  const handleNewResearch = () => {
    if (isResearching) return;
    setArchitectureOpen(false);
    setActiveReport(null);
    setLiveReportContent('');
    setLiveSources([]);
    setLiveLogs([]);
    setLiveSubqueries([]);
    setLiveStatus('idle');
    setErrorMessage(null);
  };

  const currentWordCount = liveReportContent
    ? liveReportContent.split(/\s+/).filter(Boolean).length
    : activeReport?.stats?.total_words || 0;

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col font-sans">
      {/* Top Header */}
      <Header
        onNewResearch={handleNewResearch}
        onOpenArchitecture={() => setArchitectureOpen(true)}
        architectureOpen={architectureOpen}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        settings={settings}
        sidebarOpen={sidebarOpen}
        isResearching={isResearching}
        currentTheme={currentTheme}
        onSelectTheme={setCurrentTheme}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar (Notebook) */}
        <Sidebar
          reports={reports}
          activeReportId={activeReport?.id || null}
          onSelectReport={handleSelectReport}
          onDeleteReport={handleDeleteReport}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        {/* Main Canvas */}
        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="architecture-workspace" hidden={!architectureOpen}>
            <ArchitectureDiagram onOpenSettings={() => setSettingsOpen(true)} />
          </div>

          {!architectureOpen && errorMessage && (
            <div className="max-w-3xl mx-auto mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-800">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <h4 className="font-mono text-xs font-bold uppercase tracking-wider">Error Encountered</h4>
                <p className="text-xs mt-1">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* 1. Research in Progress View */}
          {isResearching && (
            <div className="space-y-6">
              <div className="text-center max-w-2xl mx-auto mb-2">
                <span className="font-mono text-[10px] uppercase font-bold tracking-widest text-accent bg-accent-subtle px-3 py-1 rounded-full border border-accent/20">
                  ACTIVE INQUIRY
                </span>
                <h2 className="font-serif font-bold text-2xl sm:text-4xl text-ink mt-2">
                  {activeTopic}
                </h2>
              </div>

              {/* Progress Pipeline & Logs */}
              <LiveProgress
                status={liveStatus}
                logs={liveLogs}
                subqueries={liveSubqueries}
                sourcesCount={liveSources.length}
                wordCount={currentWordCount}
              />

              {/* Discovered Sources Grid */}
              <SourcesGrid sources={liveSources} />

              {/* Live Streaming Report Preview */}
              {liveReportContent && (
                <div className="w-full max-w-5xl mx-auto editorial-box p-6 sm:p-10">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-ink-border-subtle">
                    <div className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                      Live Synthesis Stream ({currentWordCount} words)
                    </span>
                  </div>
                  <div className="markdown-body">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw]}
                    >
                      {liveReportContent}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Finished Completed Report View */}
          {!architectureOpen && !isResearching && activeReport && (
            <div className="w-full">
              <ReportView
                report={activeReport}
                onBack={handleNewResearch}
              />
            </div>
          )}

          {/* 3. Idle / Start New Research View (The Exact UI in User Image!) */}
          {!architectureOpen && !isResearching && !activeReport && (
            <div>
              <ResearchInput
                onStartResearch={handleStartResearch}
                isResearching={isResearching}
                defaultEngine={settings?.search?.engine || 'duckduckgo'}
              />
            </div>
          )}
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentSettings={settings}
        onSettingsSaved={loadSettings}
      />

      {/* Templates Modal */}
      <TemplatesModal
        isOpen={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelectTemplate={(tmpl) => {
          handleStartResearch({
            topic: tmpl.query,
            report_type: tmpl.reportType,
            tone: tmpl.tone,
            depth: tmpl.depth,
            search_engine: (settings?.search?.engine as SearchEngineType) || 'duckduckgo',
          });
        }}
      />
    </div>
  );
}

export default App;

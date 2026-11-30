import React, { useState } from 'react';
import { Sliders, ArrowRight } from 'lucide-react';
import { ReportType, ToneType, DepthType, SearchEngineType } from '../types';

interface ResearchInputProps {
  onStartResearch: (params: {
    topic: string;
    report_type: ReportType;
    tone: ToneType;
    depth: DepthType;
    search_engine: SearchEngineType;
  }) => void;
  isResearching: boolean;
  defaultEngine?: string;
}

const SAMPLE_INQUIRIES = [
  {
    num: "01",
    title: "Post-quantum cryptography",
    desc: "Migration roadmap and NIST FIPS standards",
    query: "Post-quantum cryptography migration roadmap and NIST FIPS standardization 2025-2026",
    depth: "exhaustive" as DepthType,
    type: "comprehensive" as ReportType
  },
  {
    num: "02",
    title: "Solid-state vs sodium-ion batteries",
    desc: "Energy density and manufacturing readiness",
    query: "Solid-state vs sodium-ion battery energy density, manufacturing readiness, and commercial scale",
    depth: "deep" as DepthType,
    type: "market" as ReportType
  },
  {
    num: "03",
    title: "Enterprise multi-agent LLMs",
    desc: "Orchestration patterns and evaluation",
    query: "Enterprise multi-agent LLM orchestration patterns, evaluation frameworks, and production failure modes",
    depth: "exhaustive" as DepthType,
    type: "academic" as ReportType
  },
  {
    num: "04",
    title: "Humanoid robotics commercialization",
    desc: "Commercial status and actuator design",
    query: "Humanoid robotics commercial deployment warehouse logistics actuator torque density and embodied AI",
    depth: "deep" as DepthType,
    type: "comprehensive" as ReportType
  }
];

const HOW_IT_WORKS_STEPS = [
  { num: "1", title: "Decompose" },
  { num: "2", Search: "Search", title: "Search" },
  { num: "3", title: "Read" },
  { num: "4", title: "Synthesize" },
  { num: "5", title: "Cite" },
];

export const ResearchInput: React.FC<ResearchInputProps> = ({
  onStartResearch,
  isResearching,
  defaultEngine = 'duckduckgo'
}) => {
  const [topic, setTopic] = useState('');
  const [depth, setDepth] = useState<DepthType>('deep');
  const [reportType, setReportType] = useState<ReportType>('comprehensive');
  const [tone, setTone] = useState<ToneType>('analytical');
  const [searchEngine, setSearchEngine] = useState<SearchEngineType>(
    (defaultEngine as SearchEngineType) || 'duckduckgo'
  );
  const [showConfig, setShowConfig] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim() || isResearching) return;
    onStartResearch({
      topic: topic.trim(),
      report_type: reportType,
      tone,
      depth,
      search_engine: searchEngine
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const cycleDepth = () => {
    if (depth === 'fast') setDepth('deep');
    else if (depth === 'deep') setDepth('exhaustive');
    else setDepth('fast');
  };

  const cycleReportType = () => {
    if (reportType === 'comprehensive') setReportType('executive');
    else if (reportType === 'executive') setReportType('academic');
    else if (reportType === 'academic') setReportType('market');
    else if (reportType === 'market') setReportType('outline');
    else setReportType('comprehensive');
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-8 sm:py-12 px-4">
      {/* Eyebrow Label */}
      <div className="mb-2">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
          NEW INQUIRY
        </span>
      </div>

      {/* Main Editorial Headline */}
      <h1 className="font-serif font-bold text-4xl sm:text-6xl text-ink tracking-tight leading-[1.1] mb-3">
        Ask a hard question.<br />
        Get a report with <span className="italic text-accent">receipts.</span>
      </h1>

      {/* Subtext description */}
      <p className="font-sans text-sm sm:text-base text-ink-muted max-w-xl leading-relaxed mb-8">
        The agent splits your question into sub-queries, reads live sources, and writes a structured report where every claim links back to its source.
      </p>

      {/* Main Editorial Search Card */}
      <form onSubmit={handleSubmit} className="mb-10">
        <div className="editorial-box transition-all">
          <div className="p-4 sm:p-6">
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What should we dig into? e.g. Breakthroughs in geothermal energy"
              rows={3}
              disabled={isResearching}
              className="w-full bg-transparent text-ink placeholder:text-ink-muted text-base sm:text-lg resize-none focus:outline-none leading-relaxed font-sans"
            />
          </div>

          {/* Bottom Card Controls */}
          <div className="px-4 sm:px-6 pb-4 sm:pb-5 pt-1 flex flex-wrap items-center justify-between gap-3">
            {/* Left Selector Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={cycleDepth}
                className="font-mono text-xs px-3 py-1.5 rounded-md bg-paper-subtle border border-ink-border-subtle text-ink hover:border-ink transition-colors capitalize"
                title="Click to cycle research depth"
              >
                {depth} depth
              </button>

              <button
                type="button"
                onClick={cycleReportType}
                className="font-mono text-xs px-3 py-1.5 rounded-md bg-paper-subtle border border-ink-border-subtle text-ink hover:border-ink transition-colors capitalize"
                title="Click to cycle report format"
              >
                {reportType}
              </button>

              <button
                type="button"
                onClick={() => setShowConfig(!showConfig)}
                className={`font-mono text-xs px-3 py-1.5 rounded-md border transition-colors flex items-center gap-1 ${
                  showConfig 
                    ? 'bg-ink text-paper border-ink' 
                    : 'bg-paper-subtle border-ink-border-subtle text-ink hover:border-ink'
                }`}
              >
                Config
              </button>
            </div>

            {/* Right Start Research Button */}
            <button
              type="submit"
              disabled={!topic.trim() || isResearching}
              className="editorial-btn-accent px-5 py-2 text-xs sm:text-sm flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:translate-y-0.5"
            >
              {isResearching ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Researching...</span>
                </>
              ) : (
                <>
                  <span>Start research &rarr;</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Configuration Drawer */}
        {showConfig && (
          <div className="mt-4 p-5 rounded-xl bg-paper-card border border-ink-border-subtle grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 animate-in fade-in duration-150">
            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                Depth
              </label>
              <select
                value={depth}
                onChange={(e) => setDepth(e.target.value as DepthType)}
                className="w-full bg-paper border border-ink-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-ink font-mono focus:outline-none focus:border-ink"
              >
                <option value="fast">Fast (3 sub-queries)</option>
                <option value="deep">Deep (5 sub-queries)</option>
                <option value="exhaustive">Exhaustive (7 sub-queries)</option>
              </select>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                Report Type
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="w-full bg-paper border border-ink-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-ink font-mono focus:outline-none focus:border-ink"
              >
                <option value="comprehensive">Comprehensive</option>
                <option value="executive">Executive Summary</option>
                <option value="academic">Academic Paper</option>
                <option value="market">Market & Competitor</option>
                <option value="outline">Actionable Outline</option>
              </select>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                Persona / Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ToneType)}
                className="w-full bg-paper border border-ink-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-ink font-mono focus:outline-none focus:border-ink"
              >
                <option value="analytical">Analytical</option>
                <option value="executive">Executive</option>
                <option value="academic">Academic</option>
                <option value="objective">Objective</option>
              </select>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                Search Engine
              </label>
              <select
                value={searchEngine}
                onChange={(e) => setSearchEngine(e.target.value as SearchEngineType)}
                className="w-full bg-paper border border-ink-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-ink font-mono focus:outline-none focus:border-ink"
              >
                <option value="duckduckgo">DuckDuckGo (Free)</option>
                <option value="tavily">Tavily (AI Search)</option>
                <option value="arxiv">arXiv (Academic)</option>
                <option value="wikipedia">Wikipedia</option>
              </select>
            </div>
          </div>
        )}
      </form>

      {/* OR START FROM A SAMPLE */}
      <div className="mb-10">
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-3 block">
          OR START FROM A SAMPLE
        </span>

        <div className="divide-y divide-ink-border-subtle/70 border-t border-b border-ink-border-subtle/70">
          {SAMPLE_INQUIRIES.map((sample, idx) => (
            <div
              key={idx}
              onClick={() => {
                setTopic(sample.query);
                setDepth(sample.depth);
                setReportType(sample.type);
              }}
              className="py-3 sm:py-3.5 flex items-start gap-4 cursor-pointer group hover:bg-paper-subtle/40 px-1 transition-colors"
            >
              <span className="font-mono text-xs text-accent font-bold pt-0.5">
                {sample.num}
              </span>
              <div>
                <h4 className="font-sans font-semibold text-xs sm:text-sm text-ink group-hover:text-accent transition-colors">
                  {sample.title}
                </h4>
                <p className="font-sans text-xs text-ink-muted mt-0.5">
                  {sample.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HOW IT WORKS */}
      <div>
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-3 block">
          HOW IT WORKS
        </span>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {HOW_IT_WORKS_STEPS.slice(0, 4).map((step, idx) => (
            <div
              key={idx}
              className="bg-paper-card border border-ink-border-subtle rounded-xl p-3 sm:p-4 flex flex-col justify-between"
            >
              <span className="font-mono text-[11px] text-ink-muted mb-2">
                {step.num}
              </span>
              <span className="font-sans font-semibold text-xs sm:text-sm text-ink">
                {step.title}
              </span>
            </div>
          ))}
        </div>

        {/* 5th Cite card spanning width or placed cleanly */}
        <div className="mt-3">
          <div className="bg-paper-card border border-ink-border-subtle rounded-xl p-3 sm:p-4 flex flex-col justify-between max-w-[200px]">
            <span className="font-mono text-[11px] text-ink-muted mb-2">
              5
            </span>
            <span className="font-sans font-semibold text-xs sm:text-sm text-ink">
              Cite
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

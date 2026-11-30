import React, { useRef, useEffect, useState } from 'react';
import { CheckCircle2, CircleDashed, Terminal, ChevronDown, ChevronUp } from 'lucide-react';

interface LiveProgressProps {
  status: string;
  logs: string[];
  subqueries: string[];
  sourcesCount: number;
  wordCount: number;
}

const STAGES = [
  { id: 'planning', num: '1', label: 'Decompose' },
  { id: 'searching', num: '2', label: 'Search' },
  { id: 'scraping', num: '3', label: 'Read' },
  { id: 'synthesizing', num: '4', label: 'Synthesize' },
];

export const LiveProgress: React.FC<LiveProgressProps> = ({
  status,
  logs,
  subqueries,
  sourcesCount,
  wordCount,
}) => {
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [terminalExpanded, setTerminalExpanded] = useState(true);

  useEffect(() => {
    if (terminalEndRef.current && terminalExpanded) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, terminalExpanded]);

  const getStageIndex = (currentStatus: string) => {
    switch (currentStatus) {
      case 'planning': return 0;
      case 'searching': return 1;
      case 'scraping': return 2;
      case 'synthesizing': return 3;
      case 'completed': return 4;
      default: return 0;
    }
  };

  const currentIndex = getStageIndex(status);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Execution Stepper */}
      <div className="editorial-box p-5">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-ink-border-subtle">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-accent font-bold">
              ACTIVE EXECUTION
            </span>
            <h3 className="font-serif font-bold text-lg text-ink">
              Autonomous Research Pipeline
            </h3>
          </div>
          <div className="font-mono text-xs text-ink-muted flex items-center gap-2">
            <span>Sources: <strong className="text-ink">{sourcesCount}</strong></span>
            <span>·</span>
            <span>Words: <strong className="text-ink">{wordCount.toLocaleString()}</strong></span>
          </div>
        </div>

        {/* 4 Steps */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STAGES.map((stage, idx) => {
            const isDone = currentIndex > idx;
            const isCurrent = currentIndex === idx;

            return (
              <div
                key={stage.id}
                className={`p-3 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-accent-subtle/40 border-accent shadow-brutal-xs'
                    : isDone
                    ? 'bg-paper-subtle/80 border-ink-border-subtle text-ink'
                    : 'bg-paper/40 border-ink-border-subtle/40 text-ink-muted opacity-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] font-bold text-ink-muted">
                    0{stage.num}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                  ) : isCurrent ? (
                    <CircleDashed className="w-3.5 h-3.5 text-accent animate-spin" />
                  ) : null}
                </div>
                <p className="font-sans font-semibold text-xs sm:text-sm text-ink truncate">
                  {stage.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Generated Subqueries Preview */}
      {subqueries.length > 0 && (
        <div className="p-4 rounded-xl bg-paper-card border border-ink-border-subtle">
          <div className="font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-2 font-bold">
            Targeted Sub-Inquiries ({subqueries.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {subqueries.map((q, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-paper border border-ink-border-subtle text-xs font-mono text-ink"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                {q}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Terminal Thought Feed */}
      <div className="rounded-xl border border-ink-border overflow-hidden shadow-brutal-xs">
        <div 
          onClick={() => setTerminalExpanded(!terminalExpanded)}
          className="px-4 py-2.5 bg-paper-subtle border-b border-ink-border flex items-center justify-between cursor-pointer select-none"
        >
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-accent" />
            <span className="font-mono text-xs font-bold text-ink">
              Agent Execution Stream
            </span>
            <span className="font-mono text-[10px] text-ink-muted">
              ({logs.length} events)
            </span>
          </div>
          <div className="flex items-center gap-1 text-ink-muted text-xs font-mono">
            <span>{terminalExpanded ? 'Hide' : 'Expand'}</span>
            {terminalExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </div>

        {terminalExpanded && (
          <div className="p-4 font-mono text-xs max-h-48 overflow-y-auto space-y-1 bg-[#1a1918] text-[#f5f0e8]">
            {logs.length === 0 ? (
              <p className="text-stone-500 italic">Initializing deep research...</p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-accent select-none">&gt;</span>
                  <span>{log}</span>
                </div>
              ))
            )}
            <div ref={terminalEndRef} />
          </div>
        )}
      </div>
    </div>
  );
};

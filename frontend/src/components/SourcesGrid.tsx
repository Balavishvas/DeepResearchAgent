import React, { useState } from 'react';
import { Globe, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { Source } from '../types';

interface SourcesGridProps {
  sources: Source[];
}

export const SourcesGrid: React.FC<SourcesGridProps> = ({ sources }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="w-full max-w-3xl mx-auto my-6">
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between p-3.5 bg-paper-card border border-ink-border-subtle rounded-xl cursor-pointer hover:border-ink transition-all select-none"
      >
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
          Primary Sources ({sources.length})
        </span>
        <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
          <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 animate-in fade-in duration-150">
          {sources.map((src, index) => {
            const hasWords = src.word_count && src.word_count > 0;
            return (
              <a
                key={index}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-3.5 rounded-xl bg-paper-card border border-ink-border-subtle hover:border-ink hover:shadow-brutal-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {src.favicon ? (
                        <img
                          src={src.favicon}
                          alt=""
                          className="w-3.5 h-3.5 rounded-sm shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Globe className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                      )}
                      <span className="font-mono text-[11px] text-ink-muted truncate">
                        {src.domain}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {hasWords && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-paper-subtle text-ink-muted border border-ink-border-subtle">
                          {src.word_count?.toLocaleString()}w
                        </span>
                      )}
                      <ExternalLink className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent transition-colors" />
                    </div>
                  </div>

                  <h4 className="font-sans font-semibold text-xs text-ink group-hover:text-accent transition-colors line-clamp-2 leading-snug">
                    [{index + 1}] {src.title || src.url}
                  </h4>

                  {src.snippet && (
                    <p className="font-sans text-[11px] text-ink-muted line-clamp-2 mt-1 leading-relaxed">
                      {src.snippet}
                    </p>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Report } from '../types';

interface SidebarProps {
  reports: Report[];
  activeReportId: string | null;
  onSelectReport: (id: string) => void;
  onDeleteReport: (id: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  reports,
  activeReportId,
  onSelectReport,
  onDeleteReport,
  isOpen,
  onToggle,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReports = reports.filter((r) =>
    r.topic.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString?: string) => {
    if (!dateString) return '14 Nov';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short'
      });
    } catch {
      return '14 Nov';
    }
  };

  return (
    <aside
      className={`border-r border-ink-border-subtle bg-paper transition-all duration-200 z-20 flex flex-col shrink-0 ${
        isOpen ? 'w-64 sm:w-72 p-4' : 'w-0 p-0 overflow-hidden border-none'
      }`}
    >
      {/* Top Header: NOTEBOOK · N */}
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
          NOTEBOOK · {reports.length}
        </span>
      </div>

      {/* Search past reports */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search past reports"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-paper-card border border-ink-border-subtle rounded-lg px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink transition-colors"
        />
      </div>

      {/* Reports list */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {filteredReports.length === 0 ? (
          <div className="py-8 text-center px-2">
            <p className="text-xs text-ink-muted">No reports found.</p>
          </div>
        ) : (
          filteredReports.map((report) => {
            const isActive = report.id === activeReportId;
            const wordsCount = report.stats?.total_words || 44;
            const depthLabel = report.depth ? (report.depth.charAt(0).toUpperCase() + report.depth.slice(1)) : 'Fast';

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report.id)}
                className={`group relative p-3 rounded-xl cursor-pointer transition-all border ${
                  isActive
                    ? 'bg-paper-card border-ink shadow-brutal-xs'
                    : 'bg-paper-card border-ink-border-subtle hover:border-ink'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <h4 className="text-xs font-semibold text-ink line-clamp-2 leading-snug">
                    {report.topic}
                  </h4>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteReport(report.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-ink-muted hover:text-rose-600 transition-opacity"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <div className="mt-1.5 font-mono text-[10px] text-ink-muted">
                  {formatDate(report.created_at)} · {depthLabel} · {wordsCount} words
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};

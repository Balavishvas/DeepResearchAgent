import React from 'react';
import { Workflow } from 'lucide-react';
import { SystemSettings } from '../types';

export type ThemeName = 'orange' | 'black';

const THEMES: { id: ThemeName; label: string }[] = [
  { id: 'orange', label: 'Orange' },
  { id: 'black', label: 'Black' },
];

interface HeaderProps {
  onNewResearch: () => void;
  onOpenArchitecture: () => void;
  architectureOpen: boolean;
  onOpenSettings: () => void;
  onOpenTemplates: () => void;
  onToggleSidebar: () => void;
  settings: SystemSettings | null;
  sidebarOpen: boolean;
  isResearching: boolean;
  currentTheme: ThemeName;
  onSelectTheme: (theme: ThemeName) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onNewResearch,
  onOpenArchitecture,
  architectureOpen,
  onOpenSettings,
  onOpenTemplates,
  onToggleSidebar,
  settings,
  sidebarOpen,
  isResearching,
  currentTheme,
  onSelectTheme,
}) => {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-border-subtle bg-paper px-4 py-2 sm:px-6">
      <button
        type="button"
        onClick={onNewResearch}
        disabled={isResearching}
        className="flex items-center gap-3 text-left"
      >
        <img src="/research-mark.svg" alt="" width="36" height="36" className="shrink-0" />
        <span className="text-lg font-bold leading-tight text-ink">Deep Research Agent</span>
      </button>

      {/* Right Controls Bar */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Model Pill */}
        <div className="hidden lg:flex items-center px-3 py-1 rounded-md bg-paper-subtle border border-ink-border-subtle text-[11px] font-mono text-ink">
          <span className="text-ink-muted mr-1.5">model:</span>
          <span className="font-medium truncate max-w-[120px]">
            {settings?.active_model || 'llama3'}
          </span>
        </div>

        {/* Search Engine Pill */}
        <div className="hidden lg:flex items-center px-3 py-1 rounded-md bg-paper-subtle border border-ink-border-subtle text-[11px] font-mono text-ink">
          <span className="text-ink-muted mr-1.5">search:</span>
          <span className="font-medium capitalize">
            {settings?.search?.engine || 'duckduckgo'}
          </span>
        </div>

        {/* Theme Picker */}
        <div role="group" aria-label="Theme" className="flex items-center gap-0.5 rounded-lg border border-ink-border-subtle bg-paper-subtle p-0.5">
          {THEMES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={currentTheme === id}
              onClick={() => onSelectTheme(id)}
              className={`rounded-md px-2 py-1 text-xs font-semibold ${
                currentTheme === id ? 'bg-paper-card text-accent shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenArchitecture}
          disabled={isResearching}
          aria-pressed={architectureOpen}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
            architectureOpen ? 'border-accent bg-accent-subtle text-accent' : 'border-ink-border bg-paper-card text-ink hover:bg-paper-subtle'
          }`}
        >
          <Workflow className="h-4 w-4" aria-hidden="true" />
          Architecture Diagram
        </button>

        {/* Templates Button */}
        <button
          onClick={onOpenTemplates}
          className="px-3 py-1.5 rounded-lg text-xs font-sans font-medium text-ink bg-paper-card border border-ink-border hover:bg-paper-subtle transition-all"
        >
          Templates
        </button>

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          className="px-3 py-1.5 rounded-lg text-xs font-sans font-medium text-ink bg-paper-card border border-ink-border hover:bg-paper-subtle transition-all"
        >
          Settings
        </button>

        {/* + New research Button */}
        <button
          onClick={onNewResearch}
          disabled={isResearching}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-accent-ink bg-accent hover:bg-accent-hover transition-all disabled:opacity-50"
        >
          + New research
        </button>
      </div>
    </header>
  );
};

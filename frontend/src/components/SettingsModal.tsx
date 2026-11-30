import React, { useState, useEffect } from 'react';
import { X, Key, ShieldCheck, Check } from 'lucide-react';
import { SystemSettings } from '../types';
import { updateSettings } from '../services/api';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: SystemSettings | null;
  onSettingsSaved: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSettingsSaved,
}) => {
  const [activeProvider, setActiveProvider] = useState('openai');
  const [searchEngine, setSearchEngine] = useState('duckduckgo');

  const [openaiKey, setOpenaiKey] = useState('');
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini');

  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-2.0-flash');

  const [groqKey, setGroqKey] = useState('');
  const [groqModel, setGroqModel] = useState('openai/gpt-oss-120b');

  const [deepseekKey, setDeepseekKey] = useState('');
  const [deepseekModel, setDeepseekModel] = useState('deepseek-chat');

  const [ollamaBaseUrl, setOllamaBaseUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3');

  const [tavilyKey, setTavilyKey] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (currentSettings) {
      setActiveProvider(currentSettings.active_provider || 'openai');
      setSearchEngine(currentSettings.search?.engine || 'duckduckgo');
      if (currentSettings.providers?.openai?.model) setOpenaiModel(currentSettings.providers.openai.model);
      if (currentSettings.providers?.gemini?.model) setGeminiModel(currentSettings.providers.gemini.model);
      if (currentSettings.providers?.groq?.model) setGroqModel(currentSettings.providers.groq.model);
      if (currentSettings.providers?.deepseek?.model) setDeepseekModel(currentSettings.providers.deepseek.model);
      if (currentSettings.providers?.ollama?.base_url) setOllamaBaseUrl(currentSettings.providers.ollama.base_url);
      if (currentSettings.providers?.ollama?.model) setOllamaModel(currentSettings.providers.ollama.model);
    }
  }, [currentSettings]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        LLM_PROVIDER: activeProvider,
        SEARCH_ENGINE: searchEngine,
      };

      if (openaiKey) payload.OPENAI_API_KEY = openaiKey;
      payload.OPENAI_MODEL = openaiModel;

      if (geminiKey) payload.GEMINI_API_KEY = geminiKey;
      payload.GEMINI_MODEL = geminiModel;

      if (groqKey) payload.GROQ_API_KEY = groqKey;
      payload.GROQ_MODEL = groqModel;

      if (deepseekKey) payload.DEEPSEEK_API_KEY = deepseekKey;
      payload.DEEPSEEK_MODEL = deepseekModel;

      payload.OLLAMA_BASE_URL = ollamaBaseUrl;
      payload.OLLAMA_MODEL = ollamaModel;

      if (tavilyKey) payload.TAVILY_API_KEY = tavilyKey;

      const ok = await updateSettings(payload);
      if (ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          onSettingsSaved();
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error('Failed to update settings', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-paper-card border-[1.5px] border-ink-border shadow-brutal rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-ink-border-subtle flex items-center justify-between bg-paper">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-accent font-bold">
              SYSTEM CONFIGURATION
            </span>
            <h2 className="font-serif font-bold text-xl text-ink">Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-paper-subtle transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5 bg-paper-card">
          {/* Provider Selector */}
          <div>
            <label className="font-mono text-xs font-bold uppercase tracking-wider text-ink block mb-2">
              Primary LLM Provider
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'openai', label: 'OpenAI' },
                { id: 'gemini', label: 'Gemini' },
                { id: 'groq', label: 'Groq' },
                { id: 'deepseek', label: 'DeepSeek' },
                { id: 'ollama', label: 'Ollama' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveProvider(p.id)}
                  className={`p-2 rounded-lg border text-xs font-mono font-medium transition-all ${
                    activeProvider === p.id
                      ? 'bg-ink text-paper border-ink shadow-brutal-xs'
                      : 'bg-paper-subtle border-ink-border-subtle text-ink hover:border-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Provider Specific Credentials */}
          <div className="p-4 rounded-xl bg-paper border border-ink-border-subtle space-y-3 font-mono text-xs">
            {activeProvider === 'openai' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-medium text-ink">OpenAI API Key</label>
                    {currentSettings?.providers?.openai?.key_set && (
                      <span className="text-[10px] text-emerald-700 flex items-center gap-1 font-sans">
                        <ShieldCheck className="w-3 h-3" /> Saved ({currentSettings.providers.openai.masked_key})
                      </span>
                    )}
                  </div>
                  <input
                    type="password"
                    placeholder="sk-..."
                    value={openaiKey}
                    onChange={(e) => setOpenaiKey(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink block mb-1">Model</label>
                  <input
                    type="text"
                    value={openaiModel}
                    onChange={(e) => setOpenaiModel(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </>
            )}

            {activeProvider === 'gemini' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-medium text-ink">Google Gemini API Key</label>
                    {currentSettings?.providers?.gemini?.key_set && (
                      <span className="text-[10px] text-emerald-700 flex items-center gap-1 font-sans">
                        <ShieldCheck className="w-3 h-3" /> Saved ({currentSettings.providers.gemini.masked_key})
                      </span>
                    )}
                  </div>
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink block mb-1">Model</label>
                  <input
                    type="text"
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </>
            )}

            {activeProvider === 'groq' && (
              <>
                <div>
                  <label className="font-medium text-ink block mb-1">Groq API Key</label>
                  <input
                    type="password"
                    placeholder="gsk_..."
                    value={groqKey}
                    onChange={(e) => setGroqKey(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink block mb-1">Model</label>
                  <input
                    type="text"
                    value={groqModel}
                    onChange={(e) => setGroqModel(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </>
            )}

            {activeProvider === 'deepseek' && (
              <>
                <div>
                  <label className="font-medium text-ink block mb-1">DeepSeek API Key</label>
                  <input
                    type="password"
                    placeholder="sk-..."
                    value={deepseekKey}
                    onChange={(e) => setDeepseekKey(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink block mb-1">Model</label>
                  <input
                    type="text"
                    value={deepseekModel}
                    onChange={(e) => setDeepseekModel(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </>
            )}

            {activeProvider === 'ollama' && (
              <>
                <div>
                  <label className="font-medium text-ink block mb-1">Ollama Base URL</label>
                  <input
                    type="text"
                    placeholder="http://localhost:11434"
                    value={ollamaBaseUrl}
                    onChange={(e) => setOllamaBaseUrl(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink block mb-1">Model</label>
                  <input
                    type="text"
                    placeholder="llama3"
                    value={ollamaModel}
                    onChange={(e) => setOllamaModel(e.target.value)}
                    className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </>
            )}
          </div>

          {/* Search Settings */}
          <div>
            <label className="font-mono text-xs font-bold uppercase tracking-wider text-ink block mb-2">
              Default Search Engine
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {[
                { id: 'duckduckgo', label: 'DuckDuckGo (Free)' },
                { id: 'tavily', label: 'Tavily (AI Search)' },
                { id: 'arxiv', label: 'arXiv (Academic)' },
                { id: 'wikipedia', label: 'Wikipedia' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSearchEngine(s.id)}
                  className={`p-2 rounded-lg border text-xs font-mono font-medium transition-all ${
                    searchEngine === s.id
                      ? 'bg-accent text-accent-ink border-accent shadow-brutal-xs'
                      : 'bg-paper-subtle border-ink-border-subtle text-ink hover:border-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {searchEngine === 'tavily' && (
              <div className="p-3.5 rounded-xl bg-paper border border-ink-border-subtle font-mono text-xs">
                <label className="font-medium text-ink block mb-1">Tavily API Key</label>
                <input
                  type="password"
                  placeholder="tvly-..."
                  value={tavilyKey}
                  onChange={(e) => setTavilyKey(e.target.value)}
                  className="w-full bg-paper-card border border-ink-border-subtle rounded-md px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                />
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="pt-4 border-t border-ink-border-subtle flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-sans text-ink-muted hover:text-ink transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="editorial-btn-accent px-5 py-2 text-xs font-sans flex items-center gap-1.5"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : saving ? (
                <span>Saving...</span>
              ) : (
                <span>Save Settings</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

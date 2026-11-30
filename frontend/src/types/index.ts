export type ReportType = 
  | 'comprehensive'
  | 'executive'
  | 'academic'
  | 'market'
  | 'outline';

export type ToneType = 
  | 'analytical'
  | 'executive'
  | 'academic'
  | 'objective';

export type DepthType = 
  | 'fast'
  | 'deep'
  | 'exhaustive';

export type SearchEngineType = 
  | 'duckduckgo'
  | 'tavily'
  | 'arxiv'
  | 'wikipedia';

export interface Source {
  title: string;
  url: string;
  snippet?: string;
  text?: string;
  domain: string;
  favicon?: string;
  word_count?: number;
  source_engine?: string;
}

export interface ResearchStats {
  elapsed_seconds: number;
  total_words: number;
  reading_time_mins: number;
  sources_count: number;
  subqueries_count: number;
}

export interface Report {
  id: string;
  topic: string;
  report_type: ReportType;
  tone: ToneType;
  depth: DepthType;
  content: string;
  sources: Source[];
  subqueries: string[];
  stats: ResearchStats;
  status: 'planning' | 'searching' | 'scraping' | 'synthesizing' | 'completed' | 'error';
  created_at?: string;
}

export interface SystemSettings {
  active_provider: string;
  active_model: string;
  is_configured: boolean;
  providers: {
    openai: { key_set: boolean; masked_key: string; model: string };
    gemini: { key_set: boolean; masked_key: string; model: string };
    groq: { key_set: boolean; masked_key: string; model: string };
    deepseek: { key_set: boolean; masked_key: string; model: string };
    ollama: { base_url: string; model: string };
  };
  search: {
    engine: string;
    tavily_key_set: boolean;
  };
}

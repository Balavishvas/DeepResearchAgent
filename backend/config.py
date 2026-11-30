import os
from pathlib import Path
from pydantic_settings import BaseSettings
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "research.db"

class Settings(BaseSettings):
    # App
    APP_NAME: str = "Deep Research Agent"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # LLM Providers
    DEFAULT_LLM_PROVIDER: str = "openai"  # openai, gemini, groq, deepseek, ollama
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", "")
    OPENAI_BASE_URL: Optional[str] = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

    DEEPSEEK_API_KEY: Optional[str] = os.getenv("DEEPSEEK_API_KEY", "")
    DEEPSEEK_MODEL: str = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3")

    # Search Providers
    DEFAULT_SEARCH_ENGINE: str = "duckduckgo"  # duckduckgo, tavily, arxiv, wikipedia
    TAVILY_API_KEY: Optional[str] = os.getenv("TAVILY_API_KEY", "")

    # Scraping limits
    MAX_SCRAPE_CONCURRENCY: int = 5
    SCRAPE_TIMEOUT_SECONDS: int = 12
    MAX_CONTENT_CHARS_PER_PAGE: int = 12000

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

import sys
import os
import subprocess
from pathlib import Path

def main():
    base_dir = Path(__file__).resolve().parent
    venv_python = base_dir / ".venv" / "Scripts" / "python.exe"

    if not venv_python.exists():
        venv_python = Path(sys.executable)

    print("=" * 65)
    print("           DEEP RESEARCH AGENT - AUTONOMOUS RESEARCH ENGINE")
    print("=" * 65)
    print(" * Web Dashboard:  http://localhost:8000")
    print(" * API Docs:       http://localhost:8000/docs")
    print(" * Search Engine:  DuckDuckGo (Free / No Key Required) + Tavily/arXiv")
    print(" * LLM Providers:  OpenAI, Gemini, Groq, DeepSeek, Ollama")
    print("=" * 65)
    print(" Starting Deep Research Agent server...\n")

    cmd = [
        str(venv_python),
        "-m", "uvicorn",
        "backend.main:app",
        "--host", "0.0.0.0",
        "--port", "8000",
        "--reload"
    ]

    try:
        subprocess.run(cmd, cwd=str(base_dir))
    except KeyboardInterrupt:
        print("\nShutting down Deep Research Agent. Goodbye!")

if __name__ == "__main__":
    main()

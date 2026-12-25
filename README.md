# Deep Research Agent

Deep Research Agent is a final-year project that turns a research question into a cited report and a system description into an editable architecture diagram. The React dashboard shows research progress in real time, stores reports locally, and exports figures for use in project reports.

[Research paper overview](docs/research.md) · [30-second citation demo (MP4)](docs/DeepResearchAgent.mp4) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

## Try the citation check

If a passage reports “12 percent”, can the report cite it as “12%”? The citation filter accepts that spelling and rejects “18%” or a bare “12” against the same passage. A reader still needs to check what the number describes.

After installing the backend dependencies, run `python -m unittest -v test_citations` from the repository root. The tests use local examples and simulated model responses.

## What it does

| Feature | What you can do |
| --- | --- |
| Live research | Choose a research depth, report format, tone, and search engine. Watch the agent plan queries, discover sources, extract text, and stream a draft. |
| Research notebook | Reopen saved reports and their sources. Copy Markdown, download a Markdown file, or print to PDF. |
| Architecture Diagram | Describe a system or process, generate a Mermaid flowchart, edit its source, and switch between horizontal and vertical layout. |
| Figure export | Download SVG or PNG, copy SVG, or use **Print / PDF** for an A4 figure with the selected orientation. |
| Model configuration | Use OpenAI, Gemini, Groq, DeepSeek, or a local Ollama model. |
| Dashboard themes | Switch between Orange and Black. |

## System architecture

```mermaid
flowchart LR
    User["Researcher"] --> UI["React dashboard"]
    UI -->|"WebSocket events"| Research["FastAPI research pipeline"]
    UI -->|"HTTP requests"| API["FastAPI reports, settings and diagrams"]
    Research -->|"Search and fetch"| Web["Search engines and web sources"]
    Research -->|"Plan and synthesize"| Model["Configured language model"]
    API -->|"Generate diagram structure"| Model
    Research -->|"Save completed report"| DB[("Local SQLite")]
    API -->|"Read reports and settings"| DB
    API -->|"Return Mermaid source"| UI
    UI --> Mermaid["Mermaid preview and figure export"]
```

## Research workflow

```mermaid
flowchart TD
    Question["Enter a research question"] --> Plan["Plan focused search queries"]
    Plan --> Find["Search and deduplicate URLs"]
    Find --> Read["Extract page text or use search snippets"]
    Read --> Draft["Stream the report draft"]
    Draft --> Limit{"Model reached its output limit?"}
    Limit -->|Yes| Continue["Request a continuation"]
    Continue --> Draft
    Limit -->|No| Closing{"Conclusion and references present?"}
    Closing -->|Yes| Save["Save report in the notebook"]
    Closing -->|No| Error["Show an error"]
```

The app supports DuckDuckGo, Tavily, arXiv, and Wikipedia. DuckDuckGo works without a search API key. Groq report synthesis uses shorter evidence excerpts and a smaller output budget to reduce request-size failures.

## Architecture diagrams

1. Open **Architecture Diagram** in the dashboard.
2. Describe the components or stages and how they connect. For example, ask for a game development workflow with planning, production, QA, release, and a feedback loop from testing.
3. Generate the flowchart, pick **Horizontal** or **Vertical**, and expand **Edit Mermaid source** to refine labels or connections.
4. Export SVG for a scalable figure, PNG for broad document compatibility, or a one-page PDF through the print dialog.

```mermaid
flowchart LR
    Prompt["System description"] --> Graph["Model returns components and connections"]
    Graph --> Source["Backend converts the graph to Mermaid"]
    Source --> Preview["Preview and edit"]
    Preview --> Export["SVG, PNG or Print / PDF"]
```

**Load example** lets you try editing and exporting without configuring a model.

## Run locally

You need Python 3.10 or later. To rebuild the frontend from source, use Node.js 22 and pnpm 10.

### Windows PowerShell

```powershell
git clone https://github.com/Balavishvas/DeepResearchAgent.git
cd DeepResearchAgent
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### macOS or Linux

```bash
git clone https://github.com/Balavishvas/DeepResearchAgent.git
cd DeepResearchAgent
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the [dashboard](http://127.0.0.1:8000/) or the [API documentation](http://127.0.0.1:8000/docs). FastAPI serves the production frontend from `backend/static/`.

### Configure a model

Open **Settings**, select a provider, and enter its API key and model name. For Ollama, start the local Ollama server and enter its URL and an installed model. You can also copy [`.env.example`](.env.example) to `.env` and configure your defaults there.

Deep reports can cover eight sections. If no generated paragraphs pass the evidence checks, the app shows available source excerpts. Prompt-based diagram generation requires a working model configuration. The app displays numbered citations for source traceability. Review source passages before relying on a claim or a benchmark.

### Frontend development

Keep the backend running on port 8000. In a second terminal:

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open the [Vite dev server](http://127.0.0.1:5173/). Its development proxy forwards API and WebSocket requests to FastAPI. Run `pnpm build` from `frontend/` to refresh `backend/static/`.

## Repository layout

| Path | Purpose |
| --- | --- |
| [`backend/agent/`](backend/agent/) | Query planning, search, page extraction, report synthesis, and diagram generation |
| [`backend/api/`](backend/api/) | HTTP and WebSocket endpoints |
| [`backend/llm/`](backend/llm/) | Model provider integration and streaming |
| [`backend/storage/`](backend/storage/) | SQLite reports and settings |
| [`frontend/src/`](frontend/src/) | React dashboard, notebook, report viewer, and diagram workspace |
| [`backend/static/`](backend/static/) | Built dashboard served by FastAPI |

The app creates its SQLite database on startup. Keep the local database and `.env` private because they can contain saved reports or API credentials.

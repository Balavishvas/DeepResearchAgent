import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from backend.config import settings
from backend.storage.db import init_db
from backend.api.routes import router as api_router
from backend.api.websocket import ws_router

app = FastAPI(
    title="Deep Research Agent",
    description="Autonomous Deep Research Agent with Real-Time Streaming & Synthesis",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup
@app.on_event("startup")
async def startup_event():
    init_db()

# Mount APIs
app.include_router(api_router, prefix="/api")
app.include_router(ws_router)

# Health Check
@app.get("/api/health")
async def health_check():
    return {
        "status": "online",
        "app": settings.APP_NAME,
        "version": "1.0.0"
    }

# Static file serving (if built frontend exists)
static_dir = Path(__file__).parent / "static"
if static_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(static_dir / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Don't intercept API or WS
        if full_path.startswith("api/") or full_path.startswith("ws"):
            return None
        file_path = static_dir / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        index_file = static_dir / "index.html"
        if index_file.exists():
            return FileResponse(index_file)
        return {"status": "Frontend not built yet. Use Vite dev server at http://localhost:5173"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)

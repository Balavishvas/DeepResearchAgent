import logging
from typing import Annotated

from fastapi import APIRouter, HTTPException
from openai import AuthenticationError
from pydantic import BaseModel, Field
from pydantic.types import StringConstraints
from typing import Optional, List, Dict, Any
from backend.storage.db import (
    list_reports, get_report, delete_report,
    get_all_settings, set_setting, get_setting
)
from backend.agent.researcher import DeepResearchAgent
from backend.agent.diagram import generate_architecture
from backend.llm.provider import llm
from backend.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)


class ArchitectureRequest(BaseModel):
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=4000)]


@router.post("/diagrams/architecture")
async def create_architecture(request: ArchitectureRequest):
    if not llm.get_active_config()["is_configured"]:
        raise HTTPException(status_code=503, detail="Configure a language model in Settings to generate a diagram.")

    try:
        return await generate_architecture(request.prompt)
    except AuthenticationError:
        raise HTTPException(
            status_code=502,
            detail="The selected AI provider rejected the API key. Update the key for that provider in Settings.",
        ) from None
    except Exception:
        logger.exception("Architecture diagram generation failed")
        raise HTTPException(
            status_code=502,
            detail="The model did not return a usable diagram. Try again or check your model settings.",
        ) from None

class ResearchRequest(BaseModel):
    topic: str = Field(..., min_length=2, description="Research topic or question")
    report_type: str = Field(default="comprehensive", description="Type of report")
    tone: str = Field(default="analytical", description="Tone of the report")
    depth: str = Field(default="deep", description="fast, deep, or exhaustive")
    search_engine: Optional[str] = Field(default=None, description="duckduckgo, tavily, arxiv, wikipedia")

class SettingsUpdateRequest(BaseModel):
    LLM_PROVIDER: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    GROQ_MODEL: Optional[str] = None
    DEEPSEEK_API_KEY: Optional[str] = None
    DEEPSEEK_MODEL: Optional[str] = None
    OLLAMA_BASE_URL: Optional[str] = None
    OLLAMA_MODEL: Optional[str] = None
    SEARCH_ENGINE: Optional[str] = None
    TAVILY_API_KEY: Optional[str] = None

@router.get("/reports")
async def get_all_reports(limit: int = 50, search: Optional[str] = None):
    return list_reports(limit=limit, search=search)

@router.get("/reports/{report_id}")
async def get_single_report(report_id: str):
    report = get_report(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@router.delete("/reports/{report_id}")
async def remove_report(report_id: str):
    deleted = delete_report(report_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"success": True, "message": "Report deleted"}

@router.post("/research")
async def start_research(request: ResearchRequest):
    agent = DeepResearchAgent(
        topic=request.topic,
        report_type=request.report_type,
        tone=request.tone,
        depth=request.depth,
        search_engine=request.search_engine
    )
    result = await agent.run()
    return result

@router.get("/settings")
async def get_system_settings():
    db_settings = get_all_settings()
    active_llm = llm.get_active_config()

    def mask(val: Optional[str]) -> str:
        if not val:
            return ""
        if len(val) <= 8:
            return "••••••••"
        return f"{val[:3]}••••{val[-4:]}"

    return {
        "active_provider": active_llm["provider"],
        "active_model": active_llm["model"],
        "is_configured": active_llm["is_configured"],
        "providers": {
            "openai": {
                "key_set": bool(db_settings.get("OPENAI_API_KEY") or settings.OPENAI_API_KEY),
                "masked_key": mask(db_settings.get("OPENAI_API_KEY") or settings.OPENAI_API_KEY),
                "model": db_settings.get("OPENAI_MODEL") or settings.OPENAI_MODEL
            },
            "gemini": {
                "key_set": bool(db_settings.get("GEMINI_API_KEY") or settings.GEMINI_API_KEY),
                "masked_key": mask(db_settings.get("GEMINI_API_KEY") or settings.GEMINI_API_KEY),
                "model": db_settings.get("GEMINI_MODEL") or settings.GEMINI_MODEL
            },
            "groq": {
                "key_set": bool(db_settings.get("GROQ_API_KEY") or settings.GROQ_API_KEY),
                "masked_key": mask(db_settings.get("GROQ_API_KEY") or settings.GROQ_API_KEY),
                "model": db_settings.get("GROQ_MODEL") or settings.GROQ_MODEL
            },
            "deepseek": {
                "key_set": bool(db_settings.get("DEEPSEEK_API_KEY") or settings.DEEPSEEK_API_KEY),
                "masked_key": mask(db_settings.get("DEEPSEEK_API_KEY") or settings.DEEPSEEK_API_KEY),
                "model": db_settings.get("DEEPSEEK_MODEL") or settings.DEEPSEEK_MODEL
            },
            "ollama": {
                "base_url": db_settings.get("OLLAMA_BASE_URL") or settings.OLLAMA_BASE_URL,
                "model": db_settings.get("OLLAMA_MODEL") or settings.OLLAMA_MODEL
            }
        },
        "search": {
            "engine": db_settings.get("SEARCH_ENGINE") or settings.DEFAULT_SEARCH_ENGINE,
            "tavily_key_set": bool(db_settings.get("TAVILY_API_KEY") or settings.TAVILY_API_KEY)
        }
    }

@router.post("/settings")
async def update_system_settings(payload: SettingsUpdateRequest):
    updates = payload.dict(exclude_unset=True)
    for key, value in updates.items():
        if value is not None and value != "":
            set_setting(key, str(value))
    return {"success": True, "message": "Settings updated successfully"}

@router.get("/export/{report_id}")
async def export_report_markdown(report_id: str):
    report = get_report(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    header = (
        f"# {report['topic']}\n"
        f"*Generated by Deep Research Agent | {report['created_at']}*\n"
        f"*Type: {report['report_type']} | Depth: {report['depth']} | Tone: {report['tone']}*\n\n---\n\n"
    )
    return {
        "filename": f"{report['topic'][:30].replace(' ', '_')}_research.md",
        "content": header + report.get("content", "")
    }

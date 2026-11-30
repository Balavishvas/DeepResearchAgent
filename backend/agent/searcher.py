import asyncio
import logging
from urllib.parse import urlparse
from typing import List, Dict, Any, Optional
import httpx
from backend.config import settings
from backend.storage.db import get_setting

logger = logging.getLogger(__name__)

def extract_domain(url: str) -> str:
    try:
        parsed = urlparse(url)
        domain = parsed.netloc or parsed.path
        if domain.startswith("www."):
            domain = domain[4:]
        return domain
    except Exception:
        return "web"

def get_favicon(domain: str) -> str:
    return f"https://www.google.com/s2/favicons?domain={domain}&sz=64"

class WebSearcher:
    def __init__(self):
        pass

    async def search(
        self,
        query: str,
        max_results: int = 5,
        engine: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        if not engine:
            engine = get_setting("SEARCH_ENGINE", settings.DEFAULT_SEARCH_ENGINE) or "duckduckgo"

        logger.info(f"Running search for '{query}' using engine: {engine}")

        results: List[Dict[str, Any]] = []

        if engine == "tavily":
            results = await self._search_tavily(query, max_results)
            if results:
                return results

        if engine == "wikipedia":
            results = await self._search_wikipedia(query, max_results)
            if results:
                return results
        elif engine == "arxiv":
            results = await self._search_arxiv(query, max_results)
            if results:
                return results
        
        # Primary or fallback: DuckDuckGo
        results = await self._search_duckduckgo(query, max_results)
        
        # If still empty, try broad keyword fallback or Wikipedia
        if not results:
            words = [w for w in query.split() if len(w) > 3][:4]
            simplified = " ".join(words)
            if simplified and simplified != query:
                logger.info(f"Trying simplified query: '{simplified}'")
                results = await self._search_duckduckgo(simplified, max_results)
            
            if not results:
                logger.info("Falling back to Wikipedia search")
                results = await self._search_wikipedia(query, max_results)

        return results

    async def _search_duckduckgo(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        def _sync_ddg():
            try:
                try:
                    from ddgs import DDGS
                except ImportError:
                    from duckduckgo_search import DDGS
                
                # Strip special punctuation
                clean_q = query.replace('"', '').replace("'", "").strip()
                with DDGS() as ddgs:
                    raw_results = list(ddgs.text(clean_q, max_results=max_results))
                return raw_results
            except Exception as e:
                logger.warning(f"DuckDuckGo search warning: {e}")
                return []

        raw_results = await asyncio.to_thread(_sync_ddg)
        cleaned = []
        for item in raw_results:
            url = item.get("href") or item.get("link") or item.get("url")
            if not url or not url.startswith("http"):
                continue
            title = item.get("title", "Untitled Web Result")
            body = item.get("body") or item.get("snippet", "")
            domain = extract_domain(url)
            cleaned.append({
                "title": title.strip(),
                "url": url.strip(),
                "snippet": body.strip(),
                "domain": domain,
                "favicon": get_favicon(domain),
                "source_engine": "duckduckgo"
            })
        return cleaned[:max_results]

    async def _search_tavily(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        api_key = get_setting("TAVILY_API_KEY", settings.TAVILY_API_KEY)
        if not api_key:
            return []

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    "https://api.tavily.com/search",
                    json={
                        "api_key": api_key,
                        "query": query,
                        "max_results": max_results,
                        "search_depth": "advanced",
                        "include_answer": False
                    }
                )
                if res.status_code == 200:
                    data = res.json()
                    results = []
                    for item in data.get("results", []):
                        url = item.get("url", "")
                        domain = extract_domain(url)
                        results.append({
                            "title": item.get("title", "Untitled"),
                            "url": url,
                            "snippet": item.get("content", ""),
                            "domain": domain,
                            "favicon": get_favicon(domain),
                            "source_engine": "tavily"
                        })
                    return results
        except Exception as e:
            logger.error(f"Tavily search exception: {e}")
        return []

    async def _search_wikipedia(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        words = [w for w in query.split() if w.lower() not in {"what", "how", "overview", "analysis", "and", "the", "for"}][:4]
        wiki_q = " ".join(words) if words else query
        url = "https://en.wikipedia.org/w/api.php"
        params = {
            "action": "query",
            "list": "search",
            "srsearch": wiki_q,
            "format": "json",
            "srlimit": max_results
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(url, params=params)
                if res.status_code == 200:
                    data = res.json()
                    search_items = data.get("query", {}).get("search", [])
                    results = []
                    for item in search_items:
                        title = item.get("title", "")
                        page_url = f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"
                        snippet = item.get("snippet", "").replace('<span class="searchmatch">', "").replace('</span>', "")
                        results.append({
                            "title": f"Wikipedia: {title}",
                            "url": page_url,
                            "snippet": snippet,
                            "domain": "wikipedia.org",
                            "favicon": get_favicon("wikipedia.org"),
                            "source_engine": "wikipedia"
                        })
                    return results
        except Exception as e:
            logger.error(f"Wikipedia search error: {e}")
        return []

    async def _search_arxiv(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        words = [w for w in query.split() if len(w) > 3][:3]
        arxiv_q = " AND ".join(words) if words else query
        url = "http://export.arxiv.org/api/query"
        params = {
            "search_query": f"all:{arxiv_q}",
            "start": 0,
            "max_results": max_results
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                res = await client.get(url, params=params)
                if res.status_code == 200:
                    from xml.etree import ElementTree as ET
                    root = ET.fromstring(res.text)
                    results = []
                    atom_ns = "{http://www.w3.org/2005/Atom}"
                    for entry in root.findall(f"{atom_ns}entry"):
                        title = entry.find(f"{atom_ns}title")
                        summary = entry.find(f"{atom_ns}summary")
                        id_elem = entry.find(f"{atom_ns}id")
                        title_text = title.text.strip().replace("\n", " ") if title is not None and title.text else "Untitled Paper"
                        summary_text = summary.text.strip().replace("\n", " ") if summary is not None and summary.text else ""
                        paper_url = id_elem.text.strip() if id_elem is not None and id_elem.text else ""
                        results.append({
                            "title": f"[arXiv] {title_text}",
                            "url": paper_url,
                            "snippet": summary_text[:300] + "...",
                            "domain": "arxiv.org",
                            "favicon": get_favicon("arxiv.org"),
                            "source_engine": "arxiv"
                        })
                    return results
        except Exception as e:
            logger.error(f"arXiv search error: {e}")
        return []

searcher = WebSearcher()

import asyncio
import re
import logging
from typing import Dict, Any, Optional, List
import httpx
from bs4 import BeautifulSoup
from backend.config import settings

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "DNT": "1",
    "Connection": "keep-alive"
}

class ContentScraper:
    def __init__(self):
        self.semaphore = asyncio.Semaphore(settings.MAX_SCRAPE_CONCURRENCY)

    async def scrape_url(self, url: str) -> Dict[str, Any]:
        """Scrapes a single URL and extracts clean markdown/text content."""
        async with self.semaphore:
            try:
                async with httpx.AsyncClient(
                    headers=HEADERS,
                    follow_redirects=True,
                    timeout=settings.SCRAPE_TIMEOUT_SECONDS,
                    verify=False
                ) as client:
                    resp = await client.get(url)
                    if resp.status_code >= 400:
                        return {"url": url, "success": False, "error": f"HTTP {resp.status_code}", "text": ""}
                    
                    html = resp.text
                    clean_data = self._clean_html(html, url)
                    return {
                        "url": url,
                        "success": True,
                        "title": clean_data["title"],
                        "text": clean_data["text"],
                        "word_count": len(clean_data["text"].split()),
                        "summary": clean_data["text"][:300] + ("..." if len(clean_data["text"]) > 300 else "")
                    }
            except Exception as e:
                logger.warning(f"Failed to scrape {url}: {e}")
                return {"url": url, "success": False, "error": str(e), "text": ""}

    def _clean_html(self, html: str, url: str) -> Dict[str, str]:
        soup = BeautifulSoup(html, "html.parser")

        # Extract title
        title = ""
        og_title = soup.find("meta", property="og:title")
        if og_title and og_title.get("content"):
            title = og_title["content"].strip()
        elif soup.title and soup.title.string:
            title = soup.title.string.strip()
        elif soup.find("h1"):
            title = soup.find("h1").get_text().strip()

        # Remove clutter tags
        for element in soup(["script", "style", "nav", "footer", "header", "aside", "noscript", "svg", "form", "iframe", "button"]):
            element.decompose()

        # Prioritize main article container if available
        container = soup.find("article") or soup.find("main") or soup.find(class_=re.compile(r"content|post|article|body", re.I)) or soup.body

        if not container:
            container = soup

        # Extract paragraphs and headers
        text_blocks: List[str] = []
        for tag in container.find_all(["h1", "h2", "h3", "h4", "p", "li"]):
            txt = tag.get_text(separator=" ", strip=True)
            if len(txt) > 20:  # filter tiny noise
                if tag.name.startswith("h"):
                    text_blocks.append(f"**{txt}**")
                elif tag.name == "li":
                    text_blocks.append(f"- {txt}")
                else:
                    text_blocks.append(txt)

        full_text = "\n\n".join(text_blocks)
        full_text = re.sub(r"\n{3,}", "\n\n", full_text).strip()

        # Truncate to max chars
        max_chars = settings.MAX_CONTENT_CHARS_PER_PAGE
        if len(full_text) > max_chars:
            full_text = full_text[:max_chars] + "\n\n[Content truncated for analysis...]"

        return {
            "title": title or url,
            "text": full_text
        }

    async def scrape_batch(self, urls: List[str]) -> List[Dict[str, Any]]:
        """Scrapes multiple URLs concurrently."""
        tasks = [self.scrape_url(url) for url in urls]
        return await asyncio.gather(*tasks)

scraper = ContentScraper()

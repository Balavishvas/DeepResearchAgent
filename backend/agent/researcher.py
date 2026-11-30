import asyncio
import time
import logging
from typing import Dict, Any, List, Optional, Callable, Awaitable
from backend.agent.planner import planner
from backend.agent.searcher import searcher
from backend.agent.scraper import scraper
from backend.agent.synthesizer import synthesizer
from backend.storage.db import save_report

logger = logging.getLogger(__name__)

class DeepResearchAgent:
    def __init__(
        self,
        topic: str,
        report_type: str = "comprehensive",
        tone: str = "analytical",
        depth: str = "deep",
        search_engine: Optional[str] = None,
        on_event: Optional[Callable[[Dict[str, Any]], Awaitable[None]]] = None
    ):
        self.topic = topic.strip()
        self.report_type = report_type
        self.tone = tone
        self.depth = depth
        self.search_engine = search_engine
        self.on_event = on_event
        self.subqueries: List[str] = []
        self.sources: List[Dict[str, Any]] = []
        self.report_content: str = ""
        self.start_time: float = 0.0

    async def emit(self, event_type: str, data: Any):
        if self.on_event:
            try:
                await self.on_event({"type": event_type, "data": data, "timestamp": time.time()})
            except Exception as e:
                logger.error(f"Error emitting event {event_type}: {e}")

    async def run(self) -> Dict[str, Any]:
        self.start_time = time.time()
        logger.info(f"Starting Deep Research for topic: {self.topic}")

        # 1. Planning phase
        await self.emit("status", "planning")
        await self.emit("log", f"Analyzing topic and generating strategic research angles for: \"{self.topic}\"")
        
        self.subqueries = await planner.plan_subqueries(
            topic=self.topic,
            depth=self.depth,
            report_type=self.report_type
        )
        await self.emit("subqueries", self.subqueries)
        await self.emit("log", f"Formulated {len(self.subqueries)} targeted research inquiries.")

        # 2. Web Search Phase
        await self.emit("status", "searching")
        discovered_urls = set()
        raw_sources: List[Dict[str, Any]] = []

        max_per_query = 3 if self.depth == "fast" else 4

        for idx, query in enumerate(self.subqueries, start=1):
            await self.emit("log", f"Searching ({idx}/{len(self.subqueries)}): \"{query}\"")
            query_results = await searcher.search(
                query=query,
                max_results=max_per_query,
                engine=self.search_engine
            )

            for item in query_results:
                url = item.get("url")
                if url and url not in discovered_urls:
                    discovered_urls.add(url)
                    raw_sources.append(item)
                    await self.emit("source_found", item)

            # Brief non-blocking yield
            await asyncio.sleep(0.05)

        await self.emit("log", f"Discovered {len(raw_sources)} authoritative sources across the web.")

        # 3. Web Scraping & Content Ingestion Phase
        await self.emit("status", "scraping")
        await self.emit("log", f"Crawling and extracting clean content from {len(raw_sources)} pages...")

        urls_to_scrape = [s["url"] for s in raw_sources]
        scraped_docs = await scraper.scrape_batch(urls_to_scrape)

        # Merge scraped text into sources
        valid_sources = []
        for src, doc in zip(raw_sources, scraped_docs):
            if doc.get("success") and doc.get("text"):
                src["text"] = doc["text"]
                src["word_count"] = doc.get("word_count", 0)
                if doc.get("title") and len(doc["title"]) > 3:
                    src["title"] = doc["title"]
                valid_sources.append(src)
            else:
                # Keep snippet as fallback text if full scrape failed
                src["text"] = src.get("snippet", "")
                src["word_count"] = len(src["text"].split())
                valid_sources.append(src)

        self.sources = valid_sources
        await self.emit("log", f"Successfully ingested {len(self.sources)} verified content sources.")

        # 4. Report Synthesis Phase
        await self.emit("status", "synthesizing")
        await self.emit("log", f"Synthesizing findings into publication-grade {self.report_type} report...")

        chunks: List[str] = []
        async for chunk in synthesizer.synthesize_stream(
            topic=self.topic,
            sources=self.sources,
            report_type=self.report_type,
            tone=self.tone
        ):
            chunks.append(chunk)
            await self.emit("report_chunk", chunk)

        self.report_content = "".join(chunks)

        # 5. Finalization & Persistence
        elapsed_seconds = round(time.time() - self.start_time, 2)
        total_words = len(self.report_content.split())
        est_read_time = max(1, round(total_words / 220))

        stats = {
            "elapsed_seconds": elapsed_seconds,
            "total_words": total_words,
            "reading_time_mins": est_read_time,
            "sources_count": len(self.sources),
            "subqueries_count": len(self.subqueries)
        }

        report_id = save_report(
            topic=self.topic,
            report_type=self.report_type,
            tone=self.tone,
            depth=self.depth,
            content=self.report_content,
            sources=self.sources,
            subqueries=self.subqueries,
            stats=stats,
            status="completed"
        )

        final_result = {
            "id": report_id,
            "topic": self.topic,
            "report_type": self.report_type,
            "tone": self.tone,
            "depth": self.depth,
            "content": self.report_content,
            "sources": self.sources,
            "subqueries": self.subqueries,
            "stats": stats,
            "status": "completed"
        }

        await self.emit("status", "completed")
        await self.emit("done", final_result)
        await self.emit("log", f"Research completed successfully in {elapsed_seconds}s. Total words: {total_words:,}.")

        return final_result

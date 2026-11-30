import re
from typing import List, Dict, Any, AsyncGenerator
from backend.llm.provider import llm
from backend.agent.prompts import SYNTHESIZER_SYSTEM_PROMPT, get_synthesis_prompt

REPORT_ENDING = re.compile(
    r"^##\s+(?:\d+\.\s+)?Conclusion[ \t]*\n\s*(?!#)\S.*?"
    r"^##\s+(?:\d+\.\s+)?References(?: & Primary Sources)?[ \t]*\n\s*(?!#)\S",
    re.IGNORECASE | re.MULTILINE | re.DOTALL,
)

class ResearchSynthesizer:
    def format_sources_context(
        self, sources: List[Dict[str, Any]], max_chars_per_source: int = 4000,
        max_bytes: int | None = None,
    ) -> str:
        blocks = []
        for idx, src in enumerate(sources, start=1):
            title = src.get("title", "Untitled Source")
            url = src.get("url", "")
            text = src.get("text") or src.get("snippet", "")
            if len(text) > max_chars_per_source:
                text = text[:max_chars_per_source] + "\n...[truncated]"

            block = (
                f"--- SOURCE [{idx}] ---\n"
                f"Title: {title}\n"
                f"URL: {url}\n"
                f"Content:\n{text}\n"
            )
            if max_bytes is not None:
                block_size = len(block.encode("utf-8")) + 1
                if block_size > max_bytes:
                    continue
                max_bytes -= block_size
            blocks.append(block)

        return "\n".join(blocks)

    async def synthesize_stream(
        self,
        topic: str,
        sources: List[Dict[str, Any]],
        report_type: str = "comprehensive",
        tone: str = "analytical"
    ) -> AsyncGenerator[str, None]:
        context = self.format_sources_context(sources)
        prompt = get_synthesis_prompt(topic, report_type, tone, context)
        compact_context = self.format_sources_context(sources, max_chars_per_source=420, max_bytes=6500)

        parts = []
        async for chunk in llm.generate_stream(
            prompt=prompt,
            system_prompt=SYNTHESIZER_SYSTEM_PROMPT,
            temperature=0.35,
            groq_prompt=get_synthesis_prompt(topic, report_type, tone, compact_context),
        ):
            parts.append(chunk)
            yield chunk

        if not REPORT_ENDING.search("".join(parts)):
            raise RuntimeError("The report ended without a complete conclusion and references. Please retry the research.")

    async def synthesize(
        self,
        topic: str,
        sources: List[Dict[str, Any]],
        report_type: str = "comprehensive",
        tone: str = "analytical"
    ) -> str:
        context = self.format_sources_context(sources)
        prompt = get_synthesis_prompt(topic, report_type, tone, context)

        return await llm.generate_text(
            prompt=prompt,
            system_prompt=SYNTHESIZER_SYSTEM_PROMPT,
            temperature=0.35
        )

synthesizer = ResearchSynthesizer()

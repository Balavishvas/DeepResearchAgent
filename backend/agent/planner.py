import json
import logging
from typing import List
from backend.llm.provider import llm
from backend.agent.prompts import PLANNER_SYSTEM_PROMPT, get_planning_prompt

logger = logging.getLogger(__name__)

class ResearchPlanner:
    def get_query_count(self, depth: str) -> int:
        depth = depth.lower()
        if depth in ["fast", "quick"]:
            return 3
        elif depth in ["exhaustive", "comprehensive"]:
            return 7
        else: # "deep"
            return 5

    async def plan_subqueries(self, topic: str, depth: str = "deep", report_type: str = "comprehensive") -> List[str]:
        count = self.get_query_count(depth)
        clean_topic = topic.strip().rstrip("?.!")
        prompt = get_planning_prompt(clean_topic, depth, report_type, count)

        try:
            raw_response = await llm.generate_text(
                prompt=prompt,
                system_prompt=PLANNER_SYSTEM_PROMPT,
                temperature=0.3,
                json_mode=True
            )
            cleaned = raw_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            cleaned = cleaned.strip()

            parsed = json.loads(cleaned)
            queries = parsed.get("subqueries") or parsed.get("queries") or []
            if isinstance(queries, list) and len(queries) > 0:
                result_queries = []
                for q in queries:
                    if isinstance(q, str) and len(q.strip()) > 3:
                        q_str = q.strip()
                        # Ensure topic context is present
                        if clean_topic.lower() not in q_str.lower():
                            q_str = f"{clean_topic} {q_str}"
                        result_queries.append(q_str)
                if result_queries:
                    return result_queries[:count]
        except Exception as e:
            logger.warning(f"Error parsing subqueries from LLM ({e}), utilizing strategic dynamic queries")

        # Dynamic topic-anchored fallback queries
        return [
            f"{clean_topic} architecture and foundational principles",
            f"{clean_topic} latest breakthroughs 2025 2026",
            f"{clean_topic} market adoption and industrial scaling",
            f"{clean_topic} benchmarks and comparative evaluation",
            f"{clean_topic} key challenges and technological outlook"
        ][:count]

planner = ResearchPlanner()

import json
from typing import List, Dict, Any

PLANNER_SYSTEM_PROMPT = """You are the Lead Planning Agent of Deep Research Agent.
Your task is to analyze the user's research topic and generate an optimal list of targeted, non-overlapping search engine queries that will gather comprehensive, multi-perspective information.

Return a valid JSON object with the exact key "subqueries" containing an array of search query strings.
Example format:
{
  "subqueries": [
    "sub-query 1",
    "sub-query 2"
  ]
}
Do not return any extra conversational text or markdown code fence—ONLY valid JSON.
"""

def get_planning_prompt(topic: str, depth: str, report_type: str, count: int) -> str:
    return f"""Research Topic: "{topic}"
Report Type: {report_type}
Depth: {depth}

Generate exactly {count} distinct, search-engine-friendly queries that will gather in-depth, up-to-date, and authoritative information on this topic.
Cover technical fundamentals, recent 2025/2026 data, practical case studies, real-world metrics, and critical analysis.

JSON Response:"""

SYNTHESIZER_SYSTEM_PROMPT = """You are Deep Research Agent, a world-class research intelligence analyst and academic synthesizer.
Your mission is to produce rigorous, exhaustive, publication-grade research reports based strictly on real web sources.

CRITICAL LENGTH & DEPTH MANDATE:
- Target Length: You MUST produce a comprehensive, exhaustive, in-depth research report of AT LEAST 1,500 TO 2,000 WORDS.
- Avoid superficial bullet points or brief summaries. Elaborate on every concept with thorough, multi-paragraph technical detail.
- Ground all assertions in the provided source context and cite sources inline using brackets like `[1]`, `[2]`, `[1, 3]`.

Formatting Guidelines:
1. **Markdown Formatting**: Use clean hierarchy (## Section, ### Subsections, bolding, bullet points, and extensive data comparison tables).
2. **Inline Citations**: Rigorously link every claim, metric, and finding to the numbered sources provided in the context.
3. **Structured Depth**: Dedicate 250-400 words to each major section to achieve the 1,500 – 2,000+ word publication target.
4. **Closing sections**: Finish with "## Conclusion" and then "## References & Primary Sources". Keep the earlier sections concise enough to complete both.
"""

def get_synthesis_prompt(
    topic: str,
    report_type: str,
    tone: str,
    sources_context: str
) -> str:
    return f"""Research Topic: "{topic}"
Report Type: {report_type}
Tone: {tone}

Scraped Source Context:
{sources_context}

Instructions:
Draft an exhaustive, publication-grade research report on "{topic}" utilizing the provided source context.
MANDATORY LENGTH: 1,500 to 2,000+ words. Deliver rich, detailed, multi-paragraph analysis throughout.

Required Structure:
1. ## Executive Summary & Strategic Briefing (Comprehensive multi-paragraph synthesis of primary findings, architectural breakthroughs, and high-level implications) [~250-300 words]
2. ## 1. Foundational Architecture & Theoretical Principles (In-depth analysis of core mechanics, foundational frameworks, historical context, and modern paradigms) [~350-400 words]
3. ## 2. In-Depth Technical Breakdown & Cross-Source Evidence Synthesis (Exhaustive multi-paragraph deep dive into empirical evidence, primary source findings, and operational data points citing [1], [2], etc.) [~600-750 words]
4. ## 3. Empirical Evaluation, Benchmarks & Comparative Performance Matrix (Include a comprehensive markdown comparison table evaluating legacy baselines vs modern frontier across speed, reliability, scalability, cost, and adoption) [~300-350 words]
5. ## 4. Implementation Challenges, Edge Cases & Risk Analysis (Systemic interoperability, security vulnerabilities, scaling constraints, latency bottlenecks, and governance) [~300-350 words]
6. ## 5. Strategic Horizon, 2025–2026 Trajectory & Actionable Recommendations (Concrete phased deployment frameworks, maturity models, and future architectural roadmaps) [~250-300 words]
7. ## 6. Conclusion (Synthesize the main findings, practical next steps, and evidence limitations. Do not introduce new claims.)
8. ## 7. References & Primary Sources (Numbered titles and URLs matching inline citations. If no sources were available, state that.)

Produce the complete 1,500 – 2,000 word markdown report now:"""

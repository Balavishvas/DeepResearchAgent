import json
import re

from backend.agent.prompts import SYNTHESIZER_SYSTEM_PROMPT
from backend.llm.provider import llm


def normalize(value):
    return " ".join(value.split())


def quantities(value):
    # Compare equivalent percentage spellings without treating bare counts as rates.
    value = re.sub(r"(?<=\d)(?:\s*%|\s+percent\b)", "%", value.lower())
    return set(re.findall(r"[-+]?\d+(?:[.,]\d+)*%?", value))


SECTIONS = ("Overview", "Background and context", "How it works", "Findings",
            "Applications", "Limitations", "Open questions", "Conclusion")


def evidence_windows(sources, count, compact):
    # Rotate starting pages and offsets so later sections can use deeper passages.
    pages = [(i, normalize(src.get("text") or "")) for i, src in enumerate(sources, 1)]
    pages = [(i, text) for i, text in pages if text]
    if not pages:
        return
    for part in range(count):
        start = part * len(pages) // count
        remaining = 6200 if compact else 45000
        width = max(1100, remaining // len(pages))
        passages = {}
        for i, text in pages[start:] + pages[:start]:
            offset = max(0, len(text) - width) * part // count
            excerpt = text[offset:offset + width]
            if offset:
                boundary = re.search(r"(?<=[.!?])\s+", excerpt)
                if not boundary:
                    continue
                excerpt = excerpt[boundary.end():]
            size = len(json.dumps(excerpt, ensure_ascii=False).encode()) + 16
            if size > remaining and not passages:
                excerpt = excerpt[:max(1, len(excerpt) * (remaining - 20) // size)]
                size = len(json.dumps(excerpt, ensure_ascii=False).encode()) + 16
            if size > remaining:
                continue
            passages[i] = excerpt
            remaining -= size
        if passages:
            yield passages


def evidence_bank(passages, seen):
    bank = {}
    for source, text in passages.items():
        for sentence in re.split(r"(?<=[.!?])\s+", text):
            if sentence in seen or not 8 <= len(sentence.split()) <= 45:
                continue
            if not sentence.endswith((".", "?", "!")) or "http" in sentence:
                continue
            bank.setdefault(sentence, source)
    return {i: (source, quote) for i, (quote, source) in enumerate(bank.items(), 1)}


def finding(line, bank, sections):
    try:
        row = json.loads(line)
    except ValueError:
        return None
    if not isinstance(row, dict) or row.get("section") not in sections:
        return None
    ids = row.get("evidence")
    if not isinstance(ids, list) or not 1 <= len(ids) <= 2:
        return None
    if any(type(i) is not int or i not in bank for i in ids):
        return None
    if not isinstance(row.get("claim"), str):
        return None
    claim = normalize(row["claim"])
    if not claim or re.search(r"\[|【|https?://", claim):
        return None
    evidence = [bank[i] for i in dict.fromkeys(ids)]
    if not quantities(claim) <= quantities(" ".join(q for _, q in evidence)):
        return None
    return row["section"], claim, evidence


def plain(text):
    return re.sub(r"([\\*_[\]<>#!|~\x60])", r"\\\1", normalize(text))


async def model_lines(prompt):
    buffer = ""
    async for chunk in llm.generate_stream(prompt=prompt, system_prompt=SYNTHESIZER_SYSTEM_PROMPT,
                                           temperature=0.1, groq_prompt=prompt):
        buffer += chunk
        while "\n" in buffer:
            line, buffer = buffer.split("\n", 1)
            yield line
    if buffer:
        yield buffer


class ResearchSynthesizer:
    async def synthesize_stream(self, topic, sources, report_type="comprehensive", tone="analytical", *, cited_sources=None, depth="fast"):
        compact = llm.get_active_config()["provider"] == "groq"
        detailed = depth != "fast" and report_type not in ("brief", "summary")
        groups = (SECTIONS[:2], SECTIONS[2:4], SECTIONS[4:6], SECTIONS[6:]) if detailed else (
            ("Overview", "Findings", "Limitations", "Conclusion"),)
        used = {}
        seen = set()
        available = {}
        covered = set()
        for sections, passages in zip(groups, evidence_windows(sources, len(groups), compact)):
            available.update(passages)
            bank = evidence_bank(passages, seen)
            if not bank:
                continue
            prompt = json.dumps(dict(topic=topic, report_type=report_type, tone=tone,
                                     sections=sections, paragraphs_per_section=(
                                         5 if depth == "exhaustive" else 4 if detailed else 2),
                                     passages={i: q for i, (_, q) in bank.items()}), ensure_ascii=False)
            grouped = {name: [] for name in sections}
            async for line in model_lines(prompt):
                result = finding(line, bank, sections)
                if not result:
                    continue
                section, claim, evidence = result
                if claim in seen or all(q in seen for _, q in evidence):
                    continue
                seen.add(claim)
                seen.update(q for _, q in evidence)
                grouped[section].append((claim, evidence))
            for section, paragraphs in grouped.items():
                if not paragraphs:
                    continue
                covered.add(section)
                yield f"## {section}\n\n"
                for claim, evidence in paragraphs:
                    citations = [(used.setdefault(n, len(used) + 1), q) for n, q in evidence]
                    markers = " ".join(dict.fromkeys(f"[{i}]" for i, _ in citations))
                    yield f"{plain(claim)} {markers}\n\n"
                    for i, quote in citations:
                        yield f"> [{i}] {plain(quote)}\n\n"

        if not available:
            yield "## Insufficient evidence\n\nNo readable pages were retrieved. Try another search engine."
            return
        if not used:
            yield "## Source excerpts\n\nNo generated findings passed the evidence checks. These are raw excerpts only.\n\n"
            for number, text in available.items():
                index = used.setdefault(number, len(used) + 1)
                excerpt = " ".join(text.split()[:35])
                yield f"[{index}]\n\n> {plain(excerpt)}\n\n"
        else:
            missing = [name for group in groups for name in group if name not in covered]
            if missing:
                yield "*Partial report. No validated paragraphs were returned for " + ", ".join(missing) + ".*\n\n"
            yield "*Quoted text was matched to retrieved pages. Review the interpretation against each passage.*\n\n"
        yield "## References\n\n"
        for number, index in used.items():
            src = sources[number - 1]
            if cited_sources is not None:
                cited_sources.append(src)
            title = plain(src.get("title") or "Source")
            yield f"- [{index}] {title} — {src['url']}\n\n"

    async def synthesize(self, *args, **kwargs):
        return "".join([part async for part in self.synthesize_stream(*args, **kwargs)])


synthesizer = ResearchSynthesizer()

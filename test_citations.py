import json
import unittest
from unittest.mock import patch
from backend.agent.synthesizer import synthesizer, llm


class CitationTest(unittest.IsolatedAsyncioTestCase):
    async def test_evidence(self):
        quote = "This trial reported an improvement of 12% over baseline."
        row = dict(section="Findings", claim="Improvement of 12%", evidence=[1])

        async def stream(**kwargs):
            for change in [dict(evidence=[0]), dict(evidence=[3]), dict(evidence=[1, 99]),
                           dict(claim="Improvement of 18%"), dict(evidence=[True]), {}]:
                line = json.dumps({**row, **change})
                yield line[:10]
                yield line[10:] + "\n"

        pages = [dict(text="Unrelated text", url="https://unused.example"),
                 dict(text=quote, url="https://used.example")]
        cited = []
        with patch.object(llm, "generate_stream", stream):
            report = await synthesizer.synthesize("test", pages, cited_sources=cited)
        self.assertEqual(cited, pages[1:])
        self.assertEqual(report.count("> "), 1)
        self.assertIn("Improvement of 12% [1]", report)
        self.assertNotIn("18%", report)
        self.assertNotIn("unused.example", report)

    async def test_no_evidence(self):
        report = await synthesizer.synthesize("test", [dict(snippet="fake")])
        self.assertIn("Insufficient evidence", report)

    async def test_offline(self):
        with patch.object(llm, "_get_client", return_value=None):
            report = await synthesizer.synthesize("test", [dict(text="Page text", url="https://example.org")])
        self.assertIn("raw excerpts only", report)
        self.assertIn("> Page text", report)

    async def test_detailed_sections(self):
        async def stream(prompt, **kwargs):
            data = json.loads(prompt)
            for i, section in enumerate(data["sections"], 1):
                yield json.dumps(dict(section=section, claim=section, evidence=[i])) + "\n"
                yield json.dumps(dict(section=section, claim="Unsupported 99%", evidence=[i])) + "\n"

        from backend.agent.synthesizer import SECTIONS
        text = " ".join(f"The article describes {s} using detailed observations from field work." for s in SECTIONS)
        cited = []
        with patch.object(llm, "generate_stream", stream):
            result = await synthesizer.synthesize("test", [dict(text=text, url="https://example.org")],
                                                  depth="deep", cited_sources=cited)
        self.assertEqual(result.count("> "), len(SECTIONS))
        self.assertEqual(len(cited), 1)
        self.assertNotIn("99%", result)

    async def test_two_sources(self):
        async def stream(**kwargs):
            yield json.dumps(dict(section="Findings", claim="The trials report 12% and 15%.", evidence=[2, 1]))

        pages = [dict(text=f"The trial found a change of {n}% from baseline.", url=f"https://example.org/{n}") for n in (12, 15)]
        cited = []
        with patch.object(llm, "generate_stream", stream):
            report = await synthesizer.synthesize("test", pages, cited_sources=cited)
        self.assertEqual(cited, pages[::-1])
        self.assertIn("[1] [2]", report)
        self.assertIn("> [1] " + pages[1]["text"], report)
        self.assertIn("> [2] " + pages[0]["text"], report)

    def test_percentage_notation(self):
        from backend.agent.synthesizer import finding
        bank = {1: (1, "The trial recorded an improvement of 12 percent over baseline.")}
        for amount in ("12%", "12 %", "12 Percent", "18%", "12"):
            with self.subTest(amount=amount):
                line = json.dumps(dict(section="Findings", claim="Improvement of " + amount, evidence=[1]))
                accepted = finding(line, bank, ("Findings",)) is not None
                self.assertEqual(accepted, amount not in ("18%", "12"))

import json
import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from backend.llm.provider import llm


class Component(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    label: str = Field(min_length=1, max_length=64)
    layer: str = Field(default="", max_length=40)
    kind: Literal["component", "storage", "actor"] = "component"

    @field_validator("kind", mode="before")
    @classmethod
    def normalize_kind(cls, value: object) -> str:
        # A node's shape is optional styling. Preserve its label and connections
        # when the model uses a kind outside the supported shape vocabulary.
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in ("storage", "actor"):
                return normalized
        return "component"


class Connection(BaseModel):
    source: str
    target: str
    label: str = Field(default="", max_length=40)


class Architecture(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    direction: Literal["TB", "LR"]
    components: list[Component] = Field(min_length=2, max_length=20)
    connections: list[Connection] = Field(min_length=1, max_length=35)


def _label(value: str) -> str:
    normalized = " ".join(value.split())
    return re.sub(r'["#<>|&`]', lambda match: f"#{ord(match[0])};", normalized)


def to_mermaid(graph: Architecture) -> str:
    lines = [f"flowchart {graph.direction}"]
    node_ids = {}
    layers: dict[str, list[str]] = {}
    shapes = {"component": ('[', ']'), "storage": ('[(', ')]'), "actor": ('([', '])')}

    for index, component in enumerate(graph.components, start=1):
        if component.id in node_ids:
            raise ValueError("Duplicate component ID")
        node_id = f"n{index}"
        node_ids[component.id] = node_id
        opening, closing = shapes[component.kind]
        layers.setdefault(component.layer.strip(), []).append(
            f'{node_id}{opening}"{_label(component.label)}"{closing}'
        )

    for index, (layer, declarations) in enumerate(layers.items(), start=1):
        if layer:
            lines.append(f'    subgraph layer{index} ["{_label(layer)}"]')
            lines.extend(f"        {declaration}" for declaration in declarations)
            lines.append("    end")
        else:
            lines.extend(f"    {declaration}" for declaration in declarations)

    for connection in graph.connections:
        source = node_ids.get(connection.source)
        target = node_ids.get(connection.target)
        if source is None or target is None:
            raise ValueError("Connection references an unknown component")
        label = f'|"{_label(connection.label)}"|' if connection.label.strip() else ""
        lines.append(f"    {source} -->{label} {target}")

    return "\n".join(lines)


async def generate_architecture(prompt: str) -> dict[str, str]:
    response = await llm.generate_text(
        prompt=json.dumps({"diagram_request": prompt}),
        system_prompt=(
            "Design a software architecture or process diagram for the user's request. "
            "Follow the requested components, technologies, and relationships. "
            "Use conceptual names for unspecified technologies and do not invent implementation facts. "
            "Show the main data or control flow with correctly directed arrows. "
            "For process requests, model the stages, handoffs, and important feedback loops. "
            "Keep labels short and the figure readable on a report page. Group related components "
            "into named layers when it clarifies the architecture. Prefer TB for portrait reports, "
            "or use LR if requested or better suited to the flow. "
            "Return only a JSON object with title, direction (TB or LR), components "
            "(2 to 20 objects with unique id, label, optional layer, and kind of component, storage, or actor), "
            "and connections (1 to 35 objects with source and target component IDs and an optional short label). "
            "Use the component kind for process steps, tools, and services."
        ),
        temperature=0.2,
        json_mode=True,
        allow_local_fallback=False,
    )
    graph = Architecture.model_validate_json(response)
    return {"title": graph.title, "source": to_mermaid(graph)}

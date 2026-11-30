import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from backend.agent.researcher import DeepResearchAgent

logger = logging.getLogger(__name__)

ws_router = APIRouter()

@ws_router.websocket("/ws/research")
async def websocket_research_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("WebSocket research client connected.")

    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                msg = json.loads(raw_data)
            except Exception:
                await websocket.send_json({"type": "error", "data": "Invalid JSON format."})
                continue

            action = msg.get("action")
            if action == "start":
                topic = msg.get("topic", "").strip()
                if not topic:
                    await websocket.send_json({"type": "error", "data": "Topic cannot be empty."})
                    continue

                report_type = msg.get("report_type", "comprehensive")
                tone = msg.get("tone", "analytical")
                depth = msg.get("depth", "deep")
                search_engine = msg.get("search_engine")

                async def event_handler(event: dict):
                    try:
                        await websocket.send_json(event)
                    except Exception as e:
                        logger.error(f"Error sending ws event: {e}")

                agent = DeepResearchAgent(
                    topic=topic,
                    report_type=report_type,
                    tone=tone,
                    depth=depth,
                    search_engine=search_engine,
                    on_event=event_handler
                )

                try:
                    await agent.run()
                except Exception as e:
                    logger.exception(f"Deep research agent error: {e}")
                    await websocket.send_json({"type": "error", "data": f"Research failed: {str(e)}"})
            elif action == "ping":
                await websocket.send_json({"type": "pong"})
            else:
                await websocket.send_json({"type": "warning", "data": f"Unknown action: {action}"})

    except WebSocketDisconnect:
        logger.info("WebSocket research client disconnected.")
    except Exception as e:
        logger.error(f"WebSocket session error: {e}")

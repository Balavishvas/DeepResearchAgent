import re
import json
import logging
import asyncio
from typing import AsyncGenerator, Dict, Any, List, Optional
from openai import AsyncOpenAI, NotFoundError, RateLimitError
from backend.config import settings
from backend.storage.db import get_setting, set_setting

logger = logging.getLogger(__name__)

class LLMProvider:
    def __init__(self):
        pass

    def get_active_config(self) -> Dict[str, Any]:
        """Resolves active LLM provider and credentials from DB or settings."""
        provider = get_setting("LLM_PROVIDER", settings.DEFAULT_LLM_PROVIDER)
        api_key = ""
        base_url = None
        model = ""

        if provider == "openai":
            api_key = get_setting("OPENAI_API_KEY", settings.OPENAI_API_KEY) or ""
            base_url = get_setting("OPENAI_BASE_URL", settings.OPENAI_BASE_URL)
            model = get_setting("OPENAI_MODEL", settings.OPENAI_MODEL) or "gpt-4o-mini"
        elif provider == "gemini":
            api_key = get_setting("GEMINI_API_KEY", settings.GEMINI_API_KEY) or ""
            base_url = "https://generativelanguage.googleapis.com/v1beta/openai/"
            model = get_setting("GEMINI_MODEL", settings.GEMINI_MODEL) or "gemini-2.0-flash"
        elif provider == "groq":
            api_key = get_setting("GROQ_API_KEY", settings.GROQ_API_KEY) or ""
            base_url = "https://api.groq.com/openai/v1"
            model = get_setting("GROQ_MODEL", settings.GROQ_MODEL) or "openai/gpt-oss-120b"
        elif provider == "deepseek":
            api_key = get_setting("DEEPSEEK_API_KEY", settings.DEEPSEEK_API_KEY) or ""
            base_url = "https://api.deepseek.com/v1"
            model = get_setting("DEEPSEEK_MODEL", settings.DEEPSEEK_MODEL) or "deepseek-chat"
        elif provider == "ollama":
            api_key = "ollama"
            base_url = get_setting("OLLAMA_BASE_URL", settings.OLLAMA_BASE_URL)
            if not base_url.endswith("/v1"):
                base_url = f"{base_url.rstrip('/')}/v1"
            model = get_setting("OLLAMA_MODEL", settings.OLLAMA_MODEL) or "llama3"

        has_valid_key = bool(api_key and len(api_key.strip()) > 5) or provider == "ollama"

        return {
            "provider": provider,
            "api_key": api_key,
            "base_url": base_url,
            "model": model,
            "is_configured": has_valid_key
        }

    def _get_client(self, config: Dict[str, Any]) -> Optional[AsyncOpenAI]:
        if not config["is_configured"]:
            return None
        return AsyncOpenAI(
            api_key=config["api_key"] or "none",
            base_url=config["base_url"]
        )

    async def _resolve_fallback_model(self, client: AsyncOpenAI, provider: str) -> Optional[str]:
        """Auto-discovers an active chat model when a requested model name returns 404."""
        try:
            model_list = await client.models.list()
            available = [m.id for m in model_list.data if not any(w in m.id for w in ["whisper", "guard", "embedding"])]
            logger.info(f"Available models for {provider}: {available}")
            
            # Priorities
            preferred_order = [
                "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b",
                "llama-3.3-70b-versatile", "llama-3.1-70b-versatile", "llama3-70b-8192",
                "gpt-4o", "gpt-4o-mini", "gemini-2.0-flash"
            ]
            for pref in preferred_order:
                if pref in available:
                    return pref
            if available:
                return available[0]
        except Exception as e:
            logger.warning(f"Could not auto-list models for {provider}: {e}")
        return None

    async def generate_text(
        self,
        prompt: str,
        system_prompt: str = "You are an expert deep research agent.",
        temperature: float = 0.4,
        json_mode: bool = False,
        allow_local_fallback: bool = True
    ) -> str:
        config = self.get_active_config()
        client = self._get_client(config)

        if not client:
            if not allow_local_fallback:
                raise RuntimeError("No language model is configured.")
            logger.info("No active API key configured. Utilizing local synthesis engine.")
            return self._local_fallback(prompt, json_mode)

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ]

        kwargs: Dict[str, Any] = {
            "model": config["model"],
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 4096,
        }

        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        try:
            response = await client.chat.completions.create(**kwargs)
            return response.choices[0].message.content or ""
        except NotFoundError as e:
            logger.warning(f"Model {config['model']} not found (404). Attempting auto-fallback model discovery...")
            fallback_model = await self._resolve_fallback_model(client, config["provider"])
            if fallback_model and fallback_model != config["model"]:
                logger.info(f"Switching to available model: {fallback_model}")
                kwargs["model"] = fallback_model
                # Save working model to DB
                if config["provider"] == "groq":
                    set_setting("GROQ_MODEL", fallback_model)
                elif config["provider"] == "openai":
                    set_setting("OPENAI_MODEL", fallback_model)
                try:
                    retry_resp = await client.chat.completions.create(**kwargs)
                    return retry_resp.choices[0].message.content or ""
                except Exception as retry_err:
                    logger.error(f"Fallback model call failed: {retry_err}")
            if not allow_local_fallback:
                raise
            return self._local_fallback(prompt, json_mode, error=True)
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            if not allow_local_fallback:
                raise
            return self._local_fallback(prompt, json_mode, error=True)

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: str = "You are an expert deep research agent.",
        temperature: float = 0.4,
        groq_prompt: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        config = self.get_active_config()
        client = self._get_client(config)

        if not client:
            return

        compact = config.get("provider") == "groq" and groq_prompt is not None
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": groq_prompt if compact else prompt}
        ]

        model = config["model"]
        output: List[str] = []
        try:
            for attempt in range(3):
                request_messages = messages
                if output:
                    previous_output = "".join(output)
                    request_messages = [
                        *messages,
                        {"role": "assistant", "content": previous_output[-1600:] if compact else previous_output},
                        {"role": "user", "content": (
                            "Continue exactly where the previous response was cut off, including any "
                            "unfinished sentence, heading, or table row. Return only the continuation. "
                            "Finish promptly and include the requested closing sections."
                        )},
                    ]
                kwargs = dict(messages=request_messages, temperature=temperature, max_tokens=2800 if compact else 4096, stream=True)
                if compact and model.startswith("openai/gpt-oss-"):
                    kwargs.update(reasoning_effort="low", max_tokens=3900)
                try:
                    stream = await client.chat.completions.create(model=model, **kwargs)
                except RateLimitError as exc:
                    # The SDK may exhaust its short retries before the token window resets.
                    delay = exc.response.headers.get("retry-after", "60")
                    try:
                        seconds = float(delay)
                    except ValueError:
                        seconds = 60
                    if not 0 <= seconds <= 90:
                        raise
                    logger.warning("Retrying report section after %.1f seconds", seconds)
                    await asyncio.sleep(seconds + 1)
                    stream = await client.chat.completions.create(model=model, **kwargs)
                except NotFoundError:
                    if attempt:
                        raise
                    fallback_model = await self._resolve_fallback_model(client, config["provider"])
                    if not fallback_model or fallback_model == model:
                        raise
                    model = fallback_model
                    kwargs.pop("reasoning_effort", None)
                    stream = await client.chat.completions.create(model=model, **kwargs)
                    if config["provider"] == "groq":
                        set_setting("GROQ_MODEL", model)

                finish_reason = None
                async with stream:
                    async for chunk in stream:
                        if not chunk.choices:
                            continue
                        choice = chunk.choices[0]
                        if choice.delta.content:
                            output.append(choice.delta.content)
                            yield choice.delta.content
                        if choice.finish_reason:
                            finish_reason = choice.finish_reason
                if not output and not attempt:
                    logger.warning("Empty report response (%s), retrying once", finish_reason)
                    continue
                if finish_reason == "stop" and output:
                    return
                if finish_reason != "length" or not output:
                    raise RuntimeError("The model stream ended without a complete response.")
            raise RuntimeError("The model reached its output limit while finishing the report.")
        except Exception as e:
            if output:
                logger.warning("Report stream interrupted: %s", type(e).__name__)
                raise RuntimeError("The report stream ended early. Please retry the research.") from e
            logger.error("Report generation failed: %s, status %s", type(e).__name__, getattr(e, "status_code", None))
            return

    def _local_fallback(self, prompt: str, json_mode: bool, error: bool = False) -> str:
        """Local query planning only."""
        topic_match = re.search(r'Research Topic:\s*"([^"]+)"', prompt, re.IGNORECASE)
        topic = topic_match.group(1) if topic_match else "Inquiry"

        if json_mode:
            return json.dumps({
                "subqueries": [
                    f"{topic} core architecture and technical foundations",
                    f"{topic} recent breakthroughs 2025 2026",
                    f"{topic} market landscape and commercial deployment",
                    f"{topic} comparative benchmarks and performance metrics",
                    f"{topic} critical challenges and future trajectory"
                ]
            })

        raise RuntimeError("No model response available.")

llm = LLMProvider()

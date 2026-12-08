"""
Centralized Fireworks LLM Factory & Fallback Helper
=================================================
Enforces a consistent 2-tier model fallback policy across the entire Cortex backend:
  1st choice: MAIN_MODEL   (default: accounts/fireworks/models/deepseek-v4p1-flash)
  2nd choice: MAIN_MODEL2  (default: accounts/fireworks/models/deepseek-v4p1-flash-1017)

Supports both:
  - LangChain ChatFireworks runnables (`create_chat_llm`)
  - Direct Fireworks REST chat-completion calls (`call_fireworks_chat_completion`)
"""

import json
import logging
import os
import urllib.error
import urllib.request
from typing import Any, Optional, Sequence

from dotenv import load_dotenv
from langchain_fireworks import ChatFireworks

load_dotenv()

logger = logging.getLogger("cortex.llm")

FIREWORKS_CHAT_COMPLETIONS_URL = "https://api.fireworks.ai/inference/v1/chat/completions"

DEFAULT_MAIN_MODEL = "accounts/fireworks/models/deepseek-v4p1-flash"
DEFAULT_MAIN_MODEL2 = "accounts/fireworks/models/deepseek-v4p1-flash-1017"


def get_model_candidates() -> list[str]:
    """Return ordered list of distinct model IDs: [MAIN_MODEL, MAIN_MODEL2]."""
    primary = (os.getenv("MAIN_MODEL") or "").strip() or DEFAULT_MAIN_MODEL
    secondary = (os.getenv("MAIN_MODEL2") or "").strip() or DEFAULT_MAIN_MODEL2

    candidates = [primary]
    if secondary and secondary != primary:
        candidates.append(secondary)
    return candidates


def create_chat_llm(
    *,
    tools: Optional[Sequence[Any]] = None,
    api_key: Optional[str] = None,
    **kwargs: Any,
):
    """
    Create a LangChain ChatFireworks runnable that tries MAIN_MODEL first
    and automatically falls back to MAIN_MODEL2 on any failure.

    If `tools` are provided, binds them on both primary and fallback models
    before wrapping with `.with_fallbacks(...)`.
    """
    resolved_api_key = api_key or os.getenv("FIREWORKS_API_KEY")
    candidates = get_model_candidates()

    runnables = []
    for model_name in candidates:
        llm = ChatFireworks(
            model=model_name,
            api_key=resolved_api_key,
            **kwargs,
        )
        if tools is not None:
            llm = llm.bind_tools(tools)
        runnables.append(llm)

    primary_runnable = runnables[0]
    if len(runnables) == 1:
        return primary_runnable

    return primary_runnable.with_fallbacks(runnables[1:])


def call_fireworks_chat_completion(
    payload: dict[str, Any],
    *,
    api_key: Optional[str] = None,
    timeout: int = 60,
) -> dict[str, Any]:
    """
    Execute a Fireworks `/v1/chat/completions` POST request trying MAIN_MODEL
    first, then falling back to MAIN_MODEL2 if the primary call fails.
    """
    resolved_api_key = api_key or os.getenv("FIREWORKS_API_KEY")
    if not resolved_api_key:
        raise RuntimeError("FIREWORKS_API_KEY environment variable is required")

    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Authorization": f"Bearer {resolved_api_key}",
    }

    candidates = get_model_candidates()
    last_exc: Optional[Exception] = None

    for idx, model_name in enumerate(candidates):
        attempt_payload = {**payload, "model": model_name}
        request = urllib.request.Request(
            FIREWORKS_CHAT_COMPLETIONS_URL,
            data=json.dumps(attempt_payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = ""
            try:
                body = exc.read().decode("utf-8", errors="ignore")
            except Exception:
                pass
            last_exc = RuntimeError(f"HTTP {exc.code} for model '{model_name}': {body or exc.reason}")
            if idx < len(candidates) - 1:
                logger.warning(
                    "[LLM Fallback] Primary model '%s' failed (%s). Retrying with '%s'.",
                    model_name,
                    last_exc,
                    candidates[idx + 1],
                )
        except Exception as exc:
            last_exc = exc
            if idx < len(candidates) - 1:
                logger.warning(
                    "[LLM Fallback] Primary model '%s' failed (%s). Retrying with '%s'.",
                    model_name,
                    exc,
                    candidates[idx + 1],
                )

    if last_exc is not None:
        raise last_exc
    raise RuntimeError("No Fireworks LLM candidates configured")


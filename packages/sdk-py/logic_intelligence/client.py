from __future__ import annotations

import json
import os
from collections.abc import Iterator
from typing import Any

import httpx
from pydantic import BaseModel, Field


def _parse_stream_event(raw: str) -> dict[str, Any]:
    try:
        event = json.loads(raw)
    except json.JSONDecodeError as error:
        raise ValueError("The API returned malformed streaming event data.") from error
    if not isinstance(event, dict):
        raise TypeError("The API streaming event must be a JSON object.")
    return event


class UsageInfo(BaseModel):
    input_tokens: int = 0
    output_tokens: int = 0


class ContentPart(BaseModel):
    type: str = "text"
    text: str = ""


class MessageResponse(BaseModel):
    id: str
    type: str = "message"
    role: str = "assistant"
    model: str
    content: list[ContentPart] = Field(default_factory=list)
    stop_reason: str = "end_turn"
    usage: UsageInfo = Field(default_factory=UsageInfo)
    sources: list[dict[str, Any]] = Field(default_factory=list)

    @property
    def text(self) -> str:
        return "".join(p.text for p in self.content if p.type == "text")


class LogicApiError(Exception):
    def __init__(self, status: int, error_type: str, message: str) -> None:
        super().__init__(f"[{status} {error_type}] {message}")
        self.status = status
        self.error_type = error_type
        self.message = message


class _MessagesResource:
    def __init__(self, client: LogicClient) -> None:
        self._client = client

    def create(
        self,
        *,
        messages: list[dict[str, Any]],
        model: str = "logic-swift-1.0",
        system: str | None = None,
        max_tokens: int = 2048,
        web_search: bool | None = None,
    ) -> MessageResponse:
        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "stream": False,
        }
        if system is not None:
            payload["system"] = system
        if web_search is not None:
            payload["web_search"] = web_search
        data = self._client._request("POST", "/api/v1/messages", json=payload)
        return MessageResponse.model_validate(data)

    def stream_text(
        self,
        *,
        messages: list[dict[str, Any]],
        model: str = "logic-swift-1.0",
        system: str | None = None,
        max_tokens: int = 2048,
    ) -> Iterator[str]:
        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "stream": True,
        }
        if system is not None:
            payload["system"] = system
        with self._client._http.stream(
            "POST",
            f"{self._client.base_url}/api/v1/messages",
            headers=self._client._headers(),
            json=payload,
        ) as resp:
            if resp.status_code >= 400:
                raise LogicApiError(resp.status_code, "api_error", resp.read().decode("utf-8", "replace"))
            for line in resp.iter_lines():
                if not line.startswith("data:"):
                    continue
                raw = line[5:].strip()
                if not raw:
                    continue
                ev = _parse_stream_event(raw)
                if ev.get("type") == "content_block_delta":
                    delta = ev.get("delta") or {}
                    if delta.get("text"):
                        yield str(delta["text"])

    def count_tokens(
        self,
        *,
        messages: list[dict[str, Any]],
        model: str = "logic-swift-1.0",
        system: str | None = None,
    ) -> int:
        payload: dict[str, Any] = {"model": model, "messages": messages}
        if system is not None:
            payload["system"] = system
        data = self._client._request("POST", "/api/v1/messages/count_tokens", json=payload)
        return int(data.get("input_tokens", 0))


class LogicClient:
    def __init__(self, api_key: str | None = None, base_url: str = "https://www.logicintelligencetechnologies.in") -> None:
        resolved = (api_key or os.environ.get("LOGIC_API_KEY") or "").strip()
        if not resolved:
            raise ValueError("Missing API key. Pass api_key=... or set LOGIC_API_KEY.")
        self.api_key = resolved
        self.base_url = base_url.rstrip("/")
        self._http = httpx.Client(timeout=120.0)
        self.messages = _MessagesResource(self)

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.api_key}"}

    def _request(self, method: str, path: str, **kwargs: Any) -> dict[str, Any]:
        resp = self._http.request(method, f"{self.base_url}{path}", headers=self._headers(), **kwargs)
        data = resp.json() if resp.content else {}
        if resp.status_code >= 400:
            err = data.get("error") or {}
            raise LogicApiError(resp.status_code, err.get("type", "api_error"), err.get("message", resp.text))
        return data

    def list_models(self) -> list[dict[str, Any]]:
        return list(self._request("GET", "/api/v1/models").get("data", []))

    def list_files(self) -> list[dict[str, Any]]:
        return list(self._request("GET", "/api/v1/files").get("data", []))

    def list_sessions(self) -> list[dict[str, Any]]:
        return list(self._request("GET", "/api/v1/sessions").get("data", []))

    def close(self) -> None:
        self._http.close()


class AsyncLogicClient:
    def __init__(self, api_key: str | None = None, base_url: str = "https://www.logicintelligencetechnologies.in") -> None:
        resolved = (api_key or os.environ.get("LOGIC_API_KEY") or "").strip()
        if not resolved:
            raise ValueError("Missing API key. Pass api_key=... or set LOGIC_API_KEY.")
        self.api_key = resolved
        self.base_url = base_url.rstrip("/")
        self._http = httpx.AsyncClient(timeout=120.0)

    async def create_message(
        self,
        *,
        messages: list[dict[str, Any]],
        model: str = "logic-swift-1.0",
        system: str | None = None,
        max_tokens: int = 2048,
    ) -> MessageResponse:
        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "stream": False,
        }
        if system is not None:
            payload["system"] = system
        resp = await self._http.post(
            f"{self.base_url}/api/v1/messages",
            headers={"Authorization": f"Bearer {self.api_key}"},
            json=payload,
        )
        data = resp.json()
        if resp.status_code >= 400:
            err = data.get("error") or {}
            raise LogicApiError(resp.status_code, err.get("type", "api_error"), err.get("message", resp.text))
        return MessageResponse.model_validate(data)

    async def aclose(self) -> None:
        await self._http.aclose()

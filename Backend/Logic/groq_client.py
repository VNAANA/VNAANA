import httpx

from Backend.config import DEFAULT_QWEN_COMPLETION_TOKENS
from Backend.Logic.ai_service import AIModelError

GROQ_SUMMARY_MODEL = "openai/gpt-oss-120b"
GROQ_SUMMARY_OPTIONS = {
    "reasoning_effort": "low",
    "include_reasoning": False,
    "max_completion_tokens": 512,
}
GROQ_SOURCE_AWARE_MODEL = "qwen/qwen3.8-27b"
GROQ_SOURCE_AWARE_OPTIONS = {
    "reasoning_effort": "low",
    "reasoning_format": "hidden",
    "temperature": 0.2,
    "max_completion_tokens": DEFAULT_QWEN_COMPLETION_TOKENS,
}


class GroqRequestError(AIModelError):
    def __init__(self, status_code: int):
        super().__init__(f"Groq request failed (HTTP {status_code})")
        self.status_code = status_code


class GroqClient:
    def __init__(
        self,
        api_key: str,
        timeout_seconds: int = 90,
        *,
        model: str = GROQ_SUMMARY_MODEL,
        options: dict | None = None,
    ):
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds
        self.model = model
        self.options = dict(GROQ_SUMMARY_OPTIONS if options is None else options)

    def generate_story_summary(self, prompt: str) -> dict:
        try:
            response = httpx.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "model": self.model,
                    "messages": [{"role": "user", "content": prompt}],
                    **self.options,
                },
                timeout=self.timeout_seconds,
            )
            response.raise_for_status()
            result = response.json()
            choice = result["choices"][0]
            usage = result.get("usage") or {}
            return {
                "text": choice["message"]["content"],
                "finish_reason": choice.get("finish_reason"),
                "reported_model": result.get("model"),
                "usage": {
                    "input_tokens": usage.get("prompt_tokens"),
                    "output_tokens": usage.get("completion_tokens"),
                    "total_tokens": usage.get("total_tokens"),
                },
            }
        except httpx.HTTPStatusError as exc:
            raise GroqRequestError(exc.response.status_code) from None
        except (
            httpx.HTTPError,
            ValueError,
            KeyError,
            IndexError,
            TypeError,
            AttributeError,
        ):
            raise AIModelError(
                "Groq is unavailable or returned an invalid response"
            ) from None

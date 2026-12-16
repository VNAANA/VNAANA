"""App settings, read from environment variables or a .env file."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import Field, PositiveInt, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_ASK_NOVA_STORY_PROMPT_BYTES = 12_000
STORY_ANSWER_TOKENS = 4096
DEFAULT_QWEN_COMPLETION_TOKENS = 4096


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://vnaana:vnaana@localhost:5432/vnaana"
    sql_echo: bool = False
    ai_provider: Literal["ollama", "fontys"] = "ollama"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2"
    ollama_timeout_seconds: int = 90
    fontys_api_key: SecretStr | None = None
    fontys_model: str = "fontys-gpt-5.6-sol"
    fontys_endpoint: str = "https://api.portkey.ai/v1/chat/completions"
    fontys_timeout_seconds: float = 90
    ask_nova_max_story_prompt_bytes: PositiveInt = DEFAULT_ASK_NOVA_STORY_PROMPT_BYTES
    fontys_story_context_tokens: (
        Annotated[int, Field(gt=STORY_ANSWER_TOKENS)] | None
    ) = None

    story_summary_provider: Literal["groq", "ollama"] = "groq"
    story_summary_groq_profile: Literal["stable", "source_aware"] = "source_aware"
    story_summary_groq_token_budget: PositiveInt = 20_000
    story_summary_qwen_max_completion_tokens: Annotated[int, Field(ge=1, le=16_384)] = (
        DEFAULT_QWEN_COMPLETION_TOKENS
    )
    groq_api_key: SecretStr | None = None

    genre_classification_model_path: Path | None = None
    genre_classification_device: str = "cpu"
    genre_classification_pipeline_enabled: bool = False

    supabase_url: str | None = None
    supabase_publishable_key: str | None = None

    # Read from GOOGLE_TRANSLATE_API_KEY. Server-side only, never send it to the frontend.
    google_translate_api_key: str | None = None
    google_translate_timeout_seconds: float = 15
    # When GROQ_API_KEY is set, Groq takes over translating while Google is
    # out of quota. This is how long Google is skipped after that happened.
    translate_backup_cooldown_seconds: float = 300

    # Read from RATE_LIMIT. Requests per client IP for the whole API, in
    # slowapi/limits notation ("60/minute", "1000/hour").
    rate_limit: str = "60/minute"

    @model_validator(mode="after")
    def require_known_fontys_context_for_larger_story_prompts(self) -> Self:
        if (
            self.ai_provider == "fontys"
            and self.ask_nova_max_story_prompt_bytes
            > DEFAULT_ASK_NOVA_STORY_PROMPT_BYTES
            and self.fontys_story_context_tokens is None
        ):
            raise ValueError(
                "FONTYS_STORY_CONTEXT_TOKENS is required to raise "
                "ASK_NOVA_MAX_STORY_PROMPT_BYTES for Fontys"
            )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()

import pytest
from Backend.config import STORY_ANSWER_TOKENS, Settings
from pydantic import ValidationError


def test_ai_limit_defaults(monkeypatch):
    for name in (
        "STORY_SUMMARY_GROQ_TOKEN_BUDGET",
        "STORY_SUMMARY_QWEN_MAX_COMPLETION_TOKENS",
        "ASK_NOVA_MAX_STORY_PROMPT_BYTES",
    ):
        monkeypatch.delenv(name, raising=False)
    settings = Settings(_env_file=None, ai_provider="ollama")
    assert settings.story_summary_groq_token_budget == 20_000
    assert settings.story_summary_qwen_max_completion_tokens == 4096
    assert settings.ask_nova_max_story_prompt_bytes == 12_000


def test_ai_limits_can_be_set_by_environment(monkeypatch):
    monkeypatch.setenv("STORY_SUMMARY_GROQ_TOKEN_BUDGET", "8000")
    monkeypatch.setenv("STORY_SUMMARY_QWEN_MAX_COMPLETION_TOKENS", "2048")
    monkeypatch.setenv("ASK_NOVA_MAX_STORY_PROMPT_BYTES", "24000")
    settings = Settings(_env_file=None, ai_provider="ollama")
    assert settings.story_summary_groq_token_budget == 8000
    assert settings.story_summary_qwen_max_completion_tokens == 2048
    assert settings.ask_nova_max_story_prompt_bytes == 24_000


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("story_summary_groq_token_budget", 0),
        ("story_summary_qwen_max_completion_tokens", 0),
        ("story_summary_qwen_max_completion_tokens", 16_385),
        ("ask_nova_max_story_prompt_bytes", 0),
        ("fontys_story_context_tokens", STORY_ANSWER_TOKENS),
    ],
)
def test_invalid_ai_limit_is_rejected(field, value):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **{field: value})


def test_fontys_requires_explicit_context_for_larger_payload():
    assert (
        Settings(_env_file=None, ai_provider="fontys").fontys_story_context_tokens
        is None
    )
    with pytest.raises(ValidationError, match="FONTYS_STORY_CONTEXT_TOKENS"):
        Settings(
            _env_file=None, ai_provider="fontys", ask_nova_max_story_prompt_bytes=24_000
        )
    settings = Settings(
        _env_file=None,
        ai_provider="fontys",
        ask_nova_max_story_prompt_bytes=24_000,
        fontys_story_context_tokens=16_384,
    )
    assert settings.fontys_story_context_tokens == 16_384

"""Which translator get_translator builds from the settings."""

import pytest

from Backend.Logic.fallback_translator import FallbackTranslator
from Backend.Logic.google_translate_client import GoogleTranslateClient
from Backend.Logic.groq_translator import GroqTranslator
from Backend.Presentation.dependencies import _build_translator, get_translator


@pytest.fixture(autouse=True)
def fresh_translator(monkeypatch):
    # Empty values override a developer's own Backend/.env.
    monkeypatch.setenv("GOOGLE_TRANSLATE_API_KEY", "")
    monkeypatch.setenv("GROQ_API_KEY", "")
    _build_translator.cache_clear()
    yield
    _build_translator.cache_clear()


def test_only_google_configured(monkeypatch):
    monkeypatch.setenv("GOOGLE_TRANSLATE_API_KEY", "google-key")

    translator = get_translator()

    assert isinstance(translator, GoogleTranslateClient)
    assert translator.api_key == "google-key"


def test_only_groq_configured(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "groq-key")

    translator = get_translator()

    assert isinstance(translator, GroqTranslator)
    assert translator.api_key == "groq-key"


def test_nothing_configured_keeps_the_not_configured_error():
    translator = get_translator()

    assert isinstance(translator, GoogleTranslateClient)
    assert translator.api_key is None


def test_both_configured_google_first_then_groq(monkeypatch):
    monkeypatch.setenv("GOOGLE_TRANSLATE_API_KEY", "google-key")
    monkeypatch.setenv("GROQ_API_KEY", "groq-key")
    monkeypatch.setenv("TRANSLATE_BACKUP_COOLDOWN_SECONDS", "120")

    translator = get_translator()

    assert isinstance(translator, FallbackTranslator)
    assert [name for name, _ in translator.translators] == ["google", "groq"]
    assert [client.api_key for _, client in translator.translators] == [
        "google-key",
        "groq-key",
    ]
    assert translator.cooldown_seconds == 120


def test_the_same_translator_is_shared_between_requests(monkeypatch):
    monkeypatch.setenv("GOOGLE_TRANSLATE_API_KEY", "google-key")
    monkeypatch.setenv("GROQ_API_KEY", "groq-key")

    # Shared, so the cooldown of an out-of-quota key isn't forgotten per request.
    assert get_translator() is get_translator()

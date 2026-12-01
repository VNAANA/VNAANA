"""GroqTranslator against a fake HTTP transport. Never calls Groq."""

import json

import httpx
import pytest

from Backend.Logic.exceptions import (
    TranslationQuotaExceededError,
    TranslationUnavailableError,
)
from Backend.Logic.groq_translator import (
    GROQ_CHAT_URL,
    GROQ_TRANSLATION_MODEL,
    GroqTranslator,
)


def answer(translations, finish_reason="stop"):
    content = json.dumps({"translations": translations})
    return {
        "choices": [{"message": {"content": content}, "finish_reason": finish_reason}]
    }


def translator_with(handler):
    http = httpx.Client(transport=httpx.MockTransport(handler))
    return GroqTranslator(api_key="test-key", http_client=http)


def translator_returning(status=200, body=None, requests=None, error=None):
    def handler(request):
        if requests is not None:
            requests.append(request)
        if error is not None:
            raise error
        return httpx.Response(status, json=body)

    return translator_with(handler)


def echo_handler(requests):
    """Answers every request with its own texts, marked as translated."""

    def handler(request):
        requests.append(request)
        payload = json.loads(request.content)
        texts = json.loads(payload["messages"][1]["content"])["texts"]
        return httpx.Response(200, json=answer([f"en:{text}" for text in texts]))

    return handler


def test_sends_all_texts_in_one_request_with_the_key_in_a_header():
    requests = []
    translator = translator_returning(
        body=answer(["Title", "Context"]), requests=requests
    )

    result = translator.translate(["Titel", "Context"], source="nl", target="en")

    assert result == ["Title", "Context"]
    assert len(requests) == 1
    request = requests[0]
    assert str(request.url) == GROQ_CHAT_URL
    assert request.headers["Authorization"] == "Bearer test-key"
    payload = json.loads(request.content)
    assert payload["model"] == GROQ_TRANSLATION_MODEL
    assert payload["response_format"] == {"type": "json_object"}
    assert json.loads(payload["messages"][1]["content"]) == {
        "source": "nl",
        "target": "en",
        "texts": ["Titel", "Context"],
    }


def test_nothing_to_translate_makes_no_request():
    requests = []
    translator = translator_returning(requests=requests)

    assert translator.translate([], source="nl", target="en") == []
    assert requests == []


@pytest.mark.parametrize("key", [None, "", "   "])
def test_missing_key_fails_before_calling_groq(key):
    translator = GroqTranslator(api_key=key)

    with pytest.raises(TranslationUnavailableError, match="not configured"):
        translator.translate(["Titel"], source="nl", target="en")


def test_rate_limit_is_a_quota_error():
    translator = translator_returning(status=429, body={"error": {}})

    with pytest.raises(TranslationQuotaExceededError, match="quota"):
        translator.translate(["Titel"], source="nl", target="en")


def test_other_http_errors_do_not_leak_the_text():
    translator = translator_returning(status=500, body={"error": {}})

    with pytest.raises(TranslationUnavailableError) as raised:
        translator.translate(["Geheime titel"], source="nl", target="en")

    assert "HTTP 500" in raised.value.message
    assert "Geheime" not in raised.value.message
    assert not isinstance(raised.value, TranslationQuotaExceededError)


def test_network_error():
    translator = translator_returning(error=httpx.ConnectError("down"))

    with pytest.raises(TranslationUnavailableError, match="unavailable"):
        translator.translate(["Titel"], source="nl", target="en")


@pytest.mark.parametrize(
    "body",
    [
        {"unexpected": True},
        {"choices": []},
        {"choices": [{"message": {"content": "not json"}, "finish_reason": "stop"}]},
        {"choices": [{"message": {"content": "{}"}, "finish_reason": "stop"}]},
        answer("not a list"),
        answer(["only one"]),
        answer(["Title", 5]),
        answer(["Title", "Context"], finish_reason="length"),
    ],
)
def test_invalid_or_incomplete_answers(body):
    translator = translator_returning(body=body)

    with pytest.raises(TranslationUnavailableError, match="invalid response"):
        translator.translate(["Titel", "Context"], source="nl", target="en")


def test_large_batches_are_split_and_keep_their_order():
    requests = []
    translator = translator_with(echo_handler(requests))
    texts = [f"{i}-" + "a" * 1_500 for i in range(5)]

    result = translator.translate(texts, source="nl", target="en")

    assert result == [f"en:{text}" for text in texts]
    assert len(requests) == 3


def test_one_text_over_the_budget_still_gets_its_own_request():
    requests = []
    translator = translator_with(echo_handler(requests))

    result = translator.translate(["a" * 10_000, "b"], source="nl", target="en")

    assert result == ["en:" + "a" * 10_000, "en:b"]
    assert len(requests) == 2

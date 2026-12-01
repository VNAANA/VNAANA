"""FallbackTranslator with fake translators. Never calls a real API."""

import pytest

from Backend.Logic.exceptions import (
    TranslationQuotaExceededError,
    TranslationUnavailableError,
)
from Backend.Logic.fallback_translator import FallbackTranslator


class FakeTranslator:
    def __init__(self, name, error=None):
        self.name = name
        self.error = error
        self.calls = 0

    def translate(self, texts, *, source, target):
        self.calls += 1
        if self.error is not None:
            raise self.error
        return [f"{self.name}:{text}" for text in texts]


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def out_of_quota():
    return TranslationQuotaExceededError("Translation quota exceeded, try again later")


def make(main, backup, cooldown=300, clock=None):
    return FallbackTranslator(
        [("main", main), ("backup", backup)],
        cooldown_seconds=cooldown,
        clock=clock or FakeClock(),
    )


def test_uses_the_main_key_when_it_works():
    main, backup = FakeTranslator("main"), FakeTranslator("backup")

    result = make(main, backup).translate(["Titel"], source="nl", target="en")

    assert result == ["main:Titel"]
    assert backup.calls == 0


def test_switches_to_the_backup_when_the_main_key_is_out_of_quota():
    main = FakeTranslator("main", error=out_of_quota())
    backup = FakeTranslator("backup")

    result = make(main, backup).translate(["Titel"], source="nl", target="en")

    assert result == ["backup:Titel"]


def test_main_key_is_skipped_while_cooling_down():
    main = FakeTranslator("main", error=out_of_quota())
    backup = FakeTranslator("backup")
    translator = make(main, backup)

    for _ in range(5):
        translator.translate(["Titel"], source="nl", target="en")

    assert main.calls == 1
    assert backup.calls == 5


def test_main_key_is_tried_again_after_the_cooldown():
    clock = FakeClock()
    main = FakeTranslator("main", error=out_of_quota())
    backup = FakeTranslator("backup")
    translator = make(main, backup, cooldown=300, clock=clock)

    translator.translate(["Titel"], source="nl", target="en")
    main.error = None
    clock.now += 301

    assert translator.translate(["Titel"], source="nl", target="en") == ["main:Titel"]


def test_other_errors_do_not_switch_to_the_backup():
    main = FakeTranslator(
        "main", error=TranslationUnavailableError("Translation service is unavailable")
    )
    backup = FakeTranslator("backup")

    with pytest.raises(TranslationUnavailableError, match="unavailable"):
        make(main, backup).translate(["Titel"], source="nl", target="en")

    assert backup.calls == 0


def test_raises_the_quota_error_when_every_key_is_out():
    main = FakeTranslator("main", error=out_of_quota())
    backup = FakeTranslator("backup", error=out_of_quota())

    with pytest.raises(TranslationQuotaExceededError, match="quota"):
        make(main, backup).translate(["Titel"], source="nl", target="en")


def test_every_key_is_tried_again_when_all_are_cooling_down():
    main = FakeTranslator("main", error=out_of_quota())
    backup = FakeTranslator("backup", error=out_of_quota())
    translator = make(main, backup)

    with pytest.raises(TranslationQuotaExceededError):
        translator.translate(["Titel"], source="nl", target="en")

    # Both are cooling down now, but the quota may have reset, so both get tried.
    backup.error = None
    assert translator.translate(["Titel"], source="nl", target="en") == ["backup:Titel"]
    assert main.calls == 2


def test_needs_at_least_one_translator():
    with pytest.raises(ValueError):
        FallbackTranslator([])

"""Translator that switches to a backup when a key runs out of quota.

Translators are tried in order. Only a quota error moves on to the next one;
any other failure (network, refused request, bad response) is raised as-is,
because the backup would most likely fail the same way.
"""

import logging
import threading
import time

from Backend.Logic.exceptions import TranslationQuotaExceededError
from Backend.Logic.ports.translator import Translator

logger = logging.getLogger(__name__)


class FallbackTranslator:
    def __init__(
        self,
        translators: list[tuple[str, Translator]],
        cooldown_seconds: float = 300,
        clock=time.monotonic,
    ):
        """translators: (name, translator) pairs, the main one first. The name
        is only used in log messages, so never put a key in it."""
        if not translators:
            raise ValueError("At least one translator is required")

        self.translators = translators
        self.cooldown_seconds = cooldown_seconds
        self.clock = clock
        self._out_of_quota_until: dict[str, float] = {}
        # Plain def endpoints run in a threadpool, so requests can overlap.
        self._lock = threading.Lock()

    def translate(self, texts: list[str], *, source: str, target: str) -> list[str]:
        last_error: TranslationQuotaExceededError | None = None

        for name, translator in self._in_order():
            try:
                return translator.translate(texts, source=source, target=target)
            except TranslationQuotaExceededError as exc:
                last_error = exc
                self._mark_out_of_quota(name)
                logger.warning("Translation key '%s' is out of quota", name)

        assert last_error is not None
        raise last_error

    def _in_order(self) -> list[tuple[str, Translator]]:
        """Translators that aren't cooling down, in their original order.

        When every one of them is cooling down, all are tried anyway: the
        quota may have reset already, and that is no worse than having no
        backup at all.
        """
        now = self.clock()
        with self._lock:
            available = [
                (name, translator)
                for name, translator in self.translators
                if self._out_of_quota_until.get(name, 0) <= now
            ]
        return available or self.translators

    def _mark_out_of_quota(self, name: str) -> None:
        with self._lock:
            self._out_of_quota_until[name] = self.clock() + self.cooldown_seconds

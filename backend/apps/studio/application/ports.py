"""Studio ports — driven interfaces the use cases depend on."""
from __future__ import annotations

from typing import Protocol


class AudioService(Protocol):
    def process(
        self, *, kind: str, audio_url: str, job_id: int
    ) -> dict[str, str]: ...


class JobQueue(Protocol):
    def enqueue(self, job_id: int) -> None: ...

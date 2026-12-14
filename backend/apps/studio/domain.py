"""Studio domain rules — framework agnostic."""
from __future__ import annotations


class StudioError(Exception):
    """Base class for studio domain errors."""


class InvalidKind(StudioError):
    """Requested studio job kind is not supported."""


class MissingAudio(StudioError):
    """No audio was provided for the job."""


class StudioUnavailable(StudioError):
    """Studio cannot safely accept or process this job."""


AUDIO_UNAVAILABLE_MESSAGE = (
    'El procesamiento de audio aún no está disponible. '
    'No se descontarán créditos. Inténtalo más tarde.'
)


# 'cover' (carátula generativa) no está implementado en el Audio Service
# (Modal) todavía: no se ofrece ni se cobra hasta implementarlo.
KINDS = ('master', 'stems', 'metadata')

CREDIT_COST = {
    'master': 1,
    'stems': 3,
    'metadata': 1,
}


def cost_for(kind: str) -> int:
    if kind not in CREDIT_COST:
        raise InvalidKind('Tipo de job inválido.')
    return CREDIT_COST[kind]

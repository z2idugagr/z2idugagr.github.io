"""Routing contracts. These adapters never impersonate a provider session."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Adapter:
    capability: str
    channel: str

class ChatGPT(Adapter):
    def __init__(self):
        super().__init__('strategy', 'GitHub Issues / acceptance')

class Codex(Adapter):
    def __init__(self):
        super().__init__('engineering', 'GitHub Issues / PR')

class DOT(Adapter):
    def __init__(self):
        super().__init__('operations', 'Operations workbook / GitHub')

class Muse(Adapter):
    def __init__(self):
        super().__init__('content', 'Drive handoff / operations workbook')

ROLES = {c.__name__: c() for c in (ChatGPT, Codex, DOT, Muse)}
ROUTE = {v.capability: k for k, v in ROLES.items()}
REPOS = ('z2idugagr/z2idugagr.github.io', 'z2idugagr/hankloc-redirect')

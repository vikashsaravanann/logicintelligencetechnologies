"""A GPT-style language model built up from a single neuron.

Follows the Creation Map in Logic Super Intelligence's knowledge file:

    numbers -> weighted sum -> neuron -> layer -> network -> attention ->
    transformer block -> stacked blocks -> next-token prediction (LLM)

Nothing here is downloaded: every weight starts random and is learned by
``train.py``. Sizes are chosen so the small models train on one free Kaggle
T4 GPU (Item 101); logic-small needs a day or more.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass

import torch
import torch.nn.functional as F
from torch import nn


# ----------------------------------------------------------------- §2 one neuron
class Neuron(nn.Module):
    """z = w·x + b, y = activation(z). Kept for teaching; layers below batch many of these."""

    def __init__(self, n_inputs: int) -> None:
        super().__init__()
        self.w = nn.Parameter(torch.randn(n_inputs) * 0.1)
        self.b = nn.Parameter(torch.zeros(()))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return torch.tanh(x @ self.w + self.b)


# ----------------------------------------------------------------- configs
@dataclass(frozen=True)
class LogicConfig:
    name: str = "logic-nano"
    vocab_size: int = 8192
    context: int = 256
    n_layer: int = 4
    n_head: int = 4
    n_embd: int = 256
    dropout: float = 0.1

    def to_dict(self) -> dict:
        return asdict(self)


# Approximate parameter counts with an 8K vocabulary.
PRESETS: dict[str, LogicConfig] = {
    # ~4M params: minutes on a laptop CPU or a T4. Learns LIT's wording and facts.
    "logic-nano": LogicConfig("logic-nano", context=256, n_layer=4, n_head=4, n_embd=256),
    # ~30M params: a few hours on one T4.
    "logic-micro": LogicConfig("logic-micro", context=512, n_layer=8, n_head=8, n_embd=512),
    # ~110M params (GPT-2 small scale): ~2.5B tokens, roughly one week of free Kaggle T4 time.
    "logic-small": LogicConfig("logic-small", vocab_size=16384, context=1024, n_layer=12, n_head=12, n_embd=768),
    # ~350M params (GPT-2 medium scale): ~7B tokens; needs a rented GPU (about 100 T4-hours).
    "logic-medium": LogicConfig("logic-medium", vocab_size=32768, context=1024, n_layer=24, n_head=16, n_embd=1024),
}
# Names by size, for the AI Lab and docs.
PRESETS["logic-30m"] = PRESETS["logic-micro"]
PRESETS["logic-125m"] = PRESETS["logic-small"]
PRESETS["logic-350m"] = PRESETS["logic-medium"]


def tokens_needed(cfg: LogicConfig) -> int:
    """About 20 training tokens per parameter (Chinchilla rule of thumb)."""
    approx = 12 * cfg.n_layer * cfg.n_embd**2 + cfg.vocab_size * cfg.n_embd
    return 20 * approx


# ----------------------------------------------------------------- §8 attention
class CausalSelfAttention(nn.Module):
    """Attention(Q, K, V) = softmax(QK^T / sqrt(d_k)) V, masked so a token only sees the past."""

    def __init__(self, cfg: LogicConfig) -> None:
        super().__init__()
        assert cfg.n_embd % cfg.n_head == 0, "n_embd must divide by n_head"
        self.n_head = cfg.n_head
        self.qkv = nn.Linear(cfg.n_embd, 3 * cfg.n_embd)
        self.proj = nn.Linear(cfg.n_embd, cfg.n_embd)
        self.dropout = cfg.dropout

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        b, t, c = x.shape
        q, k, v = self.qkv(x).split(c, dim=2)
        q, k, v = (z.view(b, t, self.n_head, c // self.n_head).transpose(1, 2) for z in (q, k, v))
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, dropout_p=self.dropout if self.training else 0.0)
        return self.proj(y.transpose(1, 2).contiguous().view(b, t, c))


class MLP(nn.Module):
    """A layer of neurons (h = GELU(Wx + b)) and a projection back: the feed-forward network."""

    def __init__(self, cfg: LogicConfig) -> None:
        super().__init__()
        self.up = nn.Linear(cfg.n_embd, 4 * cfg.n_embd)
        self.down = nn.Linear(4 * cfg.n_embd, cfg.n_embd)
        self.drop = nn.Dropout(cfg.dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.drop(self.down(F.gelu(self.up(x))))


class Block(nn.Module):
    """Transformer block: attention + MLP, each with LayerNorm and a residual connection."""

    def __init__(self, cfg: LogicConfig) -> None:
        super().__init__()
        self.ln1 = nn.LayerNorm(cfg.n_embd)
        self.attn = CausalSelfAttention(cfg)
        self.ln2 = nn.LayerNorm(cfg.n_embd)
        self.mlp = MLP(cfg)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x + self.attn(self.ln1(x))
        return x + self.mlp(self.ln2(x))


# ----------------------------------------------------------------- §9 the LLM
class LogicLM(nn.Module):
    def __init__(self, cfg: LogicConfig) -> None:
        super().__init__()
        self.cfg = cfg
        self.tok = nn.Embedding(cfg.vocab_size, cfg.n_embd)  # token -> vector
        self.pos = nn.Embedding(cfg.context, cfg.n_embd)  # position -> vector
        self.drop = nn.Dropout(cfg.dropout)
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.n_layer))
        self.ln_f = nn.LayerNorm(cfg.n_embd)
        self.head = nn.Linear(cfg.n_embd, cfg.vocab_size, bias=False)
        self.head.weight = self.tok.weight  # weight tying: same matrix reads and writes tokens
        self.apply(self._init)
        for name, p in self.named_parameters():  # scaled init for residual projections (GPT-2)
            if name.endswith(("proj.weight", "down.weight")):
                nn.init.normal_(p, mean=0.0, std=0.02 / math.sqrt(2 * cfg.n_layer))

    @staticmethod
    def _init(m: nn.Module) -> None:
        if isinstance(m, nn.Linear):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)
            if m.bias is not None:
                nn.init.zeros_(m.bias)
        elif isinstance(m, nn.Embedding):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)

    def n_params(self) -> int:
        return sum(p.numel() for p in self.parameters()) - self.pos.weight.numel()

    def forward(self, idx: torch.Tensor, targets: torch.Tensor | None = None):
        _, t = idx.shape
        if t > self.cfg.context:
            raise ValueError(f"sequence of {t} tokens exceeds context {self.cfg.context}")
        pos = torch.arange(t, device=idx.device)
        x = self.drop(self.tok(idx) + self.pos(pos))
        for block in self.blocks:
            x = block(x)
        logits = self.head(self.ln_f(x))
        loss = None
        if targets is not None:
            # §5: cross-entropy between predicted next-token distribution and the real next token.
            loss = F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1), ignore_index=-1)
        return logits, loss

    @torch.no_grad()
    def generate(self, idx: torch.Tensor, max_new_tokens: int, temperature: float = 0.8, top_k: int | None = 50, stop_id: int | None = None) -> torch.Tensor:
        for _ in range(max_new_tokens):
            logits, _ = self(idx[:, -self.cfg.context :])
            logits = logits[:, -1, :] / max(temperature, 1e-5)
            if top_k:
                v, _ = torch.topk(logits, min(top_k, logits.size(-1)))
                logits[logits < v[:, [-1]]] = -float("inf")
            nxt = torch.multinomial(F.softmax(logits, dim=-1), num_samples=1)
            idx = torch.cat((idx, nxt), dim=1)
            if stop_id is not None and int(nxt[0, 0]) == stop_id:
                break
        return idx

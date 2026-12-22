"""Byte-level BPE tokenizer, written from scratch.

Every UTF-8 byte is a starting token (so Tamil, English, Tanglish, code and
emoji are all representable with no "unknown" token). Training repeatedly merges
the most frequent adjacent pair into a new token until the vocabulary size is
reached. This is the same idea used by GPT-2-style tokenizers, kept small and
readable (Creation Map §8 step 1: tokenisation).
"""

from __future__ import annotations

import json
import re
from collections import Counter
from itertools import pairwise
from pathlib import Path

# Split text into chunks before merging so merges never cross word/number/space boundaries.
_PRETOKEN = re.compile(r"""'(?:s|t|re|ve|m|ll|d)| ?[^\W\d_]+| ?\d{1,3}| ?[^\s\w]+|\s+(?!\S)|\s+""", re.UNICODE)

SPECIAL_TOKENS = ["<|endoftext|>", "<|user|>", "<|assistant|>", "<|system|>"]


def _merge(ids: list[int], pair: tuple[int, int], new_id: int) -> list[int]:
    out: list[int] = []
    i = 0
    while i < len(ids):
        if i < len(ids) - 1 and ids[i] == pair[0] and ids[i + 1] == pair[1]:
            out.append(new_id)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out


class BPETokenizer:
    def __init__(self) -> None:
        self.merges: dict[tuple[int, int], int] = {}
        self.vocab: dict[int, bytes] = {i: bytes([i]) for i in range(256)}
        self.special: dict[str, int] = {}

    # ------------------------------------------------------------------ training
    def train(self, text: str, vocab_size: int, verbose: bool = False) -> None:
        if vocab_size < 256 + len(SPECIAL_TOKENS):
            raise ValueError("vocab_size must be at least 260")
        chunks = Counter(_PRETOKEN.findall(text))
        words = {chunk: list(chunk.encode("utf-8")) for chunk in chunks}
        n_merges = vocab_size - 256 - len(SPECIAL_TOKENS)
        for step in range(n_merges):
            pairs: Counter[tuple[int, int]] = Counter()
            for chunk, ids in words.items():
                freq = chunks[chunk]
                for a, b in pairwise(ids):
                    pairs[(a, b)] += freq
            if not pairs:
                break
            best = max(pairs, key=pairs.get)
            new_id = 256 + step
            self.merges[best] = new_id
            self.vocab[new_id] = self.vocab[best[0]] + self.vocab[best[1]]
            for chunk, ids in words.items():
                words[chunk] = _merge(ids, best, new_id)
            if verbose and step % 200 == 0:
                print(f"merge {step}/{n_merges}: {self.vocab[new_id]!r}")
        base = 256 + len(self.merges)
        self.special = {tok: base + i for i, tok in enumerate(SPECIAL_TOKENS)}

    # ------------------------------------------------------------------ use
    @property
    def vocab_size(self) -> int:
        return 256 + len(self.merges) + len(self.special)

    def _encode_chunk(self, chunk: str) -> list[int]:
        ids = list(chunk.encode("utf-8"))
        while len(ids) >= 2:
            # Apply the earliest-learned merge available (same order as training).
            candidates = {p for p in pairwise(ids) if p in self.merges}
            if not candidates:
                break
            pair = min(candidates, key=lambda p: self.merges[p])
            ids = _merge(ids, pair, self.merges[pair])
        return ids

    def encode(self, text: str, allow_special: bool = True) -> list[int]:
        if allow_special and self.special:
            pattern = "(" + "|".join(re.escape(t) for t in self.special) + ")"
            parts = re.split(pattern, text)
        else:
            parts = [text]
        out: list[int] = []
        for part in parts:
            if part in self.special:
                out.append(self.special[part])
            elif part:
                for chunk in _PRETOKEN.findall(part):
                    out.extend(self._encode_chunk(chunk))
        return out

    def decode(self, ids: list[int]) -> str:
        inverse = {v: k for k, v in self.special.items()}
        data = b"".join(inverse[i].encode("utf-8") if i in inverse else self.vocab[i] for i in ids)
        return data.decode("utf-8", errors="replace")

    # ------------------------------------------------------------------ files
    def save(self, path: str | Path) -> None:
        Path(path).write_text(
            json.dumps(
                {
                    "type": "lit-byte-bpe",
                    "merges": [[a, b, i] for (a, b), i in self.merges.items()],
                    "special": self.special,
                },
                ensure_ascii=False,
            )
        )

    @classmethod
    def load(cls, path: str | Path) -> BPETokenizer:
        data = json.loads(Path(path).read_text())
        tok = cls()
        for a, b, i in sorted(data["merges"], key=lambda m: m[2]):
            tok.merges[(a, b)] = i
            tok.vocab[i] = tok.vocab[a] + tok.vocab[b]
        tok.special = {k: int(v) for k, v in data["special"].items()}
        return tok

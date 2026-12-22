"""Corpus loading and batching for pre-training."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import torch

HERE = Path(__file__).resolve().parent.parent
DATA = HERE / "data"


def load_text(source: str, max_chars: int = 200_000_000) -> str:
    """Return training text. ``lit`` is LIT's own corpus; others are public Hugging Face corpora."""
    if source == "lit":
        path = DATA / "lit_corpus.txt"
        if not path.exists():
            raise FileNotFoundError("Run `npm run training:corpus` from the repo root to create data/lit_corpus.txt")
        return path.read_text(encoding="utf-8")[:max_chars]
    from datasets import load_dataset  # optional dependency

    if source == "tinystories":
        ds = load_dataset("roneneldan/TinyStories", split="train", streaming=True)
        key = "text"
    elif source == "fineweb-edu":
        ds = load_dataset("HuggingFaceFW/fineweb-edu", name="sample-10BT", split="train", streaming=True)
        key = "text"
    else:
        raise ValueError(f"unknown data source {source!r}")
    parts: list[str] = []
    total = 0
    for row in ds:
        parts.append(row[key])
        total += len(row[key])
        if total >= max_chars:
            break
    return "\n<|endoftext|>\n".join(parts)


def encode_to_file(tokenizer, text: str, path: Path) -> np.ndarray:
    ids = np.array(tokenizer.encode(text), dtype=np.uint16 if tokenizer.vocab_size < 65536 else np.uint32)
    ids.tofile(path)
    return ids


def split(ids: np.ndarray, val_fraction: float = 0.05) -> tuple[np.ndarray, np.ndarray]:
    """Hold out the END of the corpus for validation (never seen in training)."""
    n = int(len(ids) * (1 - val_fraction))
    return ids[:n], ids[n:]


def get_batch(ids: np.ndarray, batch: int, context: int, device: str, generator: np.random.Generator) -> tuple[torch.Tensor, torch.Tensor]:
    if len(ids) <= context + 1:
        raise ValueError(f"corpus has {len(ids)} tokens; need more than context={context}")
    starts = generator.integers(0, len(ids) - context - 1, size=batch)
    x = torch.from_numpy(np.stack([ids[s : s + context].astype(np.int64) for s in starts]))
    y = torch.from_numpy(np.stack([ids[s + 1 : s + 1 + context].astype(np.int64) for s in starts]))
    if device.startswith("cuda"):
        return x.pin_memory().to(device, non_blocking=True), y.pin_memory().to(device, non_blocking=True)
    return x.to(device), y.to(device)

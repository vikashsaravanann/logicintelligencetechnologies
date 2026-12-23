"""Recompute every number shown in two @neuron.machinelearning carousels.

Carousel A "What is Deep Learning" (10 Dec 2026, 9 slides) and carousel B
"AI wasn't built in Silicon Valley" (12 Dec 2026, 12 slides). Each check
returns (name, shown_on_slide, recomputed, ok). Run: python verify_carousels.py
"""
from __future__ import annotations

import math

import numpy as np


def checks() -> list[tuple[str, str, str, bool]]:
    out: list[tuple[str, str, str, bool]] = []

    def add(name: str, shown: float, got: float, tol: float = 5e-4) -> None:
        out.append((name, f"{shown}", f"{got:.4f}", abs(shown - got) <= tol))

    # A2: one neuron, x=[0.5,0.8], w=[1.2,-0.4], b=0.1
    x = np.array([0.5, 0.8]); w = np.array([1.2, -0.4]); b = 0.1
    z = float(w @ x + b)
    add("A2 weighted sum z", 0.38, z)
    add("A2 sigmoid(z)", 0.594, 1 / (1 + math.exp(-z)))

    # A4: cross-entropy points on the curve L = -log p
    add("A4 coin flip -log 0.5", 0.693, -math.log(0.5))
    add("A4 confident+wrong -log 0.1", 2.303, -math.log(0.1))
    add("A4 confident+right -log 0.9", 0.105, -math.log(0.9))

    # A5: x=2, w=3, target 10, L=(z-10)^2
    xv, wv, t = 2.0, 3.0, 10.0
    zv = wv * xv
    add("A5 output z", 6, zv)
    add("A5 loss", 16, (zv - t) ** 2)
    add("A5 dL/dz", -8, 2 * (zv - t))
    grad = 2 * (zv - t) * xv
    add("A5 dL/dw", -16, grad)

    # A6: one gradient step, lr 0.1
    w2 = wv - 0.1 * grad
    add("A6 new w", 4.6, w2)
    add("A6 new output", 9.2, w2 * xv)
    add("A6 new loss", 0.64, (w2 * xv - t) ** 2)
    # The slide's chart is titled L(w) = (2w - 10)^2: same function, since x=2.

    # A3 says 84 neurons, 1,141 weights, 6 hidden tanh layers, 2-D input,
    # softmax output. The slides don't give the layer widths, and many layouts
    # fit (e.g. 2-4-4-22-12-20-21-1 counting the output neuron). So this only
    # checks that the two numbers are consistent, not the exact layout.
    example = [2, 4, 4, 22, 12, 20, 21, 1]
    neurons = sum(example[1:])
    params = sum(a * c + c for a, c in zip(example, example[1:]))
    out.append(("A3 84 neurons + 1,141 weights possible with 6 hidden layers",
                "84 / 1141", f"{neurons} / {params}", neurons == 84 and params == 1141))

    # Seed reel: 784 -> 128 -> 10 MLP
    p = 784 * 128 + 128 + 128 * 10 + 10
    out.append(("Reel 784-128-10 parameters", "101770", str(p), p == 101770))

    # A7: 720 points, 216 held out -> 504 trained (A3 says "trained on 504 points")
    out.append(("A7 train points 720-216", "504", str(720 - 216), 720 - 216 == 504))
    # CNN reel: 589/597 correct
    add("Reel 589/597 accuracy %", 98.66, 100 * 589 / 597, tol=0.01)

    # B5: Markov counted 20,000 letters: 8,638 vowels + 11,362 consonants
    out.append(("B5 vowels+consonants", "20000", str(8638 + 11362), 8638 + 11362 == 20000))
    # B12: "254 years" from Bayes 1763 to 2017
    out.append(("B12 years 1763->2017", "254", str(2017 - 1763), 2017 - 1763 == 254))
    # B8: Rosenblatt born 11 Jul 1928, died 11 Jul 1971 -> 43rd birthday
    out.append(("B8 age at death", "43", str(1971 - 1928), 1971 - 1928 == 43))
    return out


if __name__ == "__main__":
    rows = checks()
    width = max(len(r[0]) for r in rows)
    for name, shown, got, ok in rows:
        print(f"{'OK ' if ok else 'BAD'} {name:<{width}}  shown={shown:<10} recomputed={got}")
    bad = [r for r in rows if not r[3]]
    print(f"\n{len(rows) - len(bad)}/{len(rows)} checks match")
    raise SystemExit(1 if bad else 0)

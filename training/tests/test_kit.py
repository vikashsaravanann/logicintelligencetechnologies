import math

import numpy as np
import torch

from lit_llm.data import get_batch, split
from lit_llm.model import PRESETS, LogicConfig, LogicLM, Neuron
from lit_llm.tokenizer import BPETokenizer
from train import lr_at

TEXT = "Logic Intelligence Technologies, Coimbatore. லாஜிக் இன்டெலிஜென்ஸ். Logic Voice and Groundline. " * 40


def test_tokenizer_round_trips_english_tamil_and_specials():
    tok = BPETokenizer()
    tok.train(TEXT, vocab_size=300)
    for s in ["Logic Voice ₹25,000", "லாஜிக் இன்டெலிஜென்ஸ்", "<|user|>hi<|assistant|>ok<|endoftext|>"]:
        assert tok.decode(tok.encode(s)) == s
    assert len(tok.encode("Logic Intelligence")) < len(b"Logic Intelligence")  # merges compress


def test_tokenizer_save_load(tmp_path):
    tok = BPETokenizer()
    tok.train(TEXT, vocab_size=280)
    tok.save(tmp_path / "t.json")
    again = BPETokenizer.load(tmp_path / "t.json")
    assert again.encode(TEXT[:200]) == tok.encode(TEXT[:200])
    assert again.vocab_size == tok.vocab_size


def test_neuron_is_weighted_sum_plus_activation():
    n = Neuron(3)
    with torch.no_grad():
        n.w.copy_(torch.tensor([1.0, -2.0, 0.5]))
        n.b.fill_(0.25)
    x = torch.tensor([2.0, 1.0, 4.0])
    assert math.isclose(float(n(x)), math.tanh(2 - 2 + 2 + 0.25), rel_tol=1e-6)


def test_model_is_causal_and_learns():
    torch.manual_seed(0)
    cfg = LogicConfig(vocab_size=64, context=16, n_layer=2, n_head=2, n_embd=32, dropout=0.0)
    m = LogicLM(cfg)
    x = torch.randint(0, 64, (1, 16))
    y = x.clone()
    y[0, -1] = (y[0, -1] + 1) % 64  # change only the last token
    a, _ = m(x)
    b, _ = m(y)
    assert torch.allclose(a[0, :-1], b[0, :-1], atol=1e-5)  # earlier positions never see the future
    # Memorise one sequence: loss must fall well below chance (ln 64 ≈ 4.16).
    seq = torch.arange(17) % 64
    opt = torch.optim.AdamW(m.parameters(), lr=3e-3)
    for _ in range(150):
        _, loss = m(seq[:-1][None], seq[1:][None])
        opt.zero_grad()
        loss.backward()
        opt.step()
    assert float(loss) < 0.5


def test_batches_shift_by_one_and_split_holds_out_tail():
    ids = np.arange(1000, dtype=np.uint16)
    tr, va = split(ids)
    assert tr[-1] < va[0] and len(va) == 50
    x, y = get_batch(tr, 4, 8, "cpu", np.random.default_rng(0))
    assert torch.equal(x[:, 1:], y[:, :-1])


def test_presets_and_schedule():
    assert PRESETS["logic-small"].n_layer == 12
    assert lr_at(0, 10, 100, 1.0) == 0.1
    assert math.isclose(lr_at(100, 10, 100, 1.0), 0.1)
    assert lr_at(10, 10, 100, 1.0) == 1.0


def test_eval_scores_facts_and_never_rewards_empty_or_unrelated_answers():
    from evaluate import score

    assert score("Business Website starts from ₹25,000. See /services/business-website", "It is ₹25,000 — /services/business-website") == 1.0
    assert score("Business Website starts from ₹25,000.", "It costs ₹9,999") == 0.0
    assert score("Backpropagation computes gradients through layers using the chainrule", "") == 0.0
    assert score("Backpropagation computes gradients through layers", "bananas are yellow") == 0.0


def test_size_presets_match_their_names():
    for name, low, high in [("logic-30m", 20e6, 45e6), ("logic-125m", 90e6, 140e6), ("logic-350m", 300e6, 420e6)]:
        n = LogicLM(PRESETS[name]).n_params()
        assert low < n < high, (name, n)
    from lit_llm.model import tokens_needed

    assert 1.5e9 < tokens_needed(PRESETS["logic-125m"]) < 3.5e9

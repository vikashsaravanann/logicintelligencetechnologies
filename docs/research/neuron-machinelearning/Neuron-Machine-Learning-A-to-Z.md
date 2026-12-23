# Neuron Machine Learning — A-to-Z Knowledge and Model Creation

Source: the Instagram page **@neuron.machinelearning** ("Neuron | Learn Machine Learning"). All slide content below is paraphrased in our own words, with credit to the creator. Formulas, code fragments, numbers and labels are kept exactly. This is an internal research note for Logic Intelligence Technologies (LIT) and Logic Super Intelligence (Logic SI). It is not for public pages.

Prepared 23 December 2026 (Asia/Kolkata).

---

## 1. Coverage and verification statement

Read this first. It says exactly what was and was not extracted.

| Measure | Result |
|---|---|
| Profile reached | Yes, read-only, on 23 Dec 2026. It showed 88.2K followers, 2 following, the bio "Master Machine Learning from First Principles", and a payhip.com link plus 2 more |
| Total post count on profile | **Not shown** to a logged-out visitor |
| Grid items listed | **12**, then Instagram showed a login wall. I stopped there, as the rules require |
| Seed posts known from earlier notes | 4 (Dgw_LggiDn3, DhDQew9oG5r, Dg907lqI-Ue, DhA0tVlIWhX). None of them were among the 12 grid items |
| Carousel known only from screenshots | 1 ("AI wasn't built in Silicon Valley", 12 Dec 2026). Its shortcode is unknown |
| Total inventoried | **17** posts (12 + 4 + 1) |
| Deep-extracted, every slide | **2 carousels, 21 slides** (9 + 12), from the founder's phone screenshots |
| Caption only / earlier notes only | 3 seed reels |
| Cover date only | 12 grid items |
| Reels watched in full | 0 (no access to video playback) |
| Gated items | 3 e-book or code offers behind comment keywords (DEEP, MINDS, EBOOK). **Not obtained**; no comments were made |
| Interactions made | None. No likes, comments, follows, saves, shares or messages |
| Duplicates found | None |

**Not complete.** The full profile was not enumerated: a login wall stopped the listing after 12 items, and the total post count was not visible. Everything below that refers to "the page" means only these 17 items.

### What would finish the job

Either of these lets the remaining posts be listed and read, still read-only:

- **(a)** Log in to Instagram in the Chrome profile Claude uses.
- **(b)** Send screenshots of each remaining post, as was done for the two carousels.

---

## 2. How to read this file

- **Shows** means what the slide visibly contains, paraphrased.
- **Claims** means what the creator states but we did not reproduce.
- **Verified** means we recomputed it. `training/neuron/verify_carousels.py` runs all 19 checks, and all 19 pass.
- **Correction** means a value or framing that is loose, rounded or misleading.
- **Logic SI** means how the item helps LIT build its own models and agents.

---

## 3. Profile record

| Field | Value (23 Dec 2026, read-only) |
|---|---|
| Username | neuron.machinelearning |
| Display name | Neuron · Learn Machine Learning |
| Followers / following | 88.2K / 2 |
| Bio substance | Teaches machine learning and data science from first principles. Offers an e-book and a practice playground |
| Bio links | payhip.com/b/DIPMX (e-book store) plus 2 more (not expanded) |
| Author named on e-book | Ahmet Duyar |
| Visual style | Dark or warm-paper backgrounds, orange accent, condensed bold headings, monospace labels, "NEURON." wordmark, small source line at the foot of each slide |
| Method | Claude in Chrome, logged out, page read and scrolled only |
| Limitation | A login wall appeared after 12 grid items |

---

## 4. Complete post inventory

The order is as the grid returned it. The first two items appear above newer posts, so they are probably pinned; that is not confirmed.

| # | URL | Type | Date | Cover topic (from image alt text or screenshots) | Deep status |
|---|---|---|---|---|---|
| 1 | instagram.com/p/Dg-nZZ6iCJt/ | Photo or carousel | 15 Dec 2026 | Not visible (likely pinned) | Cover only |
| 2 | instagram.com/p/DgXBLfSiFaK/ | Photo or carousel | 30 Nov 2026 | Not visible (likely pinned) | Cover only |
| 3 | instagram.com/reel/DhQYOerIkQK/ | Reel | 22 Dec 2026 | Laptop and screen with text | Cover only |
| 4 | instagram.com/p/DhQTEDooMEM/ | Photo or carousel | 22 Dec 2026 | Poster with text | Cover only |
| 5 | instagram.com/p/DhPz6DUCECE/ | Photo or carousel | 22 Dec 2026 | Not visible | Cover only |
| 6 | instagram.com/reel/DhPyzOLo2XR/ | Reel | 22 Dec 2026 | Poster, radar-style graphic | Cover only |
| 7 | instagram.com/p/DhOBTtei1HW/ | Photo or carousel | 21 Dec 2026 | Illustration, crossword-like poster | Cover only |
| 8 | instagram.com/reel/DhNNUw8IxWd/ | Reel | 21 Dec 2026 | Screen, radar-style graphic | Cover only |
| 9 | instagram.com/reel/DhNHLNdIGIl/ | Reel | 21 Dec 2026 | Poster, space imagery | Cover only |
| 10 | instagram.com/p/DhNFhDRiMnr/ | Photo or carousel | 21 Dec 2026 | Not visible | Cover only |
| 11 | instagram.com/reel/DhIdRvNo7ni/ | Reel | 19 Dec 2026 | Poster graphic | Cover only |
| 12 | instagram.com/p/DhF1p9SCPYK/ | Photo or carousel | 18 Dec 2026 | Text image | Cover only |
| 13 | instagram.com/reel/DhDQew9oG5r/ | Reel | Dec 2026 | Backpropagation, 784 → 128 → 10 | Earlier notes only |
| 14 | instagram.com/reel/DhA0tVlIWhX/ | Reel | Dec 2026 | Visual cortex vs CNN | Earlier notes only |
| 15 | unknown shortcode | Carousel, 12 slides | 12 Dec 2026 | "AI wasn't built in Silicon Valley" | **Complete (12/12)** |
| 16 | instagram.com/p/Dgw_LggiDn3/ | Carousel, 9 slides | 10 Dec 2026 | "What is Deep Learning" | **Complete (9/9)** |
| 17 | instagram.com/reel/Dg907lqI-Ue/ | Reel | Dec 2026 | 26 equations every model is built from | Earlier notes only |

On the logged-out profile, one more cover was visible but could not be opened before the login wall: "YOU ONLY NEED THIS" with a table, and a cover with a neuron drawing and "NASA..." text. They are probably among items 1–12.

---

## 5. Topic map

| Group | Items | Main ideas |
|---|---|---|
| Biological vs artificial neurons | 16 (slides 1–2), 14 | Dendrites, soma and axon versus a weighted sum, bias and activation. The brain has about 86 billion neurons |
| Activation functions | 16 (2, 3) | sigmoid, tanh, softmax |
| Layers, "deep" | 16 (3), 13 | Many layers build up features: lines, then curves, then whole shapes |
| Loss functions | 16 (4), 15 (3, 7, 11) | Cross-entropy −log p; least squares; entropy |
| Backpropagation | 16 (5), 15 (9), 13 | Chain rule; ∂L/∂wᵢⱼ = δⱼaᵢ |
| Gradient descent and optimisers | 16 (6), 15 (4) | θ ← θ − η∇L; Adam |
| Generalisation | 16 (7) | Held-out points; accuracy dips before it improves |
| Scale | 16 (8) | 1,141 → ~60 million → 175 billion weights |
| Probability and statistics | 15 (2, 5, 6) | Bayes; the Markov property; maximum likelihood |
| CNNs and vision | 14 | V1 orientation cells vs 3×3 filters; 589/597 correct |
| Transformers and attention | 15 (10, 11), 17 | softmax(QKᵀ/√dₖ)V |
| History of ML | 15 (all) | Nine people across 254 years |
| Promotional or gated | 16 (9), 15 (12), 13, 14, 17 | E-book with comment keywords |

**Gaps in the page** (from what was seen): tokenisation, embeddings, pre-training data, instruction tuning, RLHF/DPO, LoRA, RAG, memory, tools/MCP, agents, evaluation, safety and serving. Sections 9–13 fill these from primary sources.

---

## 6. Post-by-post deep extraction

### Post 16 — "What is Deep Learning, and how does it actually work?" (carousel, 9 slides)

- URL: https://www.instagram.com/p/Dgw_LggiDn3/ (the link supplied opens at slide 9)
- Date: 10 December 2026
- Engagement in the founder's screenshot: 15 comments, 46 reposts (likes hidden)
- Caption opening: "Everyone talks about deep…" (truncated; the full caption was not visible)
- Recurring code file name: `neural_field.py`

#### Slide 1 — cover
- **Shows:** the title in large type, with "DEEP" in orange. A glowing biological neuron is labelled: dendrites collect signals, the soma adds them up, and the axon fires if the total is enough. Beside it, a small artificial network: 5 inputs, 6 hidden and 4 outputs, with dotted links.
- **Formulas:** `a = σ(wᵀx + b)`, labelled "artificial, same idea, in code"; and `w ← w − η ∂L/∂w`.
- **Result card:** "VAL ACCURACY · REAL RUN 58% → 100%", "84 neurons · 33 training steps".
- **Footer:** "REAL RUNS · CODE INCLUDED · SWIPE".

#### Slide 2 — "01 · The idea: stolen from your brain"
- **Shows:** a real-neuron illustration next to a diagram of one artificial neuron:
  - x₁ = 0.5 with w₁ = 1.2, and x₂ = 0.8 with w₂ = −0.4;
  - bias b = 0.1;
  - the node computes Σ then σ, and outputs 0.594.
- **Text substance:** the brain has about 86 billion neurons. Each one sums its incoming signals and fires only if the total is large enough, and an artificial neuron copies that with numbers.
- **Formula:** `a = σ(0.6 − 0.32 + 0.1) = σ(0.38) = 0.594`
- **Code (one_neuron.py):**
  ```python
  x = np.array([0.5, 0.8]); w = np.array([1.2, -0.4]); b = 0.1
  z = w @ x + b            # 0.38: weighted sum + bias
  a = 1 / (1 + np.exp(-z)) # 0.594: how strongly it "fires"
  ```
- **Footer:** a weight says how much each input matters; the bias says how easily the neuron fires.
- **Verified:** z = 0.38 and σ(0.38) = 0.5939. Both match.
- **Correction:** "86 billion" is the commonly cited estimate (Azevedo et al., 2009), not an exact count. Real neurons are far more complex than a weighted sum (spike timing, dendritic computation), so this is an analogy, not a copy.

#### Slide 3 — "02 · Why 'deep': deep = many layers, that's literally it"
- **Shows:** a 6-column grid of activation maps from a trained network ("real run, 6 hidden layers"):
  - layer 1 neurons react to straight edges;
  - layers 2–5 combine lines into curves;
  - layer 6 outlines a whole ring.
- **Code (forward pass):**
  ```python
  for i, (w, b) in enumerate(zip(W, B)):
      z = A[-1] @ w + b                                          # weighted sum + bias
      A.append(np.tanh(z) if i < len(W) - 1 else softmax(z))
  ```
- **Footer:** "84 neurons · 1,141 weights · tanh · trained on 504 points".
- **Verified:** 504 = 720 − 216, which matches slide 7.
- **Not verifiable:** the layer widths are not shown. More than 18,000 six-hidden-layer layouts give exactly 84 neurons and 1,141 parameters, for example 2-4-4-22-12-20-21-1, so the numbers are consistent but the exact layout is unknown.
- **Correction:** "deep = many layers" is the definition, but depth only helps with the right activations, initialisation and optimisation. Very deep plain tanh stacks train poorly without them.

#### Slide 4 — "03 · Learning, step 1: first, measure how wrong it is"
- **Shows:** a chart of loss against the probability given to the correct answer:
  - 2.303 at "confident + wrong";
  - 0.693 at "coin flip";
  - 0.105 at "confident + right".
- **Formula:** `L = −log p_correct`
- **Text substance:** the untrained network started at a loss of 0.689, almost exactly the coin-flip value of 0.693.
- **Code:**
  ```python
  P = forward(W, B, X)[-1]                       # probabilities per class
  loss = -np.log(P[tr, y[tr]] + 1e-12).mean()    # cross-entropy
  ```
- **Footer:** "cross-entropy loss · values computed, not estimated".
- **Verified:** −ln 0.1 = 2.3026, −ln 0.5 = 0.6931, −ln 0.9 = 0.1054.
- **Logic SI:** this is exactly the loss logic-nano is trained on. The perplexity reported in our training logs is e^loss.

#### Slide 5 — "04 · Learning, step 2: send the blame backwards"
- **Shows:** a forward chain: x = 2, then z = w·x = 6, then L = (z−10)² = 16. Backward arrows show ∂L/∂z = 2(z−10) = −8 and ∂z/∂w = x = 2.
- **Formula:** `∂L/∂w = ∂L/∂z · ∂z/∂w = (−8)·2 = −16`
- **Text substance:** with input 2, weight 3 and target 10, the output is 6 and the loss is 16. The negative gradient says increasing w lowers the loss.
- **Code (backward pass through tanh):**
  ```python
  for i in reversed(range(len(W))):
      gW, gB = A[i].T @ d / len(y), d.sum(0) / len(y)
      d = (d @ W[i].T) * (1 - A[i] ** 2)
  ```
- **Verified:** all four numbers.
- **Correction:** the slide's "the loss falls 16× as fast" is loose wording. The gradient −16 means that near w = 3, a small increase δ in w lowers the loss by about 16δ.

#### Slide 6 — "05 · Learning, step 3: finally, take one step downhill"
- **Shows:** the loss curve `L(w) = (2w − 10)²` (the same function as slide 5, because x = 2). The point moves from w = 3 (loss 16) to w = 4.6 (loss 0.64).
- **Formula:** `w ← w − η ∂L/∂w = 3 − 0.1·(−16) = 4.6`
- **Cards:**
  - "16 → 0.64: the loss after one single step (target 10, new output 9.2)";
  - "×1,141: our small network does this for every weight, every step".
- **Code:** `W[i] -= lr * adam(gW, 2 * i); B[i] -= lr * adam(gB, 2 * i + 1)  # nudge every weight`
- **Footer:** "Adam = gradient descent with momentum and per-weight step sizes".
- **Verified:** 4.6, 9.2 and 0.64.
- **Correction:** the worked example uses plain gradient descent, but the network's code uses Adam. Both are correct; they are just different update rules.

#### Slide 7 — "06 · Watch it learn: from coin flip to 100%"
- **Shows:** decision maps at steps 1, 10, 20 and 33 for two concentric rings of points, and a validation-accuracy curve.
- **Cards:**
  - 58.3% at step 1 ("barely better than guessing");
  - 36.1% at step 5 ("it gets worse first");
  - 100% at step 33 ("every point it never trained on").
- **Footer:** "real run · 720 points in two rings · 216 held out for validation".
- **Creator claim:** 100% validation accuracy at step 33. This was not reproduced, because the code and data are gated.
- **Correction:**
  - The cover's "58%" rounds 58.3%.
  - Two rings is an easy dataset. 100% on 216 points shows the method works on this toy problem, not that it generalises broadly.
  - The early dip at step 5 is normal: Adam's first steps can overshoot.

#### Slide 8 — "07 · The same recipe, scaled: ChatGPT runs on the same 3 steps"
- **Shows:** a log-scale bar chart of weights:
  - this network: 1,141;
  - AlexNet (2012): ~60 million;
  - GPT-3 (2020): 175 billion.
- **Code:**
  ```python
  for t in range(1, 81):
      b = rng.choice(tr, 96)       # a random mini-batch
      step(W, B, X[b], y[b])       # forward, loss, backprop, update
  ```
- **Sources on slide:** Krizhevsky et al. 2012; Brown et al. 2020.
- **Verified:** AlexNet has about 60M parameters and GPT-3 has 175B.
- **Notes:**
  - The loop runs 80 steps; slide 7 reports reaching 100% by step 33.
  - **Correction:** the core loop (forward, loss, backprop, update) is the same, but ChatGPT also depends on a different architecture (the transformer), trillions of training tokens, distributed training, instruction tuning and preference training (RLHF). "Nothing else changes" is an oversimplification.

#### Slide 9 — "Go deeper: now do it by hand" (call to action)
- **Shows:** the e-book "Machine Learning from First Principles" by Ahmet Duyar, 71 pages with a cheat sheet. Contents:
  - gradient descent, p. 20;
  - logistic regression, pp. 25–26;
  - softmax + cross-entropy, p. 37;
  - backprop by hand, pp. 42–43;
  - first PyTorch network, pp. 47–62.
- **Call to action:** comment the keyword DEEP to receive the e-book link and the carousel's code by DM.
- **Gated / not obtained:** no comment was made.

### Post 15 — "AI wasn't built in Silicon Valley" (carousel, 12 slides)

- Date: 12 December 2026. The shortcode was not captured, because the post comes from the founder's screenshots.
- Engagement in the screenshots: 36 comments, 62 reposts.
- Caption opening: "AI wasn't built in Silicon Valley…" (truncated).
- **Structure:** a cover, nine "minds" slides each with one equation, a summary "stack" slide, and an e-book call to action. Each mind slide has the same parts:
  - "MIND nn · year · place";
  - a portrait;
  - a short biography;
  - "THE TWIST";
  - the equation;
  - "LIVES ON IN →" tags;
  - "NEXT →";
  - a sources line.

| Slide | Person, year | What the slide says (paraphrased) | Equation | "Lives on in" | Sources on slide |
|---|---|---|---|---|---|
| 1 | Cover | Nine people over 254 years, one equation each: a priest, a man shown with the wrong face, a poem counted by hand, a mouse | min Σ(y − ŷ)² badge | — | — |
| 2 | Thomas Bayes, 1763, England (minister, died 1761) | He wrote how to update a belief when evidence arrives but never published it. Richard Price read the essay to the Royal Society in 1763. The only portrait first appeared in a 1936 book and may not show him | P(A∣B) = P(B∣A)P(A)/P(B) | spam filters, naive Bayes, Bayesian ML | Wikipedia; University of York |
| 3 | Adrien-Marie Legendre, 1805, Paris (1752–1833) | He published least squares in 1805 to fit comet orbits. Gauss wrote in 1809 that he had used it since 1795, which started a priority dispute. The "Legendre" portrait in books for 200 years showed a politician with the same name; historians noticed in 2005 | min_{w,b} Σᵢ (yᵢ − w xᵢ − b)² | linear regression, MSE loss | Wikipedia; Pulskamp |
| 4 | Augustin-Louis Cauchy, 1847, Paris (1789–1857) | On 18 Oct 1847 a 3-page note proposed stepping downhill instead of solving equations directly, to make astronomy calculations easier | θ ← θ − η ∇θ L | SGD, momentum, Adam, optimizer.step() | Comptes rendus 1847; Lemaréchal |
| 5 | Andrey Markov, 1913, St Petersburg (1856–1922) | He took the first 20,000 letters of Pushkin's *Eugene Onegin*, removed spaces and punctuation, and counted by hand: 8,638 vowels, 11,362 consonants, and which letter follows which | P(xₜ₊₁∣x₁…xₜ) = P(xₜ₊₁∣xₜ) | next-token prediction, Markov chains, RL | Hayes, *American Scientist*; IEEE Spectrum |
| 6 | Ronald Fisher, 1922, England (1890–1962) | He formalised maximum likelihood; its negative log is the usual classifier loss. In 1936 he published the 150-flower iris dataset (3 species, 4 measurements, collected by Edgar Anderson) | θ̂ = argmax_θ Πᵢ p(xᵢ∣θ) | cross-entropy, logistic regression, load_iris() | Wikipedia; Fisher 1922, 1936 |
| 7 | Claude Shannon, 1948, Bell Labs (1916–2001) | He measured information as entropy in 1948, and in 1950 built Theseus, a mechanical mouse that learned a maze | H(p) = −Σᵢ pᵢ log pᵢ | cross-entropy loss, decision trees, compression | MIT News 2007; MIT Tech Review 2018 |
| 8 | Frank Rosenblatt, 1958, Cornell (1928–1971) | The perceptron learned from its mistakes. A *New York Times* headline in July 1958 read "New Navy Device Learns By Doing". The 1969 book *Perceptrons* was read as proof the idea was a dead end. He died on his 43rd birthday in 1971; about 15 years later, multilayer networks trained with backprop | w ← w + η(y − ŷ)x | every neuron in every network | Wikipedia; Cornell Chronicle |
| 9 | Geoffrey Hinton, 1986, *Nature* (born 1947) | With Rumelhart and Williams he published "Learning representations by back-propagating errors" (1986). Nobel Prize in Physics 2024 with John Hopfield; Turing Award 2018 with Bengio and LeCun | ∂L/∂wᵢⱼ = δⱼ aᵢ | loss.backward(), deep learning | *Nature* 323 (1986); nobelprize.org |
| 10 | "The Eight", 2017, Google | Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser and Polosukhin wrote "Attention Is All You Need" (a nod to the Beatles' song). Their Transformer is the T in GPT. All eight later left Google; by 2023 one had joined OpenAI and the others had founded start-ups | softmax(QKᵀ/√dₖ)V | ChatGPT, Claude, Gemini | arXiv 1706.03762; Wikipedia |
| 11 | The stack, 1763 → 2017 | Read from bottom to top, nine equations: Bayes (belief), Legendre (fitting), Cauchy (training), Markov (next token), Fisher (likelihood), Shannon (loss), Rosenblatt (neuron), Hinton (backprop) and the Eight (attention). Only the top layer came from Silicon Valley | (the nine above) | — | — |
| 12 | E-book call to action | "They needed 254 years. You need 71 pages." Contents: gradient descent p. 20 (Cauchy), ridge regression p. 23 (Legendre plus a penalty), logistic regression pp. 25–26 (Fisher), softmax + cross-entropy p. 37 (Shannon), backprop by hand pp. 42–43 (Hinton et al.), MNIST in PyTorch pp. 47–62 (97.23%). Comment MINDS for the link | — | — | **Gated, not obtained** |

**Verified:**
- 8,638 + 11,362 = 20,000.
- 2017 − 1763 = 254 years.
- Rosenblatt was born on 11 July 1928 and died on 11 July 1971, which is his 43rd birthday.
- Hinton and Hopfield shared the 2024 Nobel Prize in Physics. Bengio, Hinton and LeCun shared the 2018 Turing Award.
- GPT-3 has 175B parameters.

**Corrections:**
- Noam Shazeer rejoined Google in 2024, after the slide's "by 2023" timeframe, so "all 8 left Google" holds only up to 2023.
- The entropy on slide 7 is natural log or log₂ depending on convention. Cross-entropy loss usually uses the natural log.
- The 2017 Transformer was a Google Brain/Research paper, so "only the top layer came out of Silicon Valley" is literally true but also a framing choice. Modern systems also depend on many other contributors, for example LeCun's CNNs and Hochreiter and Schmidhuber's LSTM, who are not on the slides.
- The "97.23% MNIST" figure is the e-book's claim and was not reproduced.

**Logic SI:** these nine equations are the full toolkit of logic-nano:
- next-token prediction (Markov);
- cross-entropy loss (Fisher, Shannon);
- backprop (Hinton);
- Adam, a descendant of Cauchy's gradient descent;
- attention (the Eight).

### Posts 13, 14, 17 — earlier seed reels (from earlier notes; not re-watched)

- **13 · Backpropagation reel** (DhDQew9oG5r):
  - inputs × weights + bias, then prediction, loss, backprop and gradient descent;
  - a 784 → 128 → 10 network.
  - **Verified:** 784·128 + 128 + 128·10 + 10 = **101,770** parameters.
  - **Claims:** 11% → 97% accuracy on handwritten digits.
  - The 71-page e-book is gated.
- **14 · Visual cortex invented the CNN** (DhA0tVlIWhX):
  - V1 orientation-selective cells and "pinwheel" maps compared with learned 3×3 filters.
  - **Claims:** 589/597 unseen digits correct.
  - **Verified:** 589/597 = 98.66%, shown as 98.7%.
- **17 · 26 equations every model is built from** (Dg907lqI-Ue): linear regression, MSE, gradient descent, sigmoid, Bayes, Euclidean distance, K-means, entropy, Gini, SVM margin, PCA, bias-variance, neuron, ReLU, softmax, cross-entropy, backprop, L2, dropout, Adam, BatchNorm, convolution, RNN, KL divergence, diffusion loss and self-attention.

---

## 7. From one artificial neuron to an AI agent (synthesis)

### 7.1 One neuron
- The formula is `z = Σ wᵢxᵢ + b` and `a = f(z)`.
- The weight wᵢ says how much input i matters; the bias b shifts the threshold.
- **Activations:**
  - sigmoid 1/(1+e⁻ᶻ) gives 0 to 1;
  - tanh gives −1 to 1;
  - ReLU is max(0, z);
  - GELU and SiLU are smooth versions of ReLU used in transformers;
  - softmax eᶻⁱ/Σeᶻʲ turns scores into probabilities.
- **Why non-linearity matters:** without it, layers W₂(W₁x) collapse into one matrix W₂W₁, so depth adds nothing.

### 7.2 Layers and parameter counts
- A layer computes `h = f(Wx + b)`. A dense layer from n inputs to m outputs has n·m + m parameters.
- Examples:
  - 784 → 128 → 10 has 101,770 parameters;
  - logic-nano, LIT's own scratch model, has about 3.7M parameters.

### 7.3 How learning works (the loop on the carousel)
1. Initialise the weights (Xavier/He).
2. Forward pass to get predictions.
3. Loss: MSE for numbers, cross-entropy for classes and tokens.
4. Backward pass: the chain rule gives ∂L/∂w for every weight.
5. Update: SGD (w −= η·g); momentum; Adam/AdamW (per-weight steps plus decoupled weight decay).
6. Check on held-out data; stop early when validation loss rises.

**Practical guards:**
- learning-rate warm-up and cosine decay;
- gradient clipping (norm 1.0);
- dropout and weight decay;
- mixed precision (BF16);
- saving checkpoints so a run can resume.

### 7.4 CNNs
- A small kernel (for example 3×3) slides over the image, producing a feature map.
- Stride and padding set the output size; pooling shrinks it; a head classifies.
- The filters are learned, not hand-written (unlike Sobel). Early filters often look like edge detectors, which is where the V1 analogy comes from.

### 7.5 Transformers
1. Text is split into tokens (BPE), turned into token IDs, then embeddings, plus position information (RoPE).
2. Each layer:
   - projects Q, K, V;
   - computes `softmax(QKᵀ/√dₖ)V` with a causal mask, so a token sees only earlier tokens;
   - applies multi-head or grouped-query attention;
   - then a feed-forward/SwiGLU block, with residuals and RMSNorm.
3. A decoder-only LLM predicts the next token. Generation uses a KV cache, whose memory is ≈ 2 · layers · kv_heads · head_dim · context · bytes.

### 7.6 LLM creation, at three very different scales
| Scale | What it is | LIT status |
|---|---|---|
| Educational scratch model | A few million parameters, trained on our own text on a CPU/GPU in minutes to hours | **Done:** logic-nano (~3.7M) trains weekly from scratch |
| Fine-tuning an open model | LoRA/QLoRA on Qwen3 0.6B–8B or Gemma 3, with a few thousand examples on one GPU | **Done:** Qwen3-1.7B LoRA adapter trained on Kaggle's GPU (23 Dec 2026), stored privately |
| Foundation pre-training | Billions of parameters, trillions of tokens, thousands of GPUs, millions of dollars | Not realistic for LIT now |

### 7.7 What "feeding data to a model" means
| Kind | Changes weights? | Notes |
|---|---|---|
| System prompt, user prompt | No | Context only |
| RAG (retrieved documents) | No | How Logic SI answers from LIT pages and uploaded PDFs |
| Tool results (web search, maps, weather) | No | How Logic SI answers live questions |
| Conversation memory | No | Stored notes, deletable by the user |
| SFT examples (question → answer) | **Yes** | LIT teacher answers, opted-in chats, corrections |
| Preference pairs / thumbs (KTO/DPO) | **Yes** | Needs 50+ ratings; there is 1 so far |
| Continued pre-training corpus | **Yes** | Large raw text; not used yet |
| Evaluation set | No (held out) | Must never be trained on |

**Important consequence:** PDF reading, Google/web search and live facts are **tool and RAG abilities, not weight abilities**. Training teaches the model *how to use* a document or search result well, which is what the curriculum units "Reading documents" and "Web search answers" do. The document or result itself is always supplied at answer time.

---

## 8. Skill curriculum (one unit at a time)

Defined in `src/lib/logic/learning/pure.ts` as `SKILL_CURRICULUM`. The teacher engine is an open model, not Claude. It answers the questions in order, so each unit finishes before the next starts. Progress shows on Admin › AI Lab › Skill curriculum.

1. Neurons and deep learning (from post 16)
2. History of machine learning (from post 15)
3. Places (Coimbatore, Tamil Nadu, temples, hill stations; how to answer when there is no live address data)
4. Food (South Indian dishes, Chettinad cuisine, balanced plates; send medical diet questions to a professional)
5. Colours (RGB/HEX/HSL, colour schemes, contrast for accessibility)
6. Image creation (writing image prompts, aspect ratios, describing images; being honest that Logic writes prompts rather than drawing)
7. Reading documents and PDFs (summarising, extracting items, not inventing missing content, scanned PDFs)
8. Web search answers (recency, citing sources, conflicting results, IST date and time)
9. Coding (Python, JavaScript/TypeScript, SQL, debugging)
10. Maths and reasoning (percentages, probability, interest, algebra)

Each week the auto-learning job writes about 36 teacher answers (6 calls of 6). Downvoted replies get teacher corrections. Opted-in chats are added, but only replies served by Logic's own models (see §11).

---

## 9. Qwen3 and Gemma 3 training plan

### 9.1 Name corrections
- **Qwen3 dense sizes:** 0.6B, 1.7B, 4B, 8B, 14B and 32B. The MoE models are 30B-A3B and 235B-A22B. **There is no "Qwen3-7B"**; use **Qwen3-8B**.
- **Gemma 3 sizes:** 270M, 1B, 4B, 12B and 27B. **There is no "Gemma 3 0.6B"**; use Gemma 3 270M or 1B, or Qwen3-0.6B.

### 9.2 Selection table

Memory figures are estimates for the weights alone. Training needs several times more (gradients, optimiser state, activations). Long contexts add KV-cache memory.

| Model | Params | Context | Modality | Licence | BF16 weights | 4-bit weights | LoRA/QLoRA fit | Logic SI role |
|---|---|---|---|---|---|---|---|---|
| Qwen3-0.6B | 0.6B | 32K | Text | Apache 2.0 | ~1.2 GB | ~0.4 GB | Easy (free Kaggle T4) | Router, classifier, CPU serving |
| Qwen3-1.7B | 1.7B | 32K | Text | Apache 2.0 | ~3.4 GB | ~1.1 GB | Easy (**trained 23 Dec**) | Fast assistant |
| Qwen3-4B | 4B | 32K (longer with YaRN) | Text | Apache 2.0 | ~8 GB | ~2.5 GB | QLoRA on a T4/P100 | Main small Logic model |
| Qwen3-8B | 8B | 32K (longer with YaRN) | Text | Apache 2.0 | ~16 GB | ~5 GB | QLoRA, tight on a free GPU | Reasoning and coding |
| Gemma 3 270M | 0.27B | 32K | Text | Gemma Terms | ~0.5 GB | ~0.2 GB | Easy | Tiny router, on-device |
| Gemma 3 1B | 1B | 32K | Text | Gemma Terms | ~2 GB | ~0.7 GB | Easy | Fast assistant |
| Gemma 3 4B | 4B | 128K | Text + image | Gemma Terms | ~8 GB | ~2.6 GB | QLoRA | Vision-capable small model |
| Gemma 3 12B | 12B | 128K | Text + image | Gemma Terms | ~24 GB | ~7 GB | Needs a paid GPU | Stronger multimodal |

**Licences:**
- Qwen3 was released under Apache 2.0; check each checkpoint's model card.
- Gemma 3 uses the Gemma Terms of Use and the Prohibited Use Policy. Commercial use is allowed. A derivative must ship a NOTICE file ("Gemma is provided under and subject to the Gemma Terms of Use found at ai.google.dev/gemma/terms"), and modified files must be marked.

### 9.3 Ladder for Logic SI
1. Router or classifier: Qwen3-0.6B or Gemma 3 270M.
2. Fast assistant: Qwen3-1.7B (adapter already trained).
3. Main small model: Qwen3-4B, the default GPU workflow option.
4. Reasoning and coding: Qwen3-8B.
5. Teacher: the current hosted open engines (GPT-OSS 120B/20B), used within their Apache 2.0 terms.
6. Agent runtime: model + RAG + memory + tools/MCP + approval gates + evaluation, which Logic SI already has on the website.

**Rule:** a self-hosted Logic model replaces a hosted engine **only after** it beats that engine on the held-out evaluation set. The weekly job already enforces this with "Compare with best".

### 9.4 Training methods compared
| Method | Changes weights | Data | Compute | Use for |
|---|---|---|---|---|
| Prompting | No | None | None | Behaviour, style |
| RAG | No | Documents | Low | Facts that change (prices, pages) |
| LoRA / QLoRA | Small adapters | 1K–50K examples | One GPU | Voice, format, LIT knowledge |
| Full SFT | All | 10K+ | Several GPUs | Bigger behaviour changes |
| Continued pre-training | All | 100M+ tokens | Large | New language or domain depth |
| DPO / KTO | Adapters or all | Preference pairs or thumbs | One GPU | Matching what users prefer |
| Distillation | All | Teacher outputs | Medium | Only from teachers whose licence allows it |
| Quantisation (GGUF/AWQ) | Compresses | None | Low | Cheap CPU serving |

---

## 10. What other assistants can do (capability landscape)

Sources: public announcements known up to mid-2026. Capabilities change fast, so check before quoting any of this publicly. "Unverified" means we could not confirm the product exists as named.

| System | Maker | Open weights? | Notable abilities | Note for Logic SI |
|---|---|---|---|---|
| Claude Code | Anthropic | No | Agentic coding in the terminal: reads and edits a codebase, runs commands and tests, uses MCP tools, subagents | A **development tool** for LIT; its outputs must not be training data (§11) |
| Claude Opus 5.5 | Anthropic | No | 1M-token context, adaptive thinking, tool use, vision, computer use | Same restriction |
| Claude Opus 4.8 | Anthropic | No | Previous Opus generation; 1M context, tools, vision | Same restriction |
| Claude Haiku 5.5 | Anthropic | No | Fast, low-cost tier with adaptive thinking | Same restriction |
| "Haiku 4.8" | — | — | **Unverified:** no such model is known; the previous Haiku was 4.5 | — |
| Qwen (Qwen3 family) | Alibaba | **Yes** (Apache 2.0) | Thinking and non-thinking modes, 119 languages, tool calling, MoE variants, Qwen-VL vision | **Base model for LIT fine-tunes** |
| Gemma (Gemma 3 family) | Google | **Yes** (Gemma Terms) | 270M–27B, 128K context and images (4B+), FunctionGemma, ShieldGemma | Alternative base; follow its licence |
| Gemini | Google | No | Long context, native multimodal (text, image, audio, video), Google Search grounding | Shows what search-grounded answers look like |
| ChatGPT (GPT models) | OpenAI | No (the GPT-OSS models are open, Apache 2.0) | Chat, image generation, voice, browsing, file analysis, agents | GPT-OSS is LIT's current teacher engine |
| Project Astra | Google DeepMind | No | Research prototype of a real-time camera-and-voice assistant with memory | Idea for Logic Voice and the camera features |
| "Luna" | — | — | **Unverified:** several products share the name; we couldn't confirm which one is meant | Tell us which one |

**What Logic SI already matches today** (through the website, not through weights): document and PDF reading, live web search with keyless sources, places and weather lookups, memory, five model tiers, voice, Telegram, WhatsApp and Instagram channels, an MCP server and a CLI.

**What it does not have:**
- **Image generation.** It writes image prompts but does not draw.
- **Its own model in production.** Answers still come from the hosted open engines.

---

## 11. Training-data rules (enforced in code)

1. **Consent:** only chats from users who opted in ("Use my chats to improve Logic") or rated a reply with consent.
2. **Personal data removed:** emails, phone numbers, IDs, keys and tokens, the user's own name, and names in greetings. Covered by `redactPersonalData` and its tests.
3. **Model-output provenance:** only replies **served by Logic's own models** (label "Logic …") are used.
   - Replies from a user's own key (Claude, ChatGPT, Gemini…) are excluded: `isTrainableReply`, with tests.
   - **Checked 23 Dec 2026:** all 44 stored chat examples were served by Logic models, so none had to be removed.
4. **No Claude outputs as training data:** Anthropic's terms forbid training competing models on Claude's outputs. Claude Code is used only to write LIT's code, tests and documents, never to generate training examples. The teacher is an open model (GPT-OSS), which the Apache 2.0 licence allows.
5. **Held-out evaluation:** the fact-check set is never trained on, and a model ships only if it beats the current best score.
6. **The repository is public:** training data and trained models are never committed. They live in private Supabase storage and a private Kaggle dataset.

---

## 12. Evaluation and safety
- **Fact score:** held-out LIT questions, scored 0 to 1 on every weekly run.
- **Language mirroring:** the reply must match the user's English, Tamil or Tanglish (curriculum and the `evaluate.py` cases).
- **Refusals:** medical, legal and money advice is pointed to a professional (Food unit question 6; corrections).
- **Structured output:** JSON validity for API answers.
- **Before any self-hosted model serves users:** red-team prompts (prompt injection, requests for personal data), a latency/cost check, and a rollback path to the hosted engine.

---

## 13. Roadmap for Logic SI
1. **Weekly (automatic):** collect consented chats, teacher curriculum, corrections, train logic-nano from scratch, evaluate, store.
2. **When there are ~500 examples:** GPU fine-tune of Qwen3-4B on Kaggle, then evaluate against the hosted engine.
3. **When 50+ ratings are collected:** KTO preference training runs automatically.
4. **If a fine-tune wins:** export it to GGUF and serve it on a small CPU VPS (Qwen3-0.6B/1.7B) or a rented GPU (4B/8B) behind the existing Logic API, with the hosted engine as fallback.
5. **Not planned:** foundation pre-training from zero at billions of parameters. The cost is out of scale for LIT today.

---

## 14. Sources and exact post links
- Profile: https://www.instagram.com/neuron.machinelearning/
- Post 16: https://www.instagram.com/p/Dgw_LggiDn3/
- Posts 13, 14, 17: https://www.instagram.com/reel/DhDQew9oG5r/ · https://www.instagram.com/reel/DhA0tVlIWhX/ · https://www.instagram.com/reel/Dg907lqI-Ue/
- Grid items 1–12: see §4.
- Papers named on slides:
  - Rumelhart, Hinton & Williams, *Nature* 323 (1986);
  - Vaswani et al., arXiv 1706.03762 (2017);
  - Krizhevsky et al. (2012);
  - Brown et al. (2020).
- Model sources: Qwen3 announcement (qwenlm.github.io/blog/qwen3); Gemma 3 model card and Gemma Terms (ai.google.dev/gemma/terms).
- Verification script: `training/neuron/verify_carousels.py` (19/19 checks pass).

## 15. Final completeness statement
- Two carousels are fully extracted, all 21 slides with every formula and number; 19 numeric claims were recomputed and all match.
- 12 more grid items are listed by link, type and date only. 3 seed reels are known from earlier notes only.
- The full profile is **not** covered: a login wall stopped the listing at 12 items, and the total post count was not visible.
- Gated e-books and code were not obtained, by design.

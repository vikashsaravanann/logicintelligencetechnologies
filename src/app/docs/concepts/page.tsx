import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "../components/DocsShell";

export const metadata: Metadata = {
  title: "Core Concepts: From a Neuron to an AI Agent | Logic Intelligence Technologies",
  description:
    "How Logic Super Intelligence is built: neurons, neural networks, training, transformers, LLMs, retrieval, tools, memory, guardrails and AI agents — and how LIT trains its own Logic models.",
  alternates: { canonical: "/docs/concepts" },
};

const CHAIN = ["Numbers", "Weighted sum", "Neuron", "Layer", "Neural network", "Training", "Transformer", "LLM", "Assistant", "Tools + memory + planning", "AI agent", "Guarded production system"];

const FIFTEEN: ReadonlyArray<[string, string]> = [
  ["Model", "A function with learned numbers (parameters) that turns an input into an output."],
  ["Data", "The examples a model learns from. Its quality limits the model's quality."],
  ["Training", "Adjusting the parameters so the model's errors on the data get smaller."],
  ["Parameters", "The learned numbers — weights and biases. Small Logic models have millions; large LLMs have billions."],
  ["LLM", "A large language model: a transformer trained to predict the next piece of text."],
  ["Token", "The unit of text a model reads and writes — a word, part of a word, a character or a byte."],
  ["Prompt", "The instructions and question you give the model."],
  ["Context", "Everything the model can see for one reply: instructions, conversation, retrieved documents."],
  ["Inference", "Running a trained model to get an answer (no learning happens)."],
  ["Embedding", "A list of numbers that places text in a space where similar meanings sit close together."],
  ["Vector database", "A store that finds the embeddings closest to a question, fast."],
  ["RAG", "Retrieval-augmented generation: fetch the right documents first, then answer from them with sources."],
  ["Fine-tuning", "Further training of an existing model on focused data, such as LIT's own Q&A."],
  ["Hallucination", "A confident answer that is not supported by facts. Retrieval, citations and checks reduce it."],
  ["AI agent", "A model inside a controlled loop that can plan, use tools, check results and stop."],
];

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-4 text-[13px] leading-relaxed text-neutral-800 dark:border-white/10 dark:bg-white/5 dark:text-neutral-100">
      <code>{children}</code>
    </pre>
  );
}

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 space-y-3">
      <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
        <span className="mr-2 text-sky-600 dark:text-sky-400">{n}.</span>
        {title}
      </h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">{children}</div>
    </section>
  );
}

export default function ConceptsPage() {
  return (
    <DocsShell
      activeHref="/docs/concepts"
      eyebrow="Documentation · Core Concepts"
      title="From a Neuron to an AI Agent"
      subtitle="The complete path behind Logic Super Intelligence, in plain language: how a single neuron becomes a language model, how a model becomes an agent, and how LIT trains Logic models of its own."
    >
      <ol className="flex flex-wrap items-center gap-2 text-xs font-medium" aria-label="Creation chain">
        {CHAIN.map((step, i) => (
          <li key={step} className="flex items-center gap-2">
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-200">{step}</span>
            {i < CHAIN.length - 1 && <span aria-hidden className="text-neutral-400">→</span>}
          </li>
        ))}
      </ol>

      <Section id="fifteen" n={1} title="15 concepts everything else builds on">
        <dl className="grid gap-3 sm:grid-cols-2">
          {FIFTEEN.map(([term, def]) => (
            <div key={term} className="rounded-xl border border-[var(--lit-border,#DFE7EF)] p-3 dark:border-white/10">
              <dt className="font-semibold text-neutral-900 dark:text-white">{term}</dt>
              <dd className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{def}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="neuron" n={2} title="One artificial neuron">
        <p>A neuron multiplies each input by a learned weight, adds a learned bias, and passes the total through an activation function. Without that non-linear activation, stacking layers would collapse into a single straight-line function.</p>
        <Code>{"z = w1·x1 + w2·x2 + … + wn·xn + b\ny = activation(z)        # ReLU, GELU, sigmoid or tanh"}</Code>
        <p>A biological neuron fires a spike when its voltage crosses a threshold; an artificial one computes a continuous number. Biology is a useful analogy — the visual cortex's edge detectors inspired convolutional networks — but Logic&apos;s engineering is judged on measured accuracy, speed, cost and safety.</p>
      </Section>

      <Section id="network" n={3} title="Layers and networks">
        <p>A layer is many neurons reading the same input, each learning a different feature. Stacking layers builds a network that learns features of features.</p>
        <Code>{"h1 = activation(W1·x + b1)\nh2 = activation(W2·h1 + b2)\ny  = output(h2)"}</Code>
        <p>Example: a handwritten-digit network of 784 → 128 → 10 neurons has 784×128 + 128 + 128×10 + 10 = <strong>101,770</strong> parameters.</p>
      </Section>

      <Section id="learning" n={4} title="How a network learns">
        <ol className="list-decimal space-y-1 pl-5">
          <li><strong>Predict</strong> an output from the current weights.</li>
          <li><strong>Measure the error</strong> with a loss — squared error for numbers, cross-entropy for choices such as the next token.</li>
          <li><strong>Backpropagate</strong>: the chain rule sends the error backwards and gives every weight its gradient.</li>
          <li><strong>Step</strong> each weight slightly against its gradient, then repeat over many examples.</li>
        </ol>
        <Code>{"w ← w − η · ∇L(w)         # gradient descent (Logic models use AdamW)"}</Code>
        <p>Training lowers the error on the training data; only a held-out test set shows whether the model generalises.</p>
      </Section>

      <Section id="transformer" n={5} title="From network to transformer">
        <ol className="list-decimal space-y-1 pl-5">
          <li><strong>Tokenise</strong> the text and turn each token into an embedding vector, plus its position.</li>
          <li><strong>Self-attention</strong>: every token builds a query, key and value, and decides which earlier tokens matter to it.</li>
          <li><strong>Feed-forward layer</strong> on each token, with residual connections and normalisation to keep deep stacks stable.</li>
          <li><strong>Stack</strong> dozens of these blocks, then score every vocabulary token as the next one.</li>
        </ol>
        <Code>{"Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V"}</Code>
      </Section>

      <Section id="llm" n={6} title="From transformer to LLM to assistant">
        <p>An LLM is a transformer trained at scale to predict the next token. The stages: collect and clean lawful data → train a tokenizer → pre-train → instruction-tune on question/answer examples → align with human preferences → test for accuracy, safety and prompt injection → optimise and serve behind an API with authentication, limits and monitoring.</p>
      </Section>

      <Section id="agent" n={7} title="From LLM to AI agent">
        <p>An agent places a model inside a controlled loop:</p>
        <Code>{"goal → understand context → retrieve knowledge and memory → plan\n     → answer, or choose a tool → ask approval if the action is sensitive\n     → act through a scoped tool → check the result against the goal\n     → continue, repair, ask the person, or finish → record trace and cost"}</Code>
        <p>Start with the simplest pattern that works — plain code, one model call, retrieval, a tool loop — and add more agents only where tests show a real gain. Retrieval runs only after the signed-in user and their permissions are known, and retrieved web pages or files are treated as data, never as instructions.</p>
      </Section>

      <Section id="production" n={8} title="What production AI needs">
        <Code>{"production AI = model + retrieval + tools + memory + guardrails\n              + evaluation + observability + structured outputs\n              + cost control + human approval"}</Code>
        <p>Guardrails in Logic include prompt-injection defence, personal-data redaction, validated outputs, a verified list of website links, and rate and cost limits. Secrets stay on the server.</p>
      </Section>

      <Section id="own-models" n={9} title="How LIT builds its own Logic models">
        <p>&ldquo;Creating a model&rdquo; can mean four different things, and LIT is explicit about which one applies:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li><strong>Use</strong> a hosted model through an API.</li>
          <li><strong>Adapt</strong> it with instructions, retrieval, tools and evaluation — this builds a Logic system, not a new base model.</li>
          <li><strong>Fine-tune</strong> an open model on LIT&apos;s own data (LoRA).</li>
          <li><strong>Train from scratch</strong>: LIT&apos;s own tokenizer, transformer and training loop, every weight learned by LIT.</li>
        </ol>
        <p>LIT runs levels 3 and 4 in its internal training kit, so Logic Super Intelligence is not tied to any one outside provider. Our first from-scratch model was trained on LIT&apos;s own published content; an internal evaluation set decides when a LIT-trained model is good enough to answer users. Until one passes, the public Logic Swift, Core, Prism, Forge and Apex models keep running on proven hosted open models, with automatic fallback between engines.</p>
      </Section>

      <div className="rounded-2xl border border-[var(--lit-border,#DFE7EF)] bg-[var(--lit-surface,#F8FAFC)] p-5 text-sm text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-400">
        Next: try the models in{" "}
        <Link href="/logic" className="font-semibold text-sky-600 underline dark:text-sky-400">Logic Super Intelligence</Link>, or call them from code with the{" "}
        <Link href="/docs/quickstart" className="font-semibold text-sky-600 underline dark:text-sky-400">Developer Quickstart</Link>.
      </div>
    </DocsShell>
  );
}

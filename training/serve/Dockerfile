# LIT's own Logic model on a CPU server (Render, Hetzner, any VPS).
# Serves an OpenAI-compatible API at /v1 using llama.cpp.
# Env:
#   MODEL_URL   https link to the .gguf file (e.g. a signed Supabase URL)
#   API_KEY     key Logic must send (set the same value as LOGIC_OWN_MODEL_API_KEY in Vercel)
#   THREADS     CPU threads (default: all)
FROM ghcr.io/ggml-org/llama.cpp:server
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY start.sh /start.sh
RUN chmod +x /start.sh
EXPOSE 8080
ENTRYPOINT ["/start.sh"]

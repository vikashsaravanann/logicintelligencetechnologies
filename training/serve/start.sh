#!/usr/bin/env bash
set -euo pipefail
: "${MODEL_URL:?set MODEL_URL to the .gguf file}"
: "${API_KEY:?set API_KEY}"
MODEL=/models/logic.gguf
mkdir -p /models
[ -s "$MODEL" ] || curl -fsSL "$MODEL_URL" -o "$MODEL"
exec /app/llama-server -m "$MODEL" --host 0.0.0.0 --port "${PORT:-8080}" \
  --api-key "$API_KEY" --alias logic-own-1 -c 4096 --threads "${THREADS:-$(nproc)}" --jinja

#!/usr/bin/env bash
# Turn a merged model (finetune_lora.py --merge) into a 4-bit GGUF file that
# llama.cpp can serve on a CPU server.   Usage: ./export_gguf.sh checkpoints/logic-lora/merged [Q4_K_M]
set -euo pipefail
SRC="${1:?merged model folder}"
QUANT="${2:-Q4_K_M}"
WORK="$(mktemp -d)"
git clone --depth 1 https://github.com/ggml-org/llama.cpp "$WORK/llama.cpp"
pip install --quiet -r "$WORK/llama.cpp/requirements/requirements-convert_hf_to_gguf.txt"
python "$WORK/llama.cpp/convert_hf_to_gguf.py" "$SRC" --outtype f16 --outfile "$SRC/logic-f16.gguf"
cmake -S "$WORK/llama.cpp" -B "$WORK/build" -DLLAMA_CURL=OFF >/dev/null
cmake --build "$WORK/build" --target llama-quantize -j >/dev/null
"$WORK/build/bin/llama-quantize" "$SRC/logic-f16.gguf" "$SRC/logic-$QUANT.gguf" "$QUANT"
rm -f "$SRC/logic-f16.gguf"
echo "Ready: $SRC/logic-$QUANT.gguf"

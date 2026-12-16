---
name: RAG Chunking & Hybrid Retrieval
description: Design table-preserving Markdown chunkers, Reciprocal Rank Fusion (RRF), and source-grounded citation spans.
---
# RAG Chunking & Hybrid Retrieval

1. Preserve Markdown tables, headers, and list continuity instead of splitting blind fixed character windows.
2. Combine PostgreSQL Full-Text Search with semantic vector search via Reciprocal Rank Fusion (RRF).
3. Attach page numbers, source titles, and character intervals to every retrieved chunk so outputs stay verifiable.

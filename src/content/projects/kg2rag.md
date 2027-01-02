---
name: "KG²RAG"
title: "KG²RAG — Path-Aware Evidence Selection"
description: "A research project on reducing retrieval noise while preserving useful evidence paths in knowledge graph-guided retrieval augmented generation."
status: "Neurosymbolic AI Research Project · Completed"
stack: ["Python", "Knowledge Graphs", "BGE Reranking", "RAG", "HotpotQA", "Llama 3"]
href: "https://github.com/nickczak/KG2RAG-noise-retrieval"
gif: "kg2rag-ollama-typing.gif"
readingTime: 4
date: "10.29.2026"
---

## Overview

Knowledge graph retrieval can find useful connections between passages, but it can also add sentences that are connected by an entity and irrelevant to the question. I built and evaluated a path-aware selector for KG²RAG that ranks candidate evidence, then keeps short routes from the original retrieved passages to high-ranking evidence. This lets a useful bridge sentence survive even when it would not rank highly by itself.

The final evaluation compared the selector with the baseline on 500 held-out HotpotQA development questions, separate from the 500 questions used for tuning. Both systems used the same graph cache, models, five retrieval seeds, and four-sentence evidence cap.

## Results

| Metric | Baseline | Path retrieval | Change |
| --- | ---: | ---: | ---: |
| Answer exact match | 46.00% | 45.60% | −0.40 pp |
| Answer F1 | 57.96% | 59.03% | +1.07 pp |
| Supporting-fact precision | 45.08% | 45.30% | +0.22 pp |
| Supporting-fact recall | 73.24% | 77.50% | +4.26 pp |
| Supporting-fact F1 | 54.69% | 56.38% | +1.69 pp |

The clearest quality gain was supporting-fact recall. Precision barely changed, and exact match slipped slightly. A paired bootstrap found positive intervals for supporting-fact recall and F1, while the intervals for answer F1 and precision crossed zero.

In a separate 30-question timing check with matched observed model placement, mean query latency fell from 13.06 seconds to 2.89 seconds. Path retrieval used 5.5% more tokens in that sample. The timing sample was small and always ran path retrieval first, so the speed difference needs repeated, order-switched runs before treating it as a general speedup.

## What I built

- Reused the dense retriever’s cosine scores and BGE reranker scores to rank candidate endpoints.
- Built sentence connections from shared entities in extracted triples.
- Selected shortest seed-rooted paths under a four-sentence cap, preserving bridge sentences that connect retrieved passages to relevant evidence.
- Compared early sentence filters, tuned the path configuration separately, and recorded predictions, scores, settings, and timing data in the project repository.

## Takeaway

Path-aware selection improved evidence recall on this held-out sample, but it did not clearly improve exact answers or reduce token use. The next useful checks are an ablation separating path selection from score reuse, a direct token budget, and repeated timing runs with run order switched.

[Read the full report (PDF)](/portfolio/kg2rag-report.pdf)


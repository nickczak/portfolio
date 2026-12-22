---
name: "KG²RAG"
title: "KG²RAG — Path-Aware Evidence Selection"
description: "A held-out evaluation of path-aware evidence selection in KG²RAG. On 500 HotpotQA questions, path retrieval improved supporting-fact recall and answer F1, with a measured speed–token tradeoff."
status: "Neurosymbolic AI Research Project · Completed"
stack: ["Python", "Knowledge Graphs", "BGE Reranking", "RAG", "HotpotQA", "Llama 3"]
href: "https://github.com/nickczak/KG2RAG-noise-retrieval"
gif: "kgrag_final_demo.png"
readingTime: 8
date: "10.29.2026"
---

## Reducing Retrieval Noise in KG²RAG

*Path-aware evidence selection and held-out evaluation. Nicholas Sobchak · University of Maryland, Baltimore County · CMSC 491 Research Project.*

KG²RAG expands dense-retrieved passages through a knowledge graph. The extra connections can add useful evidence, but they can also add sentences that share entities without helping answer the question. This project tests whether selecting short, seed-rooted paths can retain useful connections while limiting the evidence passed to the language model.

On 500 held-out questions from HotpotQA’s development corpus, path retrieval increased answer F1 by **1.07 percentage points** and supporting-fact recall by **4.26 points** over the original KG²RAG baseline. Supporting-fact precision changed by just **+0.22 points**, while exact match fell by **0.40 points**. A separate 30-question timing check measured **4.51× lower mean query latency**, with **5.5% more tokens**. These results point to a recall and speed benefit with tradeoffs; they do not establish a broad or causal speedup.

## Research Questions

The study asks whether post-expansion selection can improve supporting-fact precision or recall, preserve answer quality, and reduce evidence or query costs. The baseline already performs graph expansion, groups related sentences, and reranks evidence with BGE. This experiment adds a selector on top of that system; it does not compare graph retrieval with ordinary dense retrieval.

The project fork is based on upstream revision `66a28c0f` and changes the HotpotQA distractor runner. The results do not cover the separate full-wiki runner.

## Selection Methods

Initial comparisons explored sentence-level semantic filtering (SEM), raw cross-encoder filtering (CROSS), sequential SEM then CROSS, joint rank-percentile selection, score reuse, and path reuse. SEM and CROSS used `all-MiniLM-L6-v2` and `cross-encoder/ms-marco-MiniLM-L6-v2`. These were development approaches rather than the method in the final held-out comparison.

The final `path_reuse` selector reuses the dense retriever’s cosine scores and query vector, alongside BGE relevance scores. It converts both score lists to rank percentiles and combines them:

**Combined rank = 0.7 × BGE percentile + 0.3 × dense-similarity percentile.**

Ranks make the two differently scaled scores comparable for ordering; the combined score is not a probability. Candidate sentences form a graph when extracted triples share a head or tail entity after normalization. Starting from the original dense-retrieval seeds, the selector considers endpoints in combined-rank order, finds each endpoint’s shortest route from any seed, and keeps the route if it fits within a four-sentence cap. Unreachable endpoints are skipped. The greedy selector does not revisit earlier choices, and it falls back to one seed if it selects no path.

The intuition is to preserve a bridge sentence when it connects an original retrieved passage to a strong endpoint, even if that bridge is not highly ranked by itself.

## Evaluation Setup

The final comparison used five dense-retrieval seeds and the same paragraph-graph cache, questions, models, and four-sentence evidence cap for both systems. Both passed evidence to Llama 3 8B at temperature zero, used `mxbai-embed-large` for embeddings, and ran `BAAI/bge-reranker-large` on CPU.

The selector was tuned on 500 HotpotQA distractor development questions, then evaluated on a separate set of 500 questions with non-overlapping IDs. This is a project-held-out split of the development corpus, not HotpotQA’s official test set. The tuning sample was used to choose five seeds and the four-sentence cap, so its results are development results. Saved question lists, model settings, graph hashes, predictions, scores, and timing records are available in the project repository.

## Held-Out Results

| Metric | Baseline | Path retrieval | Change |
| --- | ---: | ---: | ---: |
| Answer exact match | 46.00% | 45.60% | −0.40 pp |
| Answer F1 | 57.96% | 59.03% | +1.07 pp |
| Supporting-fact precision | 45.08% | 45.30% | +0.22 pp |
| Supporting-fact recall | 73.24% | 77.50% | +4.26 pp |
| Supporting-fact F1 | 54.69% | 56.38% | +1.69 pp |
| Mean total tokens per question | 318.50 | 325.47 | +2.2% |

Both systems completed all 500 questions without recorded failures. The clearest evidence-quality change was recall: path retrieval found more of the annotated supporting facts, while precision barely moved. It did not produce more exact answers.

A paired bootstrap over the 500 question IDs, with 10,000 resamples, gave these 95% intervals for path-minus-baseline changes:

| Metric | Difference | 95% interval |
| --- | ---: | ---: |
| Exact match | −0.40 pp | [−2.60, +1.80] |
| Answer F1 | +1.07 pp | [−1.14, +3.26] |
| Supporting-fact precision | +0.22 pp | [−1.17, +1.58] |
| Supporting-fact recall | +4.26 pp | [+2.38, +6.20] |
| Supporting-fact F1 | +1.69 pp | [+0.25, +3.20] |

The intervals for recall and supporting-fact F1 stayed above zero in this resampling; the intervals for answer F1, exact match, and precision crossed zero. These intervals reflect question-sample uncertainty for the saved outputs, not run-to-run model or hardware variation.

## Latency and Token Tradeoff

Across all 500 held-out questions, observed mean query latency was 8.21 seconds for baseline and 1.86 seconds for path retrieval, while mean full pipeline time was 11.21 and 4.18 seconds. GPU placement was not verified as matching across those full runs, so these are observed timings rather than a clean estimate of selector speedup.

A separate 30-question check verified the same observed model placement for both runs (Llama 3 at 92% GPU placement and the embedding model at 29%). Path retrieval was faster on 29 of 30 questions:

| Timing metric | Baseline | Path retrieval |
| --- | ---: | ---: |
| Mean query latency | 13.06 s | 2.89 s |
| Median query latency | 12.69 s | 2.80 s |
| Mean full pipeline per question | 15.35 s | 5.21 s |
| Mean Ollama generation | 0.35 s | 0.33 s |
| Mean total tokens per question | 312.60 | 329.70 |

The mean query-latency result is a **4.51× speedup** in this sample. Generation time was almost unchanged, suggesting the measured difference was mainly outside generation, though the experiment does not isolate which retrieval component caused it. The fixed run order (path first, baseline second) leaves room for order effects. Tokens increased 5.5% in this check, mostly from prompt tokens; across 500 questions they increased 2.2%. A four-sentence cap did not guarantee a smaller prompt.

## Development and Interpretation

In the initial 50-question comparison, a strict SEM threshold of 0.50 raised evidence precision but lowered recall and answer F1. CROSS had the best answer F1 and precision in that small run, but reduced supporting-fact recall by 14.70 points. This illustrated the risk of hard filtering: a sentence that is weak evidence alone can still connect a seed to useful context.

The final held-out comparison tested path retrieval against the original baseline, **not against CROSS**. It therefore does not show that the path selector outperforms CROSS. The early filter runs also had a different source fingerprint from the baseline, so their results are exploratory rather than clean matched comparisons.

The results support a cautious reading: the path-reuse setup found more labeled supporting evidence in this held-out sample, and the matched-placement timing check was substantially faster. Precision barely changed, exact match slipped slightly, and token use rose. The quality gains cannot be attributed separately to path retention or score reuse because no ablation isolated those components. The selector also depends on extracted triples: a missing or incorrect entity link can create a bad path, and bridge sentences are not independently checked against the question.

## Next Steps

- Ablate path selection and score reuse to measure their separate contributions.
- Add a token budget and test whether bridge retention still helps under a direct prompt-size constraint.
- Repeat timing runs with alternating order and recorded model placement.
- Compare selected paths with annotated supporting facts to understand the source of recall gains.
- Test on a larger corpus and messier entity graphs, and compare directly with CROSS.

## Research Foundation

The work extends the original KG²RAG framework by Zhu et al.; the baseline and its published results belong to that research. The evaluation records and implementation are in the [project repository](https://github.com/nickczak/KG2RAG-noise-retrieval).

- Zhu, X., Xie, Y., Liu, Y., Li, Y., and Hu, W. (2025). [Knowledge Graph-Guided Retrieval Augmented Generation](https://aclanthology.org/2025.naacl-long.449/). NAACL 2025, pp. 8912–8924.
- Lewis, P., et al. (2020). [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401). NeurIPS.
- Yang, Z., et al. (2018). [HotpotQA: A Dataset for Diverse, Explainable Multi-hop Question Answering](https://aclanthology.org/D18-1259/). EMNLP 2018, pp. 2369–2380.
- Reimers, N., and Gurevych, I. (2019). [Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks](https://aclanthology.org/D19-1410/). EMNLP-IJCNLP 2019, pp. 3982–3992.

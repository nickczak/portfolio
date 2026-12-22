---
name: "KG²RAG"
title: "KG²RAG — Path-Aware Evidence Selection"
description: "A held-out evaluation of path-aware evidence selection in KG²RAG. On 500 HotpotQA questions, path retrieval improved supporting-fact recall and answer F1, with a measured speed–token tradeoff."
status: "Neurosymbolic AI Research Project · Completed"
stack: ["Python", "Knowledge Graphs", "BGE Reranking", "RAG", "HotpotQA", "Llama 3"]
href: "https://github.com/nickczak/KG2RAG-noise-retrieval"
gif: "kg2rag-ollama-typing.gif"
readingTime: 15
date: "10.29.2026"
---

## 1 Introduction

Retrieval-augmented generation (RAG) gives a language model passages that were found for a question (Lewis et al., 2020). KG²RAG adds a knowledge graph: it starts with seed passages, follows graph connections, and organizes the extra evidence before the model answers (Zhu et al., 2025). That can help when an answer needs facts from more than one passage. For example, one passage might name a person and another might say where that person studied. But a graph connection by itself doesn’t mean a passage is useful. A connected sentence can mention the same entity and still have nothing to do with the question, and that extra text still goes into the model’s context.

I wanted to see if I could cut retrieval noise without throwing away facts the answer needs. I tried semantic similarity, a cross-encoder, and then both together. The first runs showed the tradeoff pretty clearly: strict filtering kept fewer irrelevant sentences, but it also dropped useful evidence. Semantic similarity can keep a sentence because it sounds related, even when it doesn’t answer the question. A cross-encoder looks at the question and sentence together, but using it as a hard cutoff can still remove evidence that matters as a connection. So I tried keeping paths through the graph. That way, a bridge sentence can stay when it connects a retrieved passage to another useful one.

I first tried filters on 50 questions, then tuned the path selector on 500 questions. After that, I compared it with the baseline on a different set of 500 questions. Keeping the tuning and held-out questions separate matters because I used the tuning scores to choose the number of seeds and the evidence cap. I also timed both systems on a 30-question sample with the same observed model placement. That speed result looks strong, but there are limits to how cleanly I could compare the runs: the timing sample was small, the order was fixed, and the 500-question runs did not have verified matching GPU placement.

I was trying to answer three questions:

1. Does post-expansion selection improve supporting-fact precision or recall?
2. Can I keep answer quality while changing which sentences reach the language model?
3. Does path-aware selection reduce the amount of context or the time needed to answer?

The first two questions are about whether the selected evidence is useful and whether that helps the final answer. The third is about the cost of doing the selection. I expected a smaller evidence set to reduce tokens, but I measured latency separately because less text does not always mean a faster query.

**Table 1. Selection methods implemented in the project. The final held-out comparison evaluates `path_reuse`.**

| Method | What happens after graph expansion |
| --- | --- |
| Baseline | Original KG grouping, BGE group reranking, and evidence selection. |
| SEM | Remove candidates below a MiniLM cosine-similarity threshold. |
| CROSS | Filter candidates by the raw MiniLM cross-encoder score. |
| SEM then CROSS | Apply CROSS to the sentences that remain after SEM. |
| Joint | Combine SEM and CROSS rank percentiles and apply a sentence cap. |
| Reuse | Reuse native cosine and BGE group scores during graph organization. |
| Path reuse | Rank endpoints with native cosine and BGE; keep shortest seed-rooted paths under the sentence cap. |

## 2 Background and project scope

KG²RAG starts with dense retrieval, then uses extracted triples and shared entities to find more evidence. It groups the related sentences and uses a BGE reranker to choose what to keep (Zhu et al., 2025). My baseline already does all of that. I added another way to choose and connect the sentences after graph expansion. That distinction matters: the results below test a new selector on top of an existing graph retrieval system, not whether graph retrieval is better than ordinary dense retrieval.

I made these changes in a fork of the original project, based on upstream revision `66a28c0f`. The new methods run in the HotpotQA distractor pipeline, where each question comes with a set of candidate paragraphs. I didn’t add them to the separate full-wiki runner, which retrieves from a different corpus setup, so these results don’t tell us how they would do there. The fork also keeps the baseline and run records so the changes and experiment settings can be compared with the original implementation.

### 2.1 Methods tried

I tried a few ways to filter the expanded sentences. SEM uses sentence-embedding similarity. CROSS scores the question and sentence together. SEM then CROSS runs them one after the other, while joint ranking combines their ranks. Later, I reused the dense retriever and BGE scores instead of adding another independent semantic model. The final method, `path_reuse`, uses those scores to rank endpoints and keeps connected paths from the original seeds. Table 1 gives the short version; the next section explains the steps that matter for the final comparison.

For the filters, I used `all-MiniLM-L6-v2` and `cross-encoder/ms-marco-MiniLM-L6-v2`. Sentence embeddings compare the general meaning of two texts (Reimers and Gurevych, 2019). That is useful for a first pass, but similarity alone doesn’t say whether a sentence contains evidence for the answer. A cross-encoder reads the question and sentence together and gives them a relevance score. That score isn’t a probability, and it doesn’t use the same scale as cosine similarity. I had to keep that in mind when setting thresholds and combining scores; a threshold of 0.50 means something different for each model.

**Figure 1. Final path-aware pipeline.** Question and corpus → dense retrieval (5 seed passages) → KG expansion candidate sentences → rank endpoints (70% BGE + 30% cosine) → keep shortest seed-rooted paths (4-sentence cap) → Llama 3 answer. The edge graph is built from shared entities in extracted candidate triples and connects ranked endpoints back to the original dense seeds.

## 3 Method

### 3.1 Baseline pipeline

For the final comparison, both systems started with five dense-retrieval seeds and used the same paragraph-graph cache. Both passed their evidence to Llama 3 8B, used `mxbai-embed-large` for embeddings, and ran `BAAI/bge-reranker-large` on the CPU at temperature zero. The baseline used the original graph organizer. I capped both systems at four evidence sentences to keep the budget the same. Using the same questions, graphs, models, seed count, and sentence cap makes the output comparison more useful. The remaining difference is the selection method and its work inside the pipeline, though this still doesn’t control every runtime factor.

### 3.2 Early filters

SEM compares the encoded question with each encoded candidate sentence using cosine similarity:

**sim(q, cᵢ) = (f(q) · f(cᵢ)) / (‖f(q)‖ ‖f(cᵢ)‖).** (1)

In the first experiment, I kept a sentence when its cosine score passed a threshold. CROSS used the raw score from the cross-encoder. The sequential method ran CROSS on what SEM kept. Joint ranking turned both score lists into percentiles, combined them, and picked sentences under a fixed cap. If no sentence passed one of the hard cutoffs, the implementation kept the top-scoring candidate so the filter didn’t return an empty set. These were just first comparisons on 50 development questions, not the final method or a large-scale test.

### 3.3 Path-aware score reuse

In `path_reuse`, I reuse the dense retriever’s seed scores and query vector. The original seeds already have cosine scores, and the query vector can be used to score the sentences added by graph expansion. For each candidate sentence, the code also gets a BGE relevance score. It turns both sets of scores into rank percentiles and combines them:

**F(cᵢ) = 0.7 ρBGE(cᵢ) + 0.3 ρdense(cᵢ).** (2)

Here, ρ is the percentile rank. I settled on a 0.7 BGE weight during tuning, so BGE contributes more to the combined ranking than the dense score. I used ranks instead of adding the raw scores because cosine similarities and BGE scores have different ranges. The combined value is for ordering candidates; I don’t interpret it as a probability that a sentence is correct.

The selector builds a graph from the candidate sentences. Two sentences get an edge if their extracted triples share a head or tail entity after the entity strings are stripped and case-folded. Starting from the original seeds, it checks endpoints from highest to lowest combined rank. For each endpoint it looks for the shortest route from any seed, then keeps the route if adding its sentences won’t push the total over four. It skips endpoints it can’t connect to a seed. This can keep a bridge sentence even when that sentence wouldn’t rank highly on its own. The process is greedy: once a path is kept, the selector moves to the next endpoint and does not reconsider earlier choices. If no path is selected, the implementation falls back to one seed.

### 3.4 Data and evaluation

I used the HotpotQA distractor development corpus (Yang et al., 2018). I tuned on 500 questions, then used another 500 for the held-out comparison. The question IDs don’t overlap. This is my own held-out split from the development corpus, not HotpotQA’s official test set, so the result should not be described as an official test-set score. The held-out run needed 4,929 paragraph graphs: 63 exact matches were already available and reused, and I extracted the other 4,866. The same graph cache was used for both methods in the final comparison.

I measured answer exact match and token-level F1, plus supporting-fact precision, recall, and F1. Exact match asks whether the normalized answer is the same as the reference, while token F1 gives partial credit for overlapping answer words. Supporting-fact recall tells us how much of the annotated evidence the system found; precision tells us how much of the selected evidence was actually annotated as supporting evidence. Token counts and query timings came from Ollama usage records. The repository has the question lists, model settings, graph hashes, predictions, scores, and timing records (Sobchak, 2026), so the reported numbers can be checked against the saved runs.

**Table 2. Initial filters on the 50-question development sample. Evidence precision and recall are percentages; sentence count is the per-question mean.**

| Method | Answer F1 | SF precision | SF recall | Sentences |
| --- | ---: | ---: | ---: | ---: |
| Original baseline | 52.55% | 21.30% | 83.00% | 9.58 |
| SEM, threshold 0.50 | 43.23% | 36.67% | 58.20% | 5.38 |
| SEM, threshold 0.30 | 52.07% | 22.29% | 77.93% | 8.76 |
| CROSS, threshold 0.50 | 56.75% | 42.96% | 68.30% | 4.90 |
| SEM then CROSS | 53.61% | 42.46% | 66.63% | 4.82 |
| Joint rank, cap 5 | 55.69% | 37.03% | 73.70% | 4.74 |

## 4 Development results

### 4.1 The 50-question filter comparisons

I ran the first comparison on the same 50 questions, with the same graph fingerprint and model names. Table 2 shows why I moved on from strict SEM filtering. At 0.50, it kept fewer sentences and got better evidence precision, but both recall and answer F1 dropped. At 0.30, it got most of those scores back, but also kept more sentences. CROSS had the best answer F1 and evidence precision in this small run. Joint ranking kept about as many sentences as CROSS and found more evidence than SEM then CROSS. The strongest answer F1 in this table is 56.75% for CROSS, compared with 52.55% for the recorded baseline. That’s a noticeable difference on these questions, but it is only 50 questions and doesn’t tell us how much of the change would carry over to a new sample.

In that first comparison, CROSS looked like the simplest choice, especially if I cared mostly about precision and answer F1. But it also dropped supporting-fact recall from 83.00% to 68.30%, a 14.70-point decrease. It kept fewer sentences, so it was filtering noise, but it was also leaving out more of the gold evidence. I wanted to see if I could keep some of that missing evidence when it formed a useful connection between a seed and a highly ranked sentence. That is why I tried path selection instead of stopping at a hard CROSS cutoff.

There is an important limit here: the final held-out experiment compares path retrieval with the original baseline, not with CROSS. The path result on the held-out set therefore doesn’t prove that path selection is better than the simpler CROSS method. A matched 500-question comparison between path retrieval and CROSS would be needed to decide which one is actually better.

These aren’t final results. The sample is small, and each filter changed which sentences went into the original graph organizer. The baseline also came from a different source fingerprint than the filter runs, so there can be code differences in addition to the selector itself. So I use this table to show what I learned during development, not as a clean test of each method. It helped me see the precision–recall tradeoff: fewer sentences can raise precision, but they can also remove facts needed by the answer. It doesn’t tell me what will work best on new questions.

### 4.2 Tuning the path selector

Next I tuned the number of seeds and the evidence cap on a different 500-question sample. I chose five seeds and a four-sentence cap for the held-out run. On the tuning questions, answer F1 went from 56.79% to 58.60%, supporting-fact recall from 69.86% to 77.60%, and supporting-fact F1 from 53.00% to 56.68%. Exact match went up two points too. The tuning table doesn’t list every measure, but it shows that the path configuration did better on the answer and evidence scores I used to choose the final settings. Because I picked the settings using this sample, these gains are expected to be more optimistic than a result on questions I hadn’t used during tuning.

The tuning numbers look good, but I used this sample to choose the settings. I keep it separate from the held-out results below so I don’t treat a development gain as if it were a final result. I also don’t use its timing as a speed comparison because the two runs had different observed GPU conditions. The held-out run is the better place to judge whether the quality changes lasted after tuning.

**Table 3. Baseline and selected path configuration on the 500-question tuning sample.**

| Metric | Baseline | Path retrieval | Change |
| --- | ---: | ---: | ---: |
| Answer exact match | 42.60% | 44.60% | +2.00 pp |
| Answer F1 | 56.79% | 58.60% | +1.81 pp |
| Supporting-fact recall | 69.86% | 77.60% | +7.74 pp |
| Supporting-fact F1 | 53.00% | 56.68% | +3.68 pp |

## 5 Held-out results

### 5.1 Answer and evidence quality

Both systems finished all 500 held-out questions without recorded failures. They used the same questions, graph cache, models, five retrieval seeds, and four-sentence cap. Table 4 has the main results. Answer F1 and supporting-fact recall improved. Exact match dropped by two answers, and evidence precision barely moved. So the method found more of the labeled supporting evidence and got a slightly better average token-overlap score, but it did not increase the number of fully exact answers.

The bars show the tradeoff pretty well. The recall bars move farther apart than the precision bars: path retrieval found more labeled evidence, while the share of selected sentences that were labeled evidence stayed almost the same. It also didn’t make more answers exactly right. I wouldn’t call the tiny precision change a real improvement without more questions.

I also compared the systems question by question. I resampled the 500 question IDs 10,000 times, keeping each baseline and path result paired, and recalculated the score changes. I used the same resampled questions for both methods each time, so the comparison stays paired. Table 5 shows the percentile 95% intervals. These intervals tell us how much the results might shift with a different sample of questions. They don’t include run-to-run changes from the model or hardware, and they aren’t a substitute for rerunning the systems several times.

This makes me more cautious about the quality results. The intervals for answer F1, exact match, and precision cross zero, so the data doesn’t give me a clear direction for those scores. The recall and supporting-fact F1 intervals stayed above zero in this resampling. That is stronger evidence that the selector found more gold evidence in this sample. Still, the bootstrap only resamples questions from this same corpus and these same model outputs. It doesn’t tell me what will happen with another model run, a different question set, or a different graph extraction.

**Figure 2. Held-out metric comparison.** The path method’s clearest quality gain is supporting-fact recall. The precision change is very small, and exact match is slightly lower.

![Figure 2 from the paper](/kg2rag-figure2.svg)

**Table 4. Final comparison on 500 held-out questions from the HotpotQA development corpus.**

| Metric | Baseline | Path retrieval | Change |
| --- | ---: | ---: | ---: |
| Answer exact match | 46.00% | 45.60% | −0.40 pp |
| Answer F1 | 57.96% | 59.03% | +1.07 pp |
| Supporting-fact precision | 45.08% | 45.30% | +0.22 pp |
| Supporting-fact recall | 73.24% | 77.50% | +4.26 pp |
| Supporting-fact F1 | 54.69% | 56.38% | +1.69 pp |
| Mean total tokens/question | 318.50 | 325.47 | +2.2% |

**Table 5. Paired bootstrap uncertainty for held-out score differences (path minus baseline).**

| Metric | Difference | 95% interval |
| --- | ---: | ---: |
| Answer exact match | −0.40 pp | [−2.60, +1.80] |
| Answer F1 | +1.07 pp | [−1.14, +3.26] |
| SF precision | +0.22 pp | [−1.17, +1.58] |
| SF recall | +4.26 pp | [+2.38, +6.20] |
| SF F1 | +1.69 pp | [+0.25, +3.20] |

### 5.2 Speedup

Across all 500 held-out questions, mean query latency was 8.21 seconds for baseline and 1.86 seconds for path retrieval. That’s about 4.4× faster, and mean per-question pipeline time also fell from 11.21 seconds to 4.18 seconds. But we didn’t verify that GPU placement was the same for both full runs. The baseline was interrupted once and resumed from its checkpoint, and GPU placement was observed during its initial attempt; comparable placement across the full path run wasn’t verified. I report these as observed run times, not as a clean estimate of the selector’s speedup.

I did a closer timing check on 30 of the held-out questions. Both runs showed Llama 3 at 92% GPU placement and the embedding model at 29%. They used the same warm-up requests and CPU thread settings. Table 6 and Figure 4 show the results. Path retrieval was faster on 29 out of 30 questions. Mean query latency went down by 10.17 seconds, while mean generation time changed by only 0.02 seconds. That suggests the time difference was mostly outside the language model’s generation step, though it doesn’t tell me which individual part of the retrieval pipeline caused it. The order was fixed, though: path ran first and baseline ran second, so order effects could still matter.

In the 30-question timing run, path retrieval was faster but used more tokens: 329.70 per question compared with 312.60 for baseline, or 5.5% more. Most of the increase came from prompt tokens, which rose from 308.10 to 325.03 per question. Completion tokens changed only from 4.50 to 4.67. Across all 500 held-out questions, the increase was smaller: 318.50 to 325.47 tokens, or 2.2%. So I didn’t meet the goal of cutting token use with these settings. The four-sentence cap controlled how many evidence sentences were selected, not how many tokens those sentences added to the prompt.

**Figure 3. Paired bootstrap 95% intervals for held-out score changes.** The dashed line marks no change. The answer F1 and precision intervals include zero; supporting-fact recall and F1 intervals do not.

![Figure 3 from the paper](/kg2rag-figure3.svg)

**Table 6. Matched-placement timing check on the same 30 held-out questions.**

| Metric | Baseline | Path retrieval |
| --- | ---: | ---: |
| Mean query latency | 13.06 s | 2.89 s |
| Median query latency | 12.69 s | 2.80 s |
| Mean full pipeline/question | 15.35 s | 5.21 s |
| Mean Ollama generation | 0.35 s | 0.33 s |

**Figure 4. Observed query latency in two separate comparisons.** The 30-question check had matched observed GPU placement. The 500-question run did not have verified matching placement, so its larger sample does not make it the cleaner timing estimate.

![Figure 4 from the paper](/kg2rag-figure4.svg)

**Figure 5. Matched 30-question timing sample.** Path retrieval took less time but used more tokens on average. Lower-left would be better on both measures.

![Figure 5 from the paper](/kg2rag-figure5.svg)

## 6 Discussion

**What worked.** The part of the design I think is most useful is the bridge rule. It can keep a sentence that doesn’t score highly on its own if it connects an original passage to a stronger endpoint. That gives the selector a way to preserve a connection instead of judging every sentence only by its individual score.

**What did not improve much.** Supporting-fact precision went up only 0.22 points. Exact match fell by two answers even though average answer F1 went up. The bootstrap intervals cross zero for answer F1 and precision, and I only ran each system once, so I can’t say these small changes will hold on another sample. The evidence-recall result is clearer, but I still need an ablation to see whether it comes from path retention or from the full combination of score reuse and path selection.

The token goal was not met. I expected the smaller evidence budget to shrink the prompt. It didn’t: token counts went up in both comparisons. Four sentences can still be long, so a sentence cap doesn’t guarantee a smaller prompt. It may also be that the selected sentences were longer on average than the baseline sentences. Next time I should cap tokens directly and see if the bridge sentences still help without letting the prompt grow.

The speed result needs more checking. The 30-question run is the cleaner timing comparison because we checked model placement. But it was only one run, and path always went first. The 500-question run has more questions, but we didn’t confirm matching GPU placement there. A warm model, changing background load, or order effects could change the measured time. I’d run both methods several times, switch the order, and record the model placement each time before claiming the 4.5× speedup applies more broadly.

The selector is a heuristic. The path graph depends on the extracted triples. If extraction misses a link or adds a bad one, the path selector can make the wrong choice. It scores endpoints with BGE and dense similarity, but it doesn’t check every bridge sentence against the question. A shortest route can be structurally useful and still contain a sentence that doesn’t help the answer. I also tested the whole path-reuse setup at once. I haven’t run an ablation to separate path selection from score reuse, so I can’t say how much of the gain came from each part.

**Scope.** These results use 500 questions from HotpotQA’s development corpus. The IDs don’t overlap with my tuning sample, but this isn’t the official test set. The results also depend on the graph files already in the project and on the specific versions of the language model, embedding model, and reranker. My code changes the distractor runner, not the full-wiki runner. I kept the sample IDs and run settings in the repository so the experiment can be checked (Sobchak, 2026).

## 7 Conclusion and next steps

The filters showed me how easy it is to lose recall while trying to improve precision. The path method kept useful connections under a four-sentence cap. On held-out questions, supporting-fact recall and answer F1 went up, while precision barely changed and exact match slipped. The timing check was much faster, but token use increased too. Connecting evidence can help recall, but it doesn’t automatically make answers more exact or prompts smaller.

There’s more to do. I want to test the path rule by itself, set a token limit instead of a sentence limit, and repeat the timing with the run order switched around. I’d also like to try a larger corpus with messier entity graphs and see if the results hold up. I would also compare the paths selected by the system with the annotated supporting facts, so I can see whether the extra recall comes from good bridge sentences or from simply passing more relevant sentences overall.

## References

Lewis, P., Perez, E., Piktus, M., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W., Rocktäschel, T., Riedel, S., and Kiela, D. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. *Advances in Neural Information Processing Systems*, 33. <https://arxiv.org/abs/2005.11401>

Reimers, N. and Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. In *Proceedings of EMNLP-IJCNLP 2019*, pp. 3982–3992. <https://aclanthology.org/D19-1410/>

Yang, Z., Qi, P., Zhang, S., Bengio, Y., Cohen, W., Salakhutdinov, R., and Manning, C. D. (2018). HotpotQA: A Dataset for Diverse, Explainable Multi-hop Question Answering. In *Proceedings of EMNLP 2018*, pp. 2369–2380. <https://aclanthology.org/D18-1259/>

Zhu, X., Xie, Y., Liu, Y., Li, Y., and Hu, W. (2025). Knowledge Graph-Guided Retrieval Augmented Generation. In *Proceedings of NAACL 2025*, pp. 8912–8924. <https://aclanthology.org/2025.naacl-long.449/>

Sobchak, N. (2026). KG2RAG-noise-retrieval: Retrieval-noise experiments and path-aware evidence selection. Project repository and experiment records. <https://github.com/nickczak/KG2RAG-noise-retrieval>

See [v0.7 checks](field-check.md) for the current results. The tables below preserve earlier results. The engine key in the regenerated JSON now denotes v0.7 and v06 denotes v0.6.

# Extended retrieval evaluation

Run from the repository root with Python 3 and Node 20+.

    python evaluation/expand.py
    node benchmark.js evaluation/expanded.json

The 40 documents combine the earlier 16 examples and 24 additional synthetic notices. The labels describe whether a topic appears, including denials. Any retrieved excerpt counts as a positive, even an uncertain one. Do not combine these scores with legal accuracy or infer a separate assessment by counsel.

For independent validation give a reviewer only blind.csv. Ask them to mark each topic present (1) or absent (0), quote a supporting passage or give a reason, and save a separate copy. Include statements that explicitly deny a practice. Ignore purely financial terms unrelated to the privacy topic. Do not show predictions or reference labels until the review is complete. Resolve disagreements before using revised labels. No second reviewer has signed off.

## v0.6 comparison

The first 40 documents are development data. We used the five v0.5 failures to revise the retrieval rules and left the learned weights unchanged. B now recognises passing details to a partner. C separates destruction at expiry from a retention term. J recognises a foreign storage location. P recognises data supplied by the applicant. X09 distinguishes collection partners from data collection.

We then wrote 64 distinct synthetic snippets, including 40 NBFC and 24 notice examples. These deliberately stress related wording, include negative controls and use the same development process for labelling. They were scored after freezing engine.js (SHA-256 e6c7e823d4a66fa76eb37f613591f5cbd2721bffe92cab9b4a065e2891ec516c). This is a targeted challenge, not an independent estimate of field performance. No model retraining or live LLM was involved. A correct topic hit does not guarantee the best passage or interpretation.

| Set | Engine | TP | FP | FN | TN | Precision | Recall | F1 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 40 development | v0.5 |73|2|3|304|97.3%|96.1%|96.7%|
| 40 development | v0.6 |76|0|0|306|100%|100%|100%|
| 64 fresh | v0.5 |58|3|14|525|95.1%|80.6%|87.2%|
| 64 fresh | v0.6 |69|1|3|527|98.6%|95.8%|97.2%|
| 104 combined | v0.5 |131|5|17|829|96.3%|88.5%|92.3%|
| 104 combined | v0.6 |145|1|3|833|99.3%|98.0%|98.6%|

### Four open cases

- H04 and H05 miss third-party disclosure to a collection agency or agents. Check recipient roles alongside sharing verbs. Include controls for internal teams and ordinary debt collection.
- H22 returns a model-only retention lead for shredding at expiry. Distinguish a destruction trigger from an explicit period. Preserve clauses that express both.
- H57 misses a list of signup fields without a collection verb. Test headings plus field lists against unrelated form instructions.

Location detection also uses capitalisation as a heuristic and can mistake non-geographic names for places. Include mixed-case and non-location controls in the next evaluation. Freeze another new set before reporting results for any future tuning. Give only review104.csv to an independent reviewer using the instructions above.

### Reproduce from the project root

    python evaluation/expand.py
    python evaluation/fresh.py
    node benchmark.js evaluation/expanded.json
    node benchmark.js evaluation/fresh.json
    node benchmark.js evaluation/combined.json

Compare with results.json, fresh-results.json and combined-results.json in this directory. The benchmark checks each excerpt against its original page and character offset. The combined run checked 149 v0.6 excerpts. The previous key denotes v0.2, v05 denotes the preserved v0.5 source and v06 denotes v0.6.

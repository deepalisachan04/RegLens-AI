# Extended retrieval evaluation

Run from the repository root with Python 3 and Node 20+.

    python evaluation/expand.py
    node benchmark.js evaluation/expanded.json

The 40 documents combine the earlier 16 examples and 24 additional synthetic notices. The labels describe whether a topic appears, including denials. Any retrieved excerpt counts as a positive, even an uncertain one. Do not combine these scores with legal accuracy or infer a separate assessment by counsel.

For independent validation give a reviewer only blind.csv. Ask them to mark each topic present (1) or absent (0), quote a supporting passage or give a reason, and save a separate copy. Include statements that explicitly deny a practice. Ignore purely financial terms unrelated to the privacy topic. Do not show predictions or reference labels until the review is complete. Resolve disagreements before using revised labels. No second reviewer has signed off.

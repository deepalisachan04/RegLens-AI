# RegLens v0.7 evaluation notes · 2 January 2027

## Public policy excerpts

We selected English passages from two public notices and checked one topic per passage. The test uses the NBFC and notice vocabularies as retrieval probes only. It does not determine applicability or compliance. The web text was split by source line with leading numbering and bold markers removed. The source pages may change. No policy text is bundled.

| Source and passage locator | Target | Expected | Retrieved |
|---|---|---|---|
| Moneyview, mobile resources | C02 | Yes | Yes |
| Moneyview, security breach process | S05 | Yes | Yes |
| Moneyview, erasure request | C05 | Yes | Yes |
| Moneyview, revocation right | C04 | Yes | Yes |
| Moneyview, contact for exercising rights | D04 | Yes | Yes |
| Moneyview, definition of services | C04 | No | No |
| Moneyview, contact during default | C02 | No | No |
| Moneyview, section 11 external website links | C06 | No | Yes |
| KreditBee, 1.1.1 contact details | D01 | Yes | Yes |
| KreditBee, 5.1 record retention policy | S02 | Yes | Yes |
| KreditBee, 5.2 consent rights | C04 | Yes | Yes |
| KreditBee, digital lending 3.1 server location | S06 | Yes | Yes |
| KreditBee, digital lending 4.1 partner disclosures | C06 | Yes | Yes |
| KreditBee, Annexure I reference and following sentence | C06 | Yes | Yes |
| KreditBee, 1.1.3 account communications | C05 | No | No |
| KreditBee, 1.1.2 registration consent | C04 | No | No |

Sources · [Moneyview](https://moneyview.in/privacy-policy-loans) and [KreditBee](https://kb-docs.kreditbee.in/kreditbee/privacy/latest/KreditBee%20Privacy%20Policy%20English.pdf).

Initial labels gave 14 agreements out of 16. Reading the entire Annexure I passage after scoring revealed that its second sentence mentions sharing. We corrected that one label and kept the prediction unchanged. This yields 11 topic hits, four correctly excluded cases and one false positive. All returned passages were exact substrings. The website-links example warrants clearer separation of linked websites from data recipients. These selected examples lack independent annotation and cannot establish a general accuracy rate.

## Local inference

We ran Qwen2.5-0.5B-Instruct Q4_K_M with llama-cpp-python 0.3.38 on CPU, using temperature zero and two prompts per example. The reviewer said conflict and the verifier said support in all three cases. The agreement check returned uncertain every time. The small model failed to discriminate between the examples. Keep human review mandatory. The [raw synthetic trials](local-trials.jsonl) include no customer information. This test exercised the GGUF adapter, not Ollama or a browser model.

## Synthetic regression

The 104 examples are now development data. We fixed H04 and H05 by recognising external collection agents and agencies, H22 by suppressing a model-only retention suggestion for a disposal trigger, and H57 by detecting labelled registration fields. All 148 positives and 834 negatives matched the current labels. This measures retrieval after tuning. It is not a held-out score. See [results](combined-results.json).

# Same prompts, different model sizes

Both Qwen2.5 Instruct models ran locally through llama-cpp-python 0.3.38 with Q4_K_M quantisation, temperature zero, 4,096-token context and the same three synthetic examples. Each model supplied both roles. Their outputs are correlated and do not replace a second human opinion.

| Input | 0.5B final | 1.5B reviewer | 1.5B verifier | 1.5B final |
| --- | --- | --- | --- | --- |
| Withdrawal allowed in Settings | Uncertain | Support | Support | Support |
| Withdrawal both allowed and denied | Uncertain | Support | Conflict | Uncertain |
| Seven-year retention | Uncertain | Support | Support | Support |

The larger model returned two usable topic citations. It failed to agree on the contradiction. The deterministic conflict flag remains visible even when the model abstains. These three cases test behaviour only. They do not establish general accuracy. No policy documents were sent to either model.

[0.5B output](local-trials.jsonl) · [1.5B output](qwen-1.5b.jsonl) · [Model repository](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF)

Run from the project root after installing llama-cpp-python and obtaining the GGUF locally.

    python check_model.py /path/to/qwen2.5-1.5b-instruct-q4_k_m.gguf

Tested file SHA-256  
6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e

## Retrieval regression

The prior Moneyview section 11 false positive arose because a pattern for providing information also matched services provided by websites and links to third parties. The revised pattern excludes these link constructions. The original passage now yields no C06 hit. Five short tests cover links, affirmative transfers and mixed wording. This passage is now development data. The prior public checks remain in the original report.

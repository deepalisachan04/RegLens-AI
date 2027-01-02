# RegLens AI • Indian fintech policy screening

[Open the live demo](https://deepalisachan04.github.io/RegLens-AI/) · [Benchmark and error list](benchmark.json) · [Test documents](documents.json)

Find relevant passages across 12 RBI digital lending topics or 5 DPDP notice readiness topics. Expand a finding to see its source, select **Locate in source** to highlight the passage, then record a human assessment. The app flags conflicting statements for review. It cannot certify compliance.

### Version 0.8

**Try the scan demo** · Open the live site and choose **Try a scanned PDF**. The first page has selectable text. The second is a scanned image. Expand Consent withdrawal and choose Locate in source to see the recognised passage. Compare it with the [sample PDF](docs/mixed-scan.pdf).

**English OCR in the browser** · Pages without text trigger on-device OCR. If a scan has only a page number or a broken text layer, enable Force English OCR before importing it. The first scan loads roughly 7 MB of same-origin assets. No document upload is required. Limits are 3 MB, 30 PDF pages and eight OCR pages per import. Check negations, names and numbers against the original. Printed English on a clean scan is the tested case. Handwriting and other languages remain unverified.

**Local AI comparison** · [Read the 0.5B versus 1.5B trials](evaluation/model-comparison.md). Use the local Python server to run a GGUF. The website never downloads these model weights.

**Browser checks** · Run python test_pages.py with Playwright and Chromium installed. The test rejects off-origin requests and non-GET traffic, checks that normal PDFs skip OCR assets, then tests mixed input, forced rescanning and source page numbers.

### Version 0.7

[Watch the 48-second walkthrough](./docs/RegLens-Walkthrough.mp4) · [Public policy checks and local model results](evaluation/field-check.md)

**Compare policies** · Select Set as baseline. Edit a clause or import a replacement, keep the same review type and screen again. Expand a changed topic to inspect before and after excerpts. Comparison covers status, conflict flags and up to five distinct excerpts per topic, not every edit. Clearing the editor keeps the baseline until you remove it or reload. Exported reports can include both versions.

**Scanned documents** · Start the local server below. Install Poppler and Tesseract with English language data. Verify that pdftoppm and tesseract are on PATH. Import a PDF with up to eight image-only pages. The server reads native text first and uses OCR only on pages with no extracted text. Pages with a small text layer may still need manual transcription. Check names, dates and negations before using findings. GitHub Pages now supports scanned and text PDFs and TXT. Standalone HTML accepts pasted text and TXT.

**Local model trial** · Optionally install llama-cpp-python 0.3.38 and use a trusted local GGUF. Run python check_model.py PATH_TO_GGUF for three synthetic examples. Set REGLENS_GGUF to an absolute model path before starting the server to enable this adapter instead of Ollama. Model weights are excluded. The tested small model abstained after disagreements on all three examples. Keep model advice optional.

**Verification** · Run python test_scan.py with the OCR tools installed. Run python test_compare.py with the local server running and Chromium available. The benchmark now preserves v0.6 as v06.js. All 104 synthetic examples were used in development.

### Version 0.6 · historical retrieval evaluation

On 64 new synthetic examples, topic retrieval errors fell from 17 to 4 compared with v0.5. All five known errors on the original 40 examples were corrected. The 104 documents are developer-labelled. [Methods, limitations and remaining errors](evaluation/README.md) · [Review worksheet](evaluation/review104.csv)

### Try it in 30 seconds

1. Open the demo and expand **Consent withdrawal**.
2. Append “You cannot withdraw consent.” to the fictional sample and select **Screen document**.
3. Compare the conflicting excerpts, record your assessment and export JSON or a printable report.

### Architecture

```mermaid
flowchart TD
  A[Text or PDF] --> B[Page and sentence offsets]
  B --> C[Select RBI or DPDP checks]
  C --> D[Pattern and classifier candidates]
  D --> E[BM25 and LSA ranking]
  E --> F[Exact quote and conflict checks]
  F --> G[Human assessment]
  F --> H[Optional local reviewer and verifier]
  H --> G
  G --> I[Print or JSON]
```

### GitHub Pages and Docker

The static demo runs inside a browser. PDF.js 5.6.205 is included under docs/vendor with its Apache 2.0 license. Text PDFs are processed on the device. English OCR assets load on demand. No language model download is initiated. If the browser exposes an already available Prompt API model, an optional two-pass review button appears. Both calls use the same model in separate sessions. Support requires agreement on decision and excerpt. Simulated responses were tested. Actual model quality is unverified. Use synthetic or redacted documents only.

To serve the same demo locally, run `python -m http.server 8144 --directory docs --bind 127.0.0.1` then open http://127.0.0.1:8144/. Alternatively run `docker build -t reglens .` then `docker run --rm -p 127.0.0.1:8144:8144 reglens`. The container serves the static app only. The separate FastAPI service below supports Python PDF parsing and Ollama.

### Plain HTML alternative

Open the generated RegLens-v0.8.html for TXT or pasted text in a modern browser. No install or paid service needed. Choose a review type, load the sample, expand a finding and select **Locate in source**. Edit the text and screen again. Try “You may take back permission.” under RBI consent withdrawal. Reports contain verbatim text and may be sensitive. Screening aid only. Seek qualified legal advice before acting.

## Review scope as of 1 January 2027

- [RBI NBFC Credit Facilities Directions, July 2026 edition](https://rbi.org.in/notifications/reserve-bank-india-non-banking-financial-companies-credit-facilities-directions-2025-updated-july-15-2026-12957), chapter III. C01–06 sample 13(1), 13(2) and 13(4). S01–06 sample 14(2) and 14(4). Select only for NBFC digital lending. Wording cannot establish operational compliance.
- [DPDP Rules 2025, pp. 24–25](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=24). D01–05 cover selected notice signals for Rule 3(b) and (c). Under Rule 1(4), Rule 3 is scheduled 18 months after Gazette publication. Readiness only for this snapshot. Verify applicability, dates, link destinations, ease of use and any amendments manually.

## Optional Python service on Windows

Extract the archive. In the project folder with Python 3.12 installed run

    py -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    .venv\Scripts\python server.py

Visit http://127.0.0.1:8133/ and use Import TXT or PDF. Stop with Ctrl+C. Trusted redacted files only. No parser isolation. Keep the server private. Limits are 3 MB, 30 readable pages, 100,000 characters and 3,500 clauses. Verify extracted text manually.

## What the report means

The user chooses the review scope. Match means selected wording appeared in one clause. Partial means some cues are missing. Review means a model suggestion, exception, potential conflict or sensitive topic warrants attention. Not found means no candidate was detected in the supplied text. No outcome verifies actual conduct. Try pasting both “You can withdraw consent.” and “You cannot withdraw consent.” to see the two statements together.

The engine splits lines and sentences, checks contextual patterns, and computes BM25 term scores, 18-dimensional latent semantic analysis (LSA) cosine similarity, and TF-IDF logistic regression scores. These small local models use 96 synthetic examples. They cannot reliably handle new vocabulary. Strong model-only candidates require classifier and cosine thresholds and go to Review. Evidence is prioritised by uncertainty, completeness and a weighted rank. The top five excerpts per topic include zero-based UTF-16 offsets in the editable page text. The verifier compares exact slices. Conflicts are heuristic pairs of affirmative and cautionary wording and may refer to different circumstances. The app does not infer legal entailment.

## Local integrations

For optional API and model review install Node.js 20+ in addition to Python. The UI remains usable without these services. After starting the server, POST application/json to http://127.0.0.1:8133/v1/audits with {"scope":"nbfc","pages":["You can withdraw consent."]}. Use "notice" to run DPDP readiness checks. Responses are synchronous and not saved. POST /extract takes raw PDF from the same origin. No URL fetching or public access is needed.

For an optional second opinion, use an offline Ollama instance on 127.0.0.1 port 11434 with cloud features disabled. In PowerShell set $env:REGLENS_LOCAL_MODEL to the name of an installed local model before starting the server. Press Run local AI review and verification after screening. The /v1/review route re-runs retrieval then passes excerpts for each topic to the model. The adapter uses evidence indexes, rejects invalid responses and preserves the original screening. Review suggestions may be inaccurate or influenced by document instructions. Use only redacted samples. A local model is not included. Tests covered stubbed responses, invalid indexes and disabled-service handling. The Ollama route was tested with stubs. See the separate GGUF trials above. The CLI alternative is python review.py reglens-report.json --model MODEL_NAME.

## Evaluation

The original 36 challenge cases were used for development. They cannot establish performance on new documents. The comparison below comes from 16 separate author-labelled fictional documents in documents.json, 10 for RBI and 6 for DPDP. Each applicable document-topic pair counts once. Any returned candidate is a positive, even a Review result. The comparison uses the frozen 0.2 engine in previous.js and 0.5 in v05.js.

| Topic retrieval | True positives | False positives | Missed | True negatives | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0.2 | 32 | 8 | 7 | 103 | 80.0% | 82.1% | 81.0% |
| 0.5 | 36 | 1 | 3 | 110 | 97.3% | 92.3% | 94.7% |

All 39 returned excerpts in 0.5 were exact source substrings. This does not measure whether each quote supports a legal conclusion. The historical v0.5 errors include missing a partner transfer (B), treating expiry and destruction as retention evidence (C), missing UK storage (J) and missing data supplied by an applicant (P). Benchmark labels are internal and the documents are short. Real policies, OCR, complex exceptions and cross-document analysis remain unvalidated. No general compliance accuracy claim is supported.

## Reproduction

Run from this directory. Models are included. For optional retraining install scikit-learn 1.8.0 and run python train.py and python vectors.py. Rebuild the offline file after changes.

    python build.py
    node test.js
    node test_ui.js
    node benchmark.js
    python test_review.py
    python -m pip install httpx reportlab playwright
    python test_pdf.py
    python -m playwright install chromium

With the local server running on port 8133 and REGLENS_LOCAL_MODEL unset, run python smoke.py. The test exercises an offline page, the local PDF workflow, evidence navigation, a 375px viewport, JSON and printed report output. CHROME_BIN optionally selects an existing Chromium executable. For the original development examples run node eval.js challenge.txt or node eval.js probes.txt. benchmark.json contains the full comparison and errors.

## Version 0.4

The editor, selection controls and evidence boxes use fixed high-contrast colours. Chrome tests cover light and dark browser preferences. Expand any topic and choose an assessment at the bottom. Filter changes keep your decisions. Export JSON or print before editing, changing scope, loading a document or leaving. Decisions stay in browser memory only and never change the engine's scores.

The optional local model runs as two roles. A reviewer selects an excerpt. A verifier evaluates the same candidates without seeing the reviewer's answer. A disagreement on decision or citation, invalid reply or attempted override of a flagged conflict leads to uncertainty. Both roles use the same installed model and can share errors. These are additional checks, not legal certification. Inference can require two requests per topic. Unit tests simulated model replies. Live generation remains untested.

### Public text spot checks

We manually chose 12 relevant excerpts from three public documents to exercise retrieval, including rights lists and table rows. Version 0.3 surfaced 9 target topics. After adjusting patterns on these examples, 0.4 surfaced all 12. This development exercise has no negative controls or independent annotation. Do not report this as a real-world accuracy score or as an assessment of any organisation. The 16-document synthetic benchmark above remains unchanged.

- [Tata Capital privacy commitment](https://www.tatacapital.com/content/dam/tata-capital/pdf/footer/Privacy_Commitment.pdf) — mobile access, retention, collection, withdrawal and two deletion passages.
- [Bajaj Finance privacy policy](https://www.bajajfinserv.in/terms-and-conditions-privacy-policy) — app deletion request and storage location.
- [Bajaj Finance retention guidance](https://www.bajajfinserv.in/data-retention-guidelines) — opening description and three relationship rows.

Public text is excluded from the package. The regression suite uses original synthetic examples.

### Expanded regression set

[40 synthetic documents and reviewer form](evaluation/README.md) · [Full error list](evaluation/results.json)

On 382 document-topic pairs v0.5 retrieved 73 of 76 labelled topics with two false positives (97.3% precision, 96.1% recall, 96.7% F1). This includes the original 16 documents. All labels were prepared during development. The included blind review form is unfilled and independent validation is pending.

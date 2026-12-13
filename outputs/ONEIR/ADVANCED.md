# ONEIR spatial revision

Open the archive switcher to choose the original 30 fictional records or separate 100, 300 and 1,000 record workspaces. The original demo retains its IndexedDB name. Larger sets share a synthetic corpus with 14 deliberately tricky passages and recombined story templates. They test scale and repetition. They cannot establish performance on 1,000 independently authored narratives.

## Exploring the map

Drag to orbit, Shift-drag to pan and scroll or pinch to zoom. Use brackets to visit records. Search highlights results. Arrow keys focus results and start a delayed camera preview. Enter opens the dream. Escape dismisses search. Select a line while reading or use Review connection to compare the original passages. Confirm or hide a suggestion and undo that choice in Settings. A shared name is a label, not proof of identity. Connections lets you separate mentions by renaming a selection.

Settings → Map and navigation → Spatial layout creates a numbered snapshot. Select Original to restore recorded positions. A rebuild moves group members partway toward their strongest neighbors. Isolated points stay in place. Layouts and pair decisions use existing preferences. New records start from the stored coordinate system, so additions after a rebuild can need another rebuild. No database migration or bulk reanalysis was performed.

## Evidence and computation

The browser sends the current search corpus and terms to the local ONEIR server. On a phone that server is the paired Mac. Each request builds a temporary SQLite FTS5 index in memory. A local Apple Natural Language English sentence embedding supplies the query vector. The browser combines ranked BM25 hits and cosine neighbors with reciprocal ranks, then applies phrase, metadata, event and one-hop neighbor signals. There is no neural cross-encoder. The status line reports vector availability. Older entries and edited demo records can lack vectors. Unavailable indexing falls back to text. Exact phrases, greeting attribution and date filters use deterministic rules. Only a subset of question forms is understood. Negation and speakers can be misread, so check the passage before drawing conclusions.

The map uses reciprocal top-four neighbors from bounded lists of shared traits. Edges can draw on recorded labels, four event patterns, motifs, sentence similarity and explicit decisions. Cluster captions count a recurring trait in that neighborhood. The system can miss distant matches and split groups. Scores are engineering heuristics. Similarity of language does not measure subconscious or clinical similarity. Spatial axes have no psychological interpretation. Model identifiers are recorded with analysis, but exact Apple model revisions are not pinned across OS upgrades.

## Evaluation

Run `node test.mjs` for persistence and recovery with synthetic data. Run `node evaluate.mjs` for ranking and graph checks. The table uses eight manually labeled queries over 14 fictional records. Each precision denominator is three even when a method returns fewer records. MRR uses zero for misses through rank three. The same cases informed tuning, including the failed-contact rule. These are development results, not held-out estimates.

| Method | Recall@3 | Precision@3 | MRR@3 |
| --- | ---: | ---: | ---: |
| FTS5 | .563 | .250 | .625 |
| Apple vectors | .688 | .292 | .750 |
| Hybrid | .875 | .417 | .875 |

The hybrid still missed “classmate” for “Alex from class” and included dog training for “train station.” Extra assertions cover first-person dialogue, exact text, exclusions, date counts, unsupported intent, names, negation, evidence presence, manual decisions, deterministic rebuilding and unchanged prior coordinates.

With ONEIR running on 4731 and Playwright with Chromium available, run `node verify-browser.cjs` in a scratch directory containing the script. CHROMIUM can specify a browser path. It uses fresh browser storage, captures frame JPEGs in film and screenshots in stress. [View the recorded interaction](screenshots/advanced/navigation.webp). The preview samples every third frame and shortens pauses. [Desktop](screenshots/advanced/home.jpg), [phone viewport](screenshots/advanced/390map.jpg), [evidence](screenshots/advanced/evidence.jpg), [shallow orbit](screenshots/advanced/shallow.jpg) and [large archive](screenshots/advanced/size1000.jpg) show fictional data.

Chromium with SwiftShader loaded the 100, 300 and 1,000 record footers after 402, 445 and 675 ms respectively in one local run. These are browser navigation-to-footer timings, not GPU benchmarks. A separate run captured 12 states at 390, 768 and 1440 pixels wide. The app and a fictional search returned HTTP 200 through the existing authenticated HTTPS phone endpoint on the Mac. Physical phone behavior, sustained hardware GPU/CPU load, broad accessibility conformance and long-session stability remain unverified.

## Reference notes

Research captures and source notes stay in the development workspace under work/advanced. Browser checks used navigation, pointer motion and scrolling. Some pages were documentation or landing pages, limiting interaction review. The UMAP transform documentation returned a challenge and the journal page also presented a bot check.

| Reference | Application |
| --- | --- |
| [Cineverse](https://github.com/ShivBoyPro/cineverse) at fb520fe | Damped orbit, interruptible focus, local navigation history, point sprites, contextual controls |
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/) and [spatial presentation](https://developer.apple.com/videos/play/wwdc2023/10076/) | Foreground separation, scene continuity, contrast, reduced motion and restrained materials |
| [Embedding Atlas](https://apple.github.io/embedding-atlas/) and [WizMap](https://poloclub.github.io/wizmap/) | Aggregate labels at overview scale and individual text at closer range |
| [Map of GitHub](https://anvaka.github.io/map-of-github/) and [Cosmograph](https://classic.cosmograph.app/) | Sparse annotations and local neighborhood emphasis |
| [Drei Grid](https://drei.docs.pmnd.rs/gizmos/grid) and [camera-controls](https://yomotsu.github.io/camera-controls/) | World-space grid with derivative antialiasing, zoom-scale blending and target framing |
| [Rauno](https://rauno.me/), [Emil Kowalski](https://emilkowal.ski/) and [Motion](https://motion.dev/) | Keyboard previews, short feedback and cancellable transitions |
| [Linear](https://linear.app/now/behind-the-latest-design-refresh), [iA Writer](https://ia.net/writer) and [Vision Pro](https://www.apple.com/apple-vision-pro/) | Quiet controls, readable narrative measure, foreground materials |
| [Plot](https://observablehq.com/plot/) and [Histography](https://histography.io/) | Aligned counts and chronological traversal |
| [Awwwards WebGL](https://www.awwwards.com/websites/webgl/) | Selective focus illumination and depth attenuation with a still background |
| [FTS5](https://www.sqlite.org/fts5.html) and [GraphRAG local search](https://github.com/microsoft/graphrag/blob/main/docs/query/local_search.md) | Weighted fields and bounded expansion from retrieved evidence |


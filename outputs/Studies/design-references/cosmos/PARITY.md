# ONEIR feature parity in Studies

Review build only. The fixture data lives in a distinct browser IndexedDB namespace. The adapter never accesses the production archive. The production app’s views, actions, reports, graph and editor are bundled from the existing Studies copy and connected to the existing fictional storage flow.

| Feature | Integration in Studies |
|---|---|
| Explore | Cineverse Galaxy, adaptive archive bounds, grid plane, related details and camera controls. |
| Journal | Existing dated journal, ordering, filters and reader links. |
| Ask your dreams | Existing archive interpretation and report statistics, using offline fictional retrieval. |
| Timeline | Existing interactive timeline renderer and map toggle. |
| Connections | Existing label buckets, groups, filters, tag editing UI and recorded connection evidence. |
| Insights | Existing periods, custom range, calendar, chart and disclosures. |
| Reports | Existing save, open, revision links and Markdown export. |
| Settings | Existing appearance and profile, map settings, layout and reviewed connection controls. Settings related to local services are shown only where supported in the fictional archive. |
| Record and edit | Existing draft autosave, revision, structured details and save. |
| Dream index | Dedicated navigation into the existing list and filter implementations. |
| Archive switching | Independently persisted fictional presets for 30, 100, 300, and 1,000 dreams. |
| Search and filtering | Existing textual query and filters, local search fallback, results and map selection. |
| Backup, export and recovery | Working download and restore of a Studies JSON snapshot for the current fictional archive. Existing full JSON and Markdown export views. |

## Boundaries

The private archive, Ollama, background analysis jobs, production retrieval service, native SQLite snapshots, encrypted copies and CLI restore require the original production process. Studies has no connection to it. Production plumbing has therefore not been verified in this proposal. The material controls and map example use a temporary recording form; the full archive has a functional IndexedDB editor. The preset spatial fields are unchanged for existing fictional IDs. Edited archive layouts and newly recorded dreams are adapted from the existing stored positions. The retention and orientation-indicator settings are not equivalent to a production backup schedule or spatial rendering indicator in the Studies adapter.

See [verification gallery](archive-review.html) for captured screens and tested flows. No external assets from Cosmos are used by the app.

## Browser verification

Chromium exercised the listed flows at 1440 × 900, 768 × 1024, and 390 × 844 using separate disposable browser contexts. The test checked every projected dream against the first usable frame at 30 and 1,000 records, switched the archive in place, opened each page, and saved edits. At each size it opened a report, downloaded it, downloaded both archive export formats, and restored a downloaded snapshot. Tablet and mobile used touch input. A separate reduced-motion pass checked keyboard navigation, the opaque alternative, progressive label disclosure and Fit map. Native confirmation for draft discard and tag edits is retained. Those destructive demo branches and a production assistive-technology audit remain outside this run.

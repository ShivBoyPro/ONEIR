# Hybrid integration after approval

This branch is a visual study. Keep its fixture bundle out of the production build. Keep the existing UI available behind a local feature flag throughout migration. No schema change is needed to start.

## 1. Establish the archive boundary

- Exercise the current build in a disposable ONEIR_HOME with synthetic entries. Capture counts, IDs, revisions, drafts, preferences, analysis versions, reports and links. Verify a snapshot by restoring into a second empty directory.
- Split presentation from the study's mount function. Inject exactly one adapter per session. The demo adapter has no network or write capabilities. The personal adapter uses public/app.js and server.mjs through the existing same-origin API. Load state before mounting. Use setup for first-run identity and profile for subsequent changes. Never substitute fixtures on empty state or failure.
- Key selection, links, camera targets, report citations and history by SQLite record ID. Map IDs to the current view order only for keyboard traversal. Keep the same objects during map and calendar transitions.
- Before leaving an archive, flush the current draft or offer to stay on failure. Invalidate outstanding responses, dispose of the canvas and listeners, and clear results, cached records, editor state and selection. The existing server uses one personal store per process. Switching personal stores requires stopping it and starting with the intended ONEIR_HOME. Do not expose arbitrary file paths through the browser.

## 2. Port read paths first

Construct nodes with createElement, textContent and input.value. Reserve templates for static markup. Treat narratives, titles, tags, model output, error text and restored data as untrusted. Validate link protocols before assigning href. Test literal markup, long Unicode, line breaks and hostile URLs in all views, including suggestions and exports.

- Preserve date, label and sort filters. On an actual query call searchArchive(query, subset) from public/search.js with its default hybrid retrieval through /retrieve. Keep its fallback and ranking. Ignore stale responses. Render evidence and passages as text. Open the original ID on selection. Keep the full chronological index separate.
- Retain Ask's supported question rules in public/reports.js and the existing search fallback. Use the production graph for neighbors and manual links. Keep the tag correction flow with explicit record selection and confirmation before calling tag.
- Retrieve jobs and versions through history by ID. Keep citations, retry, corrections and pending or failed states visible without blocking journal access. Preserve the optional local analysis model and privacy disclosures.
- Reuse existing report date boundaries, comparisons, limitations and source links. Keep saved report snapshots separate from live recalculation. Persist through report and retain export and reopening of historic reports.

## 3. Enable writes behind the flag

Reuse the complete editor data model, including fields absent from the preview. Hydrate the correct new or edit draft slot. Serialize debounced draft requests, wait for outstanding writes before save and pass id, v and data. Keep the draft and present conflict recovery if the revision is stale. Replace state only after success. Use discard only on explicit discard. Exercise reload, interrupted saves, editing an older entry and concurrent tabs.

Merge preference changes through profile without dropping layouts, decisions, retention or model settings. Keep appearance and accessibility preferences separate from record metadata. Preserve backup status, manual backup, automatic snapshots, external encryption and JSON and Markdown export warnings. Follow the production README for offline restore to an empty destination. Verify links, counts and versions before changing the active store.

## 4. Release gates

Compare both interfaces on the same temporary store. Test first run, empty archive, 30 and 1,000 entries, filters, edits, draft recovery, tag correction, failed analysis, report history, import and restore. Check keyboard focus, VoiceOver, touch, reduced motion, both themes and resize. Verify demo mode makes no archive requests and no personal data survives a switch. Keep production loopback and origin checks intact. On regression disable the flag and return to the existing UI with the same database. Restore only for verified data damage, preserving the original store.

# ONEIR

ONEIR is a private dream archive for macOS. It includes a relationship map, chronological journal, draft recovery, dream revisions, linked reports, and local search.

## Open ONEIR

Use Node.js 22.20 or newer. Double-click **Start.command** to open the app at [127.0.0.1:4731](http://127.0.0.1:4731/). From Terminal, run `node server.mjs` in this directory and open the same address. No package install or API key is required.

Choose the **feather icon** to set your name and start the first entry. Date and narrative are enough. The app uses the local date by default. Keep the Terminal window open while using ONEIR. Stop it with Control-C. Keep the data folder independent from the app when replacing the source with an updated release.

- On the map, use the controls described under Particle interface below.
- Press N to write, / to search, or Command-Enter in the editor to save. Wait for **Draft saved** before a planned shutdown.
- Select individual records in **Connections** to rename or remove tags. Assign the same canonical label only to records you want grouped. Use **Confirmed connections** in the editor to link individual dreams.
- Settings offers System, Light and Dark appearance, retention and export. Insights supports a custom range and calendar presets, with comparisons to the preceding equal-length period. Saved reports retain the cited revision numbers.
- Search finds terms and filters, while **Ask the archive** supports specific question patterns with links to records. Plain keywords also work.

## Storage and recovery

By default the SQLite archive lives at `~/Library/Application Support/ONEIR/archive.sqlite`. Set `ONEIR_HOME` to use another persistent directory outside the source tree. The server initializes an empty directory only when you submit the setup form. An existing directory with a missing, inaccessible or corrupt archive stops startup. Leave that directory intact while repairing permissions or restoring a copy.

The server takes timestamped SQLite snapshots at startup, after committed archive changes, after analysis finishes, and every 24 hours while running. It checks each local snapshot before replacing older generations. Drafts are written to SQLite independently and included in the next snapshot. The default local retention is 30 verified snapshots, with a minimum of three. Use **Back up now** on demand.

For off-device protection, point `ONEIR_EXTERNAL` to an existing directory on a separate mounted volume and provide `ONEIR_SECRET` via the launcher environment from a secure store. Maintain a separate copy of the passphrase. New snapshots are encrypted with AES-256-GCM using independent salts and nonces, with scrypt key derivation. The external destination has its own retention and needs periodic restore checks. The live archive, local snapshots and ordinary exports are plaintext. FileVault can protect them at rest while the device is locked.

Quit ONEIR before changing storage paths. Recover to a new directory first. The restore command refuses an existing archive. Run these commands in the application directory, substituting your own complete paths.

```sh
ONEIR_HOME="/absolute/path/to/recovered-archive" node server.mjs restore "/absolute/path/to/backup.sqlite"
ONEIR_HOME="/absolute/path/to/recovered-archive" node server.mjs
```

The same command accepts a full ONEIR JSON export or an encrypted `.enc` snapshot. For encrypted recovery, supply the original `ONEIR_SECRET` in the process environment. Inspect the restored profile, entries, versions, reports, and analysis before switching to the recovered location. Keep the previous archive for rollback. Markdown is intended for reading and portability. Use JSON or SQLite for complete restoration.

## Analysis and privacy

The default analyzer runs locally and offers traceable English word and theme matches. These suggestions can misread context. A small research catalog supplies relevant source notes with explicit limitations. Analysis records retain source metadata, matching excerpts, related record IDs and revision numbers, the model and date, and corrections. Research references describe findings about reported dreams and groups. They cannot establish what an individual dream means.

For optional Apple sentence embeddings, compile the included Swift helper on a Mac with the command-line developer tools. The analyzer uses it when present. It falls back to lexical similarity where the system English model is unavailable. Embeddings are stored by revision and influence related-dream ranking. Existing map coordinates stay intact.

```sh
swiftc -O Embedding.swift -o oneir-embed
```

For optional richer classification, run a downloaded Ollama model locally with cloud features disabled, then set the model name in Settings. Only the local endpoint at port 11434 receives a request. It receives the current entry and notes, selected record identifiers and corrections, and selected research notes. The adapter restricts the output to recognized categories and exact excerpts from the current dream. Any model failure leaves the entry intact and falls back to offline suggestions. Leave the model blank to use the built-in analysis only.

The server binds to IPv4 loopback and rejects foreign origins and unexpected Host headers. There is no account login. Keep the server on this device. Anyone able to use the same local browser or send local requests may access the archive. A remotely deployed version would require authentication, authorization, and encrypted transport before exposure. No trackers, remote fonts, cloud AI API, or automatic uploads are included.

## Architecture

| Module | Responsibility |
| --- | --- |
| `server.mjs` | Local HTTP boundary, dream revisions, profile and draft operations, persistent background analysis queue |
| `storage.mjs` | SQLite lifecycle, WAL and foreign keys, transactional schema migration, backup and recovery |
| `analysis.mjs`, `embedding.mjs`, `research.mjs` | Evidence extraction, local model integration, optional embeddings, source retrieval |
| `public/graph.js`, `public/app.js` | Similarity, graph and accessible list, editor, reading, reports and settings |
| `public/reports.js` | Deterministic counts, denominators and supported archive questions |

Schema version 2 adds job indexes without altering entries. `profile` stores one stable UUID and preference document. `draft` stores each editor slot and its base revision. `revision` is keyed by dream ID and revision number, with exact narrative text, dates, details, manual links and the persisted layout. `analysis` references a particular revision, with status and a versioned result. `report` stores dated snapshots of computed statistics and source revision references. The graph combines user-entered labels, explicit links, matching terms and optional embeddings. It derives entity groupings from confirmed labels and revisions. A future multi-user migration would add profile foreign keys and authorization to every query.

Full JSON export uses the `ONEIR-1` envelope with arrays named for the five tables above. JSON columns such as `prefs`, `data`, `xyz`, and `result` are serialized in strings to preserve the exact values stored in SQLite. IDs and revision references remain stable through restore.

## Verification and scope

Run `node test.mjs` to verify migration, JSON round-tripping, recovery of revision history and pending jobs, exact text, deterministic calculations, corrections, and JSON, SQLite and encrypted restore with synthetic data. Browser tests used independent test archives. See [DESIGN.md](DESIGN.md) for the visual review.

See [the advanced revision](ADVANCED.md) for search, layout controls and evaluation. This release uses WebGL with a Canvas overlay and fallback, a native plain-text editor, a local single-user service, and rule-based archive Q&A. It does not include external AI, open-ended generated interpretations, UMAP/HDBSCAN, or a dedicated entity database with stable entity UUIDs. Research retrieval currently selects curated, versioned source notes based on entry metadata, without full-text indexing. Successful Ollama inference needs testing with a downloaded model. The unavailable-model path and the Apple embedding helper were tested. A formal WCAG audit, multi-platform compatibility matrix, and long-term reliability certification remain outside the tests performed here.

## Optional phone bridge

The bridge requires a separately provisioned local work/phone-access directory at the repository root with config.json (address, port and password), server.key and server.pem. No device certificates or credentials ship with the repository. The bridge is configured for the 10.0.0.x subnet. Keep this directory private. Run Phone.command only on a trusted network. The login grants full access to the running archive.

## Particle interface

Explore opens with the rotating Dreams illustration. On Mac, press ⌘K to search dreams and actions. Use the arrow keys and Return to choose a result, or Escape to close. Select the dream count to open the index or Open dream graph to explore the archive. In compact layouts use the Dreams and Graph tabs. Choose the ONEIR mark to switch archives. Drag to rotate Earth. Scroll or pinch inward to enter the hollow globe. Neutral dream markers form the continents. Their order follows archive coordinates. Coastlines remain faintly visible for smaller archives. Select a dream to see its card. Hover, focus or tap to preview it, then choose View Dream for details. Use Reset globe or press 0 with the map focused. Each point is one dream. Use the bottom dock to switch between Explore, Journal, Favorites, Timeline, Connections, Insights, Reports, Ask and Settings. Choose the feather to write. Choose Favorite in Journal or the full reader to save a dream to Favorites. Select it again to remove it. Use View all below a folder to reach records outside the fan.

The checked-in browser bundle runs without installing packages. For frontend development use Node 22.20 or later, then run the following from this directory.

```sh
npm ci --ignore-scripts
npm run build
npx tsc --noEmit
npm test
npx playwright install chromium
npm run test:ui
```

The regression suite starts its own local server and temporary database. It saves only synthetic evidence in artifacts/. The Cloudflare demo uses node build.mjs --fictional and the dist-fictional/ allowlist. Never serve this whole directory publicly.

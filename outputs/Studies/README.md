# ONEIR · Visual studies

Open [the review](Review/index.html) in a browser. Choose a screen size and dataset or launch a live study from each row. The [standalone prototype](site/index.html) contains the fictional records and runs locally without the ONEIR server. Use the ONEIR button to switch direction, appearance or dataset. The live study server is limited to this Mac.

| Study | Explore | Selected dream | Journal |
| --- | --- | --- | --- |
| A · Rail | Persistent narrow navigation | Left inspector | Date groups with previews and a separate reading pane |
| B · Notebook | Floating toolbar | Right reader | Monthly sequence with continuous reading |
| C · Index | Title index alongside the map | Reader opposite the index | Right-hand contents with a reading area and metadata margin |

At phone width the rail becomes a top toolbar, the notebook uses a month selector, and the index becomes a horizontal strip. The selected dream opens in a lower sheet.

Drag to orbit, Shift-drag to pan, scroll to zoom, and click a node to read. The bracket keys step between dreams. Use Show on map from Journal. The prototype search filters the displayed fictional records by text. It does not connect to the personal search service. No edits, personal data, server endpoints or secondary screens are included in the prototype experience.

## Scope and references

This isolated repository starts with a frontend snapshot on main. The codex/ui-reset branch reuses the existing fictional data, coordinates, camera and relationship calculations. Only the rendering and layout around them change. Run `node build.mjs` to generate the self-contained page.

The visual board was created before the studies. [Cineverse](https://explorecineverse.pages.dev/) informed contextual spatial focus, [Things](https://culturedcode.com/things/features/) the list and selection structure, [iA Writer](https://ia.net/writer) the reading width and [Apple](https://developer.apple.com/design/human-interface-guidelines/) control spacing, contrast and reduced motion. [Obsidian](https://help.obsidian.md/plugins/graph) informed the distinction between overview and local neighbors. The original help address rendered a missing-page message, so the current article was used. Rauno, Emil Kowalski and Motion Primitives informed short, interruptible transitions. The Awwwards collections were used to compare negative space and compact controls. The interface uses system sans-serif typography and native browser controls.

Chromium captures cover 1440 × 900, 1920 × 1080 and 390 × 844 with the 30- and 1,000-entry fictional sets. Mobile review uses viewport emulation. The light appearance samples show a selected dream on desktop. The comparison remains open pending approval.

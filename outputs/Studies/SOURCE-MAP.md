# Explore source map

The earlier Motion Primitives prototype is documented below as existing implementation. The current Cosmos direction study is documented in the final section.

Isolated build in `Hybrid/Motion`. Run `npm ci && npm run build` there. Serve `site` and open `/motion/?size=1000`. Only the fictional archive is bundled. Use the Dock to choose one demo at a time. Click the map or press Escape to return after closing a dialog. Changing size reloads the document and clears temporary notes.

## Motion Primitives

All source paths in this table are relative to [ibelick/motion-primitives at 120f64f6ca60348e251f929e9c81f11ccbe45eda](https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda). Copyright 2024 ibelick, MIT, see MOTION-LICENCE.md. The original demo files are preserved in `original/`. Open the indicated query on /motion/ to run them. The two upstream images are requested only in those reference demos. Original demos share the same core dependencies, including the Dock keyboard handler.

| Component and reference query | Exact source files | Integration and reason |
|---|---|---|
| AppleStyleDock, Dock, DockItem, DockIcon, DockLabel · ?demo=dock | app/docs/dock/apple-style-dock.tsx · components/core/dock.tsx | Keep seven slots and bottom placement. Replace app shortcuts with Explore actions and Lucide icons. Pass accessible names and activate existing clicks by Enter or Space for keyboard access. |
| ToolbarDynamic · ?demo=search | components/core/toolbar-dynamic.tsx | Replace disabled profile with return to Dock. Input filters map visibility using Hybrid/interface.js matches fields. Enter opens the first match. |
| ToolbarExpandable · ?demo=tools | components/core/toolbar-expandable.tsx | Bind four items to zoom in, zoom out, history and fit. Reuse the demo's single-message panel for camera actions because there is no profile, wallet or file list. |
| SegmentedControl, AnimatedBackground · ?demo=archive | app/docs/animated-background/segmented-control.tsx · components/core/animated-background.tsx | Replace four periods with fixture sizes and reflect URL selection. Reload after the original 0.2s transition to reset the WebGL scene. Core unchanged. |
| TabsTransitionPanel, TransitionPanel · ?demo=related | app/docs/transition-panel/transition-panel-tabs.tsx · components/core/transition-panel.tsx | Bind tabs to up to three existing nearest results. Selecting a tab focuses that dream. Show shared terms or excerpt to identify the relationship. Core unchanged. |
| MorphingPopoverTextarea, MorphingPopover · ?demo=note | app/docs/morphing-popover/morphing-popover-textarea.tsx · components/core/morphing-popover.tsx | Controlled text, reset and save in React memory for the selected fictional ID so no record is changed. Core unchanged. |
| MorphingDialogBasicTwo, MorphingDialog · ?demo=reader | app/docs/morphing-dialog/morphing-dialog-basic-2.tsx · components/core/morphing-dialog.tsx | Bind title, date, people, places, narrative and temporary note. Cap width at viewport. Replace book art with the source blur demo using a live canvas crop. This changes the 200px book slot to the blur example's 300px square. Core unchanged. |
| ProgressiveBlurBasic, ProgressiveBlur · ?demo=blur | app/docs/progressive-blur/progressive-blur-basic.tsx · components/core/progressive-blur.tsx | Replace artwork and caption with the map and dream metadata to make text readable over stars. Core and blur settings unchanged. |
| RootLayout and ComponentPreview | app/layout.tsx · app/globals.css · components/website/component-preview.tsx | Reuse body classes, Inter from ONEIR (inter-LICENSE), dark variant, global stylesheet and centered preview classes. main.tsx and index.html size the preview to the canvas and pass pointer events through empty space. No source for a combined map shell, so no additional panel, navigation or responsive redesign. |
| ScrollArea, useClickOutside, cn | components/website/scroll-area.tsx · hooks/useClickOutside.tsx · lib/utils.ts | Unchanged supporting code for scrolling, dismissal and class merging. |

## Visualization

All paths below refer to [ShivBoyPro/cineverse at fb520fe0dcfe6adfca75aef6f6404c33617d6c2d](https://github.com/ShivBoyPro/cineverse/tree/fb520fe0dcfe6adfca75aef6f6404c33617d6c2d). No repository-wide license was supplied in the checkout. Use is confined to the owner's project.

| Component | Exact source files | Integration and reason |
|---|---|---|
| Galaxy | public/galaxy.js | cine/galaxy.js retains region grouping, picking, focus, camera and orbit navigation. Skip enterCloud after fit for the overview. Measure the active demo child for label avoidance. Reload on context loss because the Cineverse loading screen is absent. main.tsx supplies the archive camera direction, visibility, selection and callbacks. |
| starMaterial, StellarBloom, field configuration, showLayer, hideLayer, OrbitControls, Three | public/stellar-renderer.js · public/galaxy-field.js · public/motion.js · public/vendor/OrbitControls.js · public/vendor/three.module.js · public/vendor/three.core.js | Unchanged runtime copies under cine/. Three MIT notice retained in vendor/LICENSE-three.txt. |
| categoryPalette, world-labels | public/theme.js · public/style.css · public/ui.css | Alias fictional themes to existing category colors to replace movie genres. Extract world-label rules and their ink variable into cine/labels.css to avoid applying Cineverse UI to the controls. |
| Offline grouping and field assignment | pipeline/build_map.py · pipeline/refine_layout.py · pipeline/build_3d.py · public/galaxy-field.js · public/galaxy-field.worker.js | Hybrid/Explore/cineverse/build.py, galaxy-field.mjs and sample.mjs adapt movie features to the existing fictional records, supported theme groups and smaller sample grids. Precompute fields.json with semantic projection, volume sampling and local reassignment for stable coordinates. No changes to public/graph.js, records or search. |
| ONEIR coordinate plane | ONEIR outputs/Studies/Hybrid/field.js | plane.js adapts ONEIR's ruled ground calculation to Three camera matrices and the vertical axis so it remains world-aligned. This is the retained ONEIR exception. |

The map is a projection. For 1,000 fictional records the average fraction of the five nearest weighted semantic neighbors also among the five closest 3D points was 64.66% before field sampling and 55.52% after final assignment. Related tabs use the existing graph directly. They do not infer relationships from screen distance.

## Design engineering references

[SKILLS.md](SKILLS.md) records the pinned review and research skill sources. [DESIGN.md](DESIGN.md) records approved decisions. [design-references](design-references/README.md) describes research specimens and their sources. [visual-tests](visual-tests/README.md) documents capture and review.

## Cosmos direction study

| Area | Source and adaptation |
|---|---|
| Reference geometry | Supplied screenshots 1–6 and public [Cosmos Explore](https://www.cosmos.so/explore). `design-references/cosmos/study.css` follows the centered search, quiet edge controls, opaque warm surfaces, measured hierarchy and clearance around the main content. |
| Map tools | [Motion Primitives Morphing Popover](https://github.com/ibelick/motion-primitives/blob/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core/morphing-popover.tsx) via the existing Studies checkout. Camera actions replace the reference menu items. The source spring drives the popover. |
| Map | `Hybrid/Motion/cine/galaxy.js`, `Hybrid/Motion/plane.js` and precomputed `Hybrid/Explore/cineverse/fields.json`. The isolated study imports these directly with the fictional archive. |
| Fonts and icons | Existing licensed Inter and Lucide. Live Cosmos advertises an Oracle font alias. Source font binaries and site images are absent from the proposal. |
| Comparison | `design-references/cosmos/comparison.html` and `visual-tests/cosmos-{live,compare}.mjs`. Full-resolution captures and supplied screenshots are local-only. |

### Explore correction review

`design-references/cosmos/framing.js` subclasses the checked-in Cineverse Galaxy. It adapts upstream `public/galaxy.js` overview fitting, view offsets and transitions to fitted archive bounds and measured viewport exclusions. `study.tsx` uses upstream `stellar-renderer.js` and `galaxy-field.js` configuration, with preset size and brightness tuning. The header restores the exact ONEIR mark path from `Hybrid/interface.js` and adds the recording action using `Hybrid/Motion/components/core/morphing-dialog.tsx`. See [camera review](design-references/cosmos/CAMERA-REVIEW.md) and [comparison](design-references/cosmos/camera-comparison.html).

### Complete interface review

The Studies-only application at `design-references/cosmos/archive/` bundles the existing matching production frontend logic in `public/app.js`, `public/demo.js`, `public/search.js`, `public/reports.js` and the original Timeline renderer. The build adapter changes navigation, transports, and presentation only. ArchiveGalaxy provides the existing Cineverse camera fit and renderer for Explore. Archive mode in the checked-in Galaxy uses its spatial label and collision implementation with a progressive disclosure policy. The materials are scoped by role in the study, with proposed samples in [palette comparison](design-references/cosmos/palette.html) and [materials](design-references/cosmos/MATERIALS.md). See [MOTION.md](MOTION.md) for Motion Primitives and Motion bindings.

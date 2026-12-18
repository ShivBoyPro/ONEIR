# ONEIR production interface

Explore opens with the rotating Dreams illustration. On Mac, Open dream graph leads directly to the interactive archive and the adjacent count opens the index. Compact layouts keep the contextual tabs. Use a charcoal ocean, faint coastlines, white limb and neutral dream markers. Only archive records fill the land. Each marker corresponds to one dream. Position is abstract and conveys no geographic information. Zoom through the surface to the hollow center.

Insights keeps text within the reading column and extends the Warp Carousel from edge to edge. Its four period controls share a sliding glass lens. Recording uses the compact bordered composer from the supplied reference with Cancel and Save dream. Cancel preserves the draft. Discard draft is a separate action.

Keep local Inter, the ONEIR mark, the dock, light appearance, opaque preference and narrow-screen bottom reader. See MOTION.md, MATERIALS.md and SOURCE-MAP.md.

## Historical notes from earlier versions

# Second revision

[Open the demo](http://127.0.0.1:4731/#demo) or choose ONEIR → Demo archive. Settings → Reset fictional records restores the original 30 entries and three reports. Demo data lives in its own browser IndexedDB store. Clear browser storage to remove local demo edits. The Mac's personal SQLite archive remains the source of personal records. Demo changes do not sync across devices. The seed includes outputs from the offline analyzer, Apple English sentence embeddings and the existing placement algorithm. Demo edits invalidate outdated analysis and use browser word matching. Return to My archive before recording personal material.

Drag to orbit, Shift-drag to pan, Shift-arrow to rotate and use the zoom controls or pinch. The XZ grid, axes, orientation indicator and opacity can be adjusted under Settings. The Key control explains first-theme colors and link types. XYZ represents spatial orientation only. Choose an entity under Connections and use See on map to isolate its records. Open Filters to clear a match selection.

[Overview](screenshots/revision/s-home.jpg) · [Timeline](screenshots/revision/s-time.jpg) · [Connections](screenshots/revision/q-entity.jpg) · [Calendar](screenshots/revision/r-stats.jpg) · [Report](screenshots/revision/s-report.jpg) · [Mobile reader](screenshots/revision/390read.jpg)

Chromium review covered desktop, tablet and mobile layouts. Iterations adjusted date distribution and selection context, added the recording calendar and key, then refined keyboard rotation, the timeline scale and sticky reader controls. The visual references were reviewed from the earlier captures. Cineverse main remained at fb520fe. The prior review below describes the preceding release.

# ONEIR spatial interface

[Before](screenshots/before.jpg) · [Empty](screenshots/count0.jpg) · [Ten entries](screenshots/count10.jpg) · [500 entries](screenshots/count500.jpg) · [Desktop reader](screenshots/pass3.jpg) · [Phone reader](screenshots/pass3phone.jpg) · [Editor](screenshots/pass3writer.jpg)

The working reference was [Cineverse](https://github.com/ShivBoyPro/cineverse/tree/fb520fe). Its index loads style.css then ui.css, whose later overrides change the search placement, controls, type and responsive panels. ONEIR uses Inter and Lucide from the existing licensed distribution. It reuses showLayer and hideLayer from Cineverse motion.js, and adapts its exponentially damped zoom, screen-space picking, point sprites and contextual exploration to the SQLite archive. The point renderer uses WebGL with a 2D fallback. The overlay draws labels and links. Drag pans, Shift-drag rotates, and zoom reveals depth. Blue indicates lucid entries and coral indicates nightmares. Lucidity takes precedence for entries marked both. Solid links represent confirmed relationships. Dashed links indicate similarity. A tilde denotes a suggested category.

The search bar retracts after idle time. Tab, pointer entry, touch or / reveal it. Select the menu to open the library and reports. Search combines direct matches with nearby weighted words and concepts. Stored Apple sentence embeddings can influence neighboring records. Search descriptions currently use lexical and concept similarity. Brackets move selection, arrow keys pan, and Escape closes. In the editor, Escape returns to the map and preserves the draft. Use Command-Enter to save.

## Browser review

Chromium captures covered 1440 × 1000, 1280 × 800, 1024 × 768, 390 × 844 and 844 × 390. The synthetic SQLite archive grew from zero to 1, 10, 50 and 500 records. Repeated synthetic text stresses clustering but doesn't establish semantic accuracy.

1. Reframed the camera to the right of the desktop reader and above the mobile sheet. Added zoom history and label clearance.
2. Moved date and time into the editor disclosure and added idle navigation retraction.
3. Retained neighborhood origin and displayed matching terms below recommendations, prioritized active labels and limited search height.

Browser reference captures live in work/design-reference outside the distributed app. Map of GitHub informed the open canvas, Embedding Atlas the selected neighborhood, Histography's showcase the date projection, iA Writer the text measure and disclosure, Linear the compact controls and Apple the keyboard and reduced motion behavior. The standalone Atlas PNG returned 404. Histography showed a compatibility screen. Browser tests cover Chromium. Mobile hardware and screen-reader review remain pending.

## Journal and reading

Journal uses Guide’s numbered rows and one expanded excerpt. The Dreams globe is a rotating illustration. The interactive graph is the geographic record picker. Its markers represent individual records. Selection opens a single card. View Dream exposes the complete narrative, editing, analysis and related records. The archive has no image field, so each slide is local abstract artwork seeded from the selected record.

## Mac navigation

Give each screen one visible search entry point. Use ⌘K for archive-wide search and commands. Slash focuses the current view’s search when available. Keep the dock visible, reserve its space below the reading column and maintain keyboard focus when returning to a list. In Insights, keep the summary in view and let people expand months and source records on demand.

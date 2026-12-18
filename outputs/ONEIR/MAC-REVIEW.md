# ONEIR on Mac

## A first visit

1. **Explore** shows the rotating Dreams illustration. Open dream graph takes you to the interactive archive in one click. The count beside it opens the index. The illustration’s land texture is decorative. Only the graph maps individual dreams.
2. **Find something** with ⌘K. Search a title, ISO date, theme or action. For example, type “ocean”, use the arrow keys and press Return. Escape closes the palette. Slash focuses a screen’s own search when present.
3. **Journal** lets you read an excerpt, save a favorite and open the full entry. Close the reader to return to the same results, expanded row and scroll position. If nothing matches, clear the filters. A new journal offers a direct recording action.
4. **Write** using the feather or N. The editor shows the date, word count and draft status. Save with ⌘Enter. Cancel keeps the draft.
5. **Review** with Insights. Choose a period, move through the statistics and open individual months as needed. Save or export the report from the same screen.

## What changed and why

| First-visit problem | Change |
| --- | --- |
| A second toolbar obscured the route from the illustration to the graph. | Direct actions beneath Dreams. The existing dock remains the primary navigation. |
| Search disappeared across sections. | One visible entry point per view and a global keyboard shortcut, with recent records, actions, dates and keyboard hints. |
| Reading a result lost context. Saving it required opening the details. | Preserve the original list and expose a star beside the excerpt. |
| Blank Favorites offered no next step. | An empty state links directly to Journal. |
| The editor competed with the bottom dock. | Keep the scroll area between header and dock. Move confirmation messages away from navigation. |
| Every month opened at once in Insights. | Keep the summary visible and disclose the detailed calendar by month. |
| Ask examples looked passive. | Add a moving hover highlight, directional icons and pending feedback. |
| Light mode exposed a vertical edge on either side of the globe. | Allow the existing shading to reach both viewport edges. |

## Component selection

Review focused on search, keyboards, empty states, navigation, tooltips, reporting, calendars, prompts and feedback. The criteria were relevance to a failed task, source availability, licensing, keyboard operation and fit with the existing React and Motion stack. This was a targeted catalog review. See [source links and adaptations](SOURCE-MAP.md#mac-search-and-feedback).

- Command and Kbd connect the existing archive retrieval function to keyboard selection. The native dialog still handles focus. A second search service would have duplicated retrieval and changed privacy assumptions.
- Empty provides the next useful action for a new journal, no search results and unsaved favorites.
- Animated Background gives existing Ask examples an interactive affordance without replacing the answer engine.
- Keep Floating Dock, the reader, real graph, timeline and report carousel. Avoid a second dock, a decorative statistics dashboard, and a chat component that implies an external assistant.

## Verification

Use npm run build, node_modules/.bin/tsc, npm test and ONEIR_MAC=1 npm run test:ui. The UI suite uses a temporary archive and records the smaller desktop viewport. Build the separate public demo with node build.mjs --fictional.

- Chromium at 1280 × 800 and 1512 × 982. Checked graph bounds at 30 and 1,000 records, search, reading, Favorites, Journal, Timeline, Connections, Ask, Insights, Reports, Settings and recording.
- Playwright WebKit at 1440 × 900. Inspected the primary views, search palette and editor.
- Additional Chromium and WebKit checks at 1280 × 800 covered rapid dismissal, Return on a search result, sorted Journal return, filter clearing, favorite toggling, switching to Timeline from the graph, opening the archive chooser, light appearance and opaque surfaces. The extra WebKit run used reduced motion.
- These are desktop browser runs with fictional archives. Native Safari, VoiceOver, phone and tablet were outside this pass. Public demo edits stay in browser storage.

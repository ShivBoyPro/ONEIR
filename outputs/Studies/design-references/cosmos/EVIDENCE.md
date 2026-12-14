# Cosmos evidence and approval review

## Source readings

The full-size supplied images are local. Measurements infer a 2× capture scale from the recurring control dimensions and the live desktop category chips, which measure 40 CSS px high.

| Reference | Evidence | Applied in the study |
|---|---|---|
| 1 · Explore | Search is about 456 × 56 CSS px, centered independently of side controls. Main links sit near a 38px edge inset. Category pills are about 40px high. The composition alternates shallow controls, generous section breaks and broad image rows. | Independent left, center and right zones. Keep the spatial field as the principal content, with no imitation of the image feed. |
| 2 · Shop | Retains the same header, with scoped search and a quiet secondary strip. Broad cards have clear gutters and modest radii. | Keep the header stable. Shop categories and product cards are evidence only. |
| 3 · Profile | Large unoccupied zones separate identity, segmented controls and the solid empty-state panel. Typography does most of the hierarchy. | Keep the map clear of inline help, ornamental cards and duplicate labels. |
| 4 · Create menu | A panel about 240px wide, ≈22px radius, with separate 40px circular icon wells, 18px marks and 64px row intervals. Trigger changes surface and border. | Size and spacing transferred to camera actions inside Motion Primitives' Morphing Popover. |
| 5 · Focused search | Panel starts ≈8px below input with a ≈24px radius and inset. Warm opaque ground contrasts with cooler raised items. Small labels sit apart from the content rows. | Separate surface below the input. V2 increased the inset and radius and reduced the vertical gap after comparing V1. Results use text and dates in place of imagery. |
| 6 · For You | Quiet charcoal gutters separate large, irregularly sized content blocks. A single subtle frame is sufficient when information needs a container. | Leave Cineverse's density, depth and grouping in charge of visual rhythm. |

Pixel samples from the supplied files include charcoal `#181a1b`, warm field `#221c16`, raised neutral `#212324`, border `#2e2821`, ink `#dfddd9` and muted ink `#a39c91`. Live public Explore and the public Shop profile loaded Oracle under the alias `cosmosOracle`, weights 400 and 500. The search input measured 14px/400, and category links 14px/500. Public profile heading measured 26px/400. Search input declared 150ms with cubic-bezier(0.4, 0, 0.2, 1); a public Follow action declared 150ms. Consult captures/computed.json for actual timing functions, dimensions and route-specific states. Signed-in menu and search transition timings are unverified. The camera popover uses the Motion Primitives 0.4s spring from source. Inter is the licensed existing substitute. Its letter shapes and widths differ.

Public Cosmos opened in a light presentation in the Playwright session. Following redirected to login. The personalized feed, private suggestions, signed-in Create menu and exact dark interactive timings were not inspected live. Their supplied stills establish visual states only. [Cosmos Explore](https://www.cosmos.so/explore)

## Review

- Extract Taste identified composition, surface contrasts, hierarchy and geometry. Refine Taste adjusted the focused search panel in V2. Create Design MD separated approved source decisions from proposed values.
- Baseline UI and Improve UI narrowed the proposal to supported functional controls. Public and supplied evidence support the header and disclosure geometry. The 390px header collapses Map controls to a labeled icon. The screenshots provide no mobile breakpoint, so this treatment and the selected dream text panel require approval.
- Emil Design Eng and Review Animations checked the popover origin, reduced-motion behavior and input feedback. The camera behavior is the existing Cineverse implementation. No Cosmos motion claim is made from screenshots.
- Impeccable's critique rubric flags two fidelity gaps. The active archive uses text rather than thumbnails because licensed Cosmos assets and applicable fictional images are unavailable. The map retains Cineverse's black renderer, so there is a stronger boundary between controls and content than in the supplied reference. These tradeoffs need review before integration.
- Playwright captures originals, V1, V2, and the proposal. The comparison page opens each PNG at full resolution. Existing product code and archive data are outside the study.

The [versioned reference canvas](canvas/) separates the composition, focused search and type specimens. Open the interactive study to exercise the actual Motion Primitives menu.

## Reproduce

With the Studies server listening on loopback port 4761, run `node build.mjs` in this directory. Run `node cosmos-live.mjs` and `node cosmos-compare.mjs` from Studies/visual-tests using its pinned Playwright installation. Live capture uses a signed-out Chromium context. Local captures may include names or images visible in the supplied screenshots and live pages. Keep these files local.

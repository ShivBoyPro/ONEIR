# Production source map

The four implementations came from the owner's ONEIR-21st-dev-component-prompts.txt export from [21st.dev](https://21st.dev/). The line numbers below use the original text. Only the named component blocks were imported. The export did not identify a publisher or separate license for each block.

| Original | Integration | Adaptation |
| --- | --- | --- |
| MinimalistDock, lines 21–174 | components/ui/minimal-dock.tsx | Bind native buttons to real routes. Include keyboard focus and current state. Remove demo page and reflected row. |
| FlipText, 224–431 and 459–467 | components/ui/flip-text.tsx, public/style.css, build.mjs | Type React 18 refs and register motion-safe Tailwind animation. Use [Corsair hooks](https://github.com/KevinGirelli/corsair-ui/tree/main/registry/default/hooks) use-entrance.ts and use-in-view.ts with local imports. See CORSAIR-LICENSE. |
| GlassFolder, 504–1829 | components/ui/glass-folder-cards.tsx | Remove sample data and disable independent add actions. Bind the three largest groups of the selected Connections category to current records. View all opens every member. All groups remain listed below. |
| LiquidButton and GlassFilter, 1931–1937 and 1991–2107 | components/ui/liquid-glass-button.tsx | Keep the button, variant helper and SVG displacement. Remove unused Slot path, generic and metallic buttons. Isolate the lens. |
| React host | components/ui/navigation.tsx and lib/utils.ts | Mount and release roots with existing page lifecycles. Keep native forms and state. |
| [Cineverse](https://github.com/ShivBoyPro/cineverse/tree/fb520fe0dcfe6adfca75aef6f6404c33617d6c2d/public) galaxy.js, galaxy-field.js, stellar-renderer.js, theme.js and motion.js | spatial/ files of the same names via Studies/Hybrid/Motion/cine | Owner project reuse. Keep regions, projection, pick grid, camera, labels, palette, hash, config and core shader. Remove movie population limits and bloom. |
| Studies/design-references/cosmos/framing.js and archive/scene.js, Hybrid/Motion/plane.js | spatial/framing.js, scene.js and plane.js | Derive bounds from active records, preserve each saved XYZ at a uniform world scale, reuse original public/field.js for timeline and fallback. No Studies fixtures in production. |
| [Three.js](https://github.com/mrdoob/three.js) r180 and OrbitControls | spatial/current.js | ONEIR atmospheric shader and adaptive budget, separate from semantic data. The supplied sphere informs distribution, the second image informs contrast. |
| [Motion](https://github.com/motiondivision/motion) via Studies/design-references/cosmos/archive/motion.js | components/ui/motion.js | Interruptible local transitions. See MOTION.md. |
| public/app.js, public/style.css, public/index.html | production entry and native controls | Bind navigation, archive selection, index, folders, reader and preferences to the existing application. Local production server, storage and analysis remain unchanged. |

Runtime dependency notices are in THIRD-PARTY.txt. Public Pages uses the same frontend compiled with fictional transport only. Launch the local server for SQLite, recovery, private search and model access.

## Explore overview

The supplied white sphere image (f7e8924b) guides the polar density, monochrome falloff and black background in spatial/current.js, spatial/stellar-renderer.js and public/style.css. The sphere is rendered procedurally. spatial/framing.js fits its silhouette to the active archive and spatial/galaxy.js defers map labels until zoom. No reference image is shipped.

## Explore and Insights update

- The owner supplied Louis Studios’ [Warp Carousel](https://studios.lou15.com/) through the 21st.dev export b010b251. The export gives no separate license. components/ui/warp-carousel.tsx restores escaped newlines and fits long numbers. The component uses React and its own WebGL and Canvas renderers. build.mjs excludes its shader text from Tailwind scanning.
- components/ui/navigation.tsx passes four counts from the current Insights report to the carousel. The card artwork comes from the supplied presets. Slide controls use Lucide. The app omits demo values, illustrative gauges and external assets.
- components/ui/map-guide.tsx and public/style.css implement the numbered accordion from the supplied aefa272a screenshot. Its warm and cool fields interpolate color samples from that screenshot and 660035ed. The text export contained the carousel only. The accordion uses native React buttons and Lucide icons.
- spatial/current.js keeps particles on the sphere throughout zoom. spatial/stellar-renderer.js increases monochrome core emphasis. spatial/galaxy.js removes automatic category and subcluster labels while preserving individual titles and hover navigation.

## Hollow globe and full-width Insights

This revision supersedes the atmospheric rendering above.

- Owner export 8c7df1c6, geo-globe.tsx, GlobeLocation, normalizeLocations and projectGlobeVector → components/ui/geo-globe.tsx. The referenced geo-globe-utils modules were absent. Reuse the location and projection helpers with Three.js and Cineverse controls in spatial/scene.js, framing.js and galaxy.js. Assign unique equal-area locations by recursively matching coordinate medians. The geographic reference 21a6a714 supersedes earlier sphere styling. spatial/current.js draws Natural Earth 110m coastlines without a dot texture and up to two arcs between dreams with a matching primary theme. stellar-renderer.js draws one vertex per archive record. No city fixtures, demo connections or atmospheric point layer.
- Owner export b6d5fad0, LiquidGlassTabBar → components/ui/liquid-glass-tab-bar.tsx and public/style.css. Keep the interrupted spring and lens layers, replace demo icons and backdrop with four report ranges and the app surface.
- Owner export a125b090, LiquidButton → existing components/ui/liquid-glass-button.tsx reused through navigation.tsx for Save report. Retain the scoped optical filter and omit the metal variants.
- Owner images 5cdbead0, 190efb04 and 7cc19901 → public/app.js and public/style.css adapt the writing controls and Insights layout. components/ui/warp-carousel.tsx remaps the side flare to the full width while keeping the central card proportional. No user screenshots ship with the app.

## Dream continents and original components

- components/ui/geo-globe.tsx takes a deterministic Halton sequence in longitude and sine of latitude. Natural Earth coastlines exclude water. Recursive median splits pair these slots to saved XYZ coordinates with record ID as a tie breaker. The projected positions are illustrative. Filtering only changes visibility.
- The attached COBE example supplied the WebGL globe reference. On the archive graph, its independent map samples and example cities are excluded so every dot can be selected through the existing Three.js picker.
- [Kedhareswer’s Velvet Haze](https://github.com/Kedhareswer/21stdev-my-components/tree/7ad1f00bd632495d8fa67f1dabe5a24dc62e1944/components/velvet-haze) runs on Journal and Insights selections.
- [Kedhareswer’s Frosted Folder Lookbook](https://github.com/Kedhareswer/21stdev-my-components/tree/7ad1f00bd632495d8fa67f1dabe5a24dc62e1944/components/frosted-folder-lookbook) was used in the earlier reader and is superseded by Reading Morph Card. Local canvas sheets and inline SVG grain replace remote fashion photography and data URLs under the existing content security policy. The original layout, springs, clip, hover and cover interaction are retained.
- Glass Calendar remains uninstalled. The authenticated installer required Marketplace membership and no explicit license was available. No calendar code or demo media are included.

## Journal and reader sources

- [Dillion Verma’s Globe](https://magicui.design/docs/components/globe) from @magicui/globe and [the registry composition](https://magicui.design/r/globe-demo.json). Explore uses COBE with its original map texture served locally for CSP. No city markers.
- [Manu Arora’s Floating Dock](https://ui.aceternity.com/components/floating-dock) from @aceternity/floating-dock. The existing Minimalist Dock icon mapping uses Lucide. Destinations use ONEIR actions.
- [Kedhareswer’s Reading Morph Card](https://github.com/Kedhareswer/21stdev-my-components/tree/7ad1f00bd632495d8fa67f1dabe5a24dc62e1944/components/reading-morph-card) from the author's public repository. The 21st.dev registry requested authentication. ArtCanvas from Glass Folder Cards supplies local scenes. See THIRD-PARTY.txt.

## Explore controls and Favorites

- [Kara UI Expandable Tabs](https://karaui.kamisama-v0.my.id/r/expandable-tabs.json) installed through shadcn. The registry component and ease constants are in components/ui/expandable-tabs.tsx and lib/ease.ts. Arrow navigation and focus restoration extend the original dismiss behavior. The upstream MIT notice is in THIRD-PARTY.txt.
- The supplied Elastic Gallery export fdce1e32 provides Favorites. Local ArtCanvas scenes take the place of remote demo photographs and Next Image. The original flex transitions run across groups of up to five saved dreams.
- The supplied Liquid Glass Button export e7d5ef3f provides the icon treatment, inset shadows and refraction filter. The app keeps its per-instance filter identifiers.

## Mac search and feedback

- Reviewed [Command](https://21st.dev/@shadcn/components/command), [Kbd](https://preview.21st.dev/%40shadcn/components/kbd/kbd-button) and [Empty](https://21st.dev/@shadcn/components/empty/outline) through 21st.dev. The original [shadcn/ui registry files](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/new-york-v4/ui) live in components/ui/{command,kbd,empty}.tsx. Imports point to ONEIR’s cn helper. Command uses cmdk and omits the optional Dialog wrapper because the app owns a native dialog and its focus lifecycle.
- [Animated Background](https://dev.21st.dev/@ibelick/components/animated-background) uses [ibelick’s original implementation](https://github.com/ibelick/motion-primitives/blob/main/components/core/animated-background.tsx) in components/ui/animated-background.tsx. It moves a single highlight between the existing Ask prompts.
- See THIRD-PARTY.txt for the MIT notices, including runtime dependencies. All search and navigation use the current archive and the app’s existing routes.

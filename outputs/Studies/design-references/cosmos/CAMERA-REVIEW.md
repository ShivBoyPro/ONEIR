# Explore corrections for approval

## Framing

The study now uses a small subclass of the existing Cineverse Galaxy. Its overview fit keeps Cineverse's 16° perspective, positive-Z view, per-point depth correction, viewport projection offset, and native camera transition. It recalculates the bounding box and sphere from the active point buffer. It then finds the shortest distance that fits every point, centers the projected extremes and leaves a symmetric inset. The viewport excludes the header and the selected-dream panel when visible. Fit all clears selection and search before returning to the archive view. The study also removes an inherited stable scrollbar gutter that made the canvas narrower than the viewport used by Cineverse.

## Rendering and controls

Both study and comparison use the existing Cineverse point shaders and field samples at commit `fb520fe`. The study passes point size and brightness through Cineverse's existing configuration. The 30-dream preset uses 1.5 and 1.65. The 1,000-dream preset uses 1.3 and 1.45. Cineverse's shader still bounds screen-space size and retains per-point appearance variation. Every point is an existing fictional archive entry. The default labels use Cineverse's collision checks and category roots, with subregions and individual dream names disclosed by zoom. The XYZ plane is present in ONEIR.

The matched comparison uses Cineverse's stock overview fit and render parameters through the existing Studies vendor copy. It receives the same 30 or 1,000 dream coordinates and visual attributes as ONEIR. It is an overview comparison at a controlled data scale. The live Cineverse product ordinarily enters the cloud and uses a much larger catalog.

The existing ONEIR eye and wordmark return in the header. Archive-size links, camera controls and Record retain keyboard-accessible names. Record uses the existing Motion Primitives Morphing Dialog in demo mode, with a draft held in the open form. The camera controls use Motion Primitives Morphing Popover. Materials and proportions follow supplied Cosmos screenshots 1, 4 and 5. Inter remains the existing licensed substitute for Oracle.

## Verification

Run `node build.mjs` here, then `node cosmos-camera.mjs` in Studies/visual-tests against the Studies server on port 4761. The script checks the first rendered frame before interacting, reports projected bounds and visible label counts, then exercises reload, zoom and Fit all, resizing, archive switching and keyboard recording. The initial screenshot is captured directly after the first-frame signal. The automated reset and resize checks use reduced motion for repeatability, while the normal-motion comparison runner exercises the popover.

The captures and metrics are in `captures/camera/`. The [comparison page](camera-comparison.html) opens every screenshot at full resolution.

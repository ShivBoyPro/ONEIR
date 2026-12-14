# ONEIR motion system

The Studies implementation uses the existing Motion package and Motion Primitives. Motion should preserve continuity, communicate a change in state, and acknowledge input immediately. Keep rapid input interruptible. Keep the source still when a transition already communicates the event.

| Interaction | Implementation |
|---|---|
| Hover, press, release and selection | Color, edge and short transform interpolation. Immediate pointer and keyboard semantics. |
| Navigation and answer updates | Motion `animate` on the replaceable view or answer. Fade with optional 4px movement. |
| Search results, reader and menu disclosure | Interruptible Motion opacity. Opening clears inert immediately. Closing makes controls inert, and hides only if the closing animation is still current. Source Morphing Popover is used in the map/material specimens. |
| Settings filters and report sections | Native disclosure and form semantics. Opacity transitions on the content. |
| Settings dialogs, backup and recovery | Native modal focus boundary with Motion entrance and exit tracks. |
| Map selection, zoom and reset | Cineverse camera and fit geometry. The Timeline continues to use the existing timeline renderer. |
| Recording, loading, notifications and archive changes | Existing editor and state handlers, in-view Motion feedback, locally verified fictional save and restore. |
| Reduced motion | Media query removes transform and interpolation. Cineverse durations already follow it. Maintain focus and all actions. |

Timing takes the public Cosmos 150ms interaction as a reference. Morphing Popover keeps its upstream spring. Animate compositor-friendly opacity and transforms, leave map movement to Cineverse, and avoid animating blur or large layout surfaces on every frame. Test interruption and rapid toggles, desktop keyboard, tablet and touch, with and without reduced motion. Record an actual walkthrough. See the implementation and remaining scope in [feature parity](design-references/cosmos/PARITY.md).

Primary navigation uses Motion Primitives AnimatedBackground with its shared layout ID. The isolated material inspector uses Morphing Popover on the actual map. The full archive preserves native modal and editor semantics and adds Motion around those surfaces.

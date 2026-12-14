# Matte optical glass study

Smoked translucent glass is the proposed default for review. The identical live Search and Map controls can be switched between frosted, smoked and satin while the Cineverse map stays in place. The material inherits color from the component role. Search and Create-like menus can be warm. Navigation and reading stay neutral. The Explore canvas uses the requested near-black spatial foundation.

| Finish | Surface mix | Backdrop diffusion | Use in study |
|---|---:|---:|---|
| Matte frosted | 84% surface | 10px | Reference swatch, strongest environmental mixing |
| Smoked translucent | 91% surface | 7px | Proposed utility controls |
| Satin optical | 96% surface | 4px | Reference swatch, quietest environmental mixing |

The finish combines a local, low-opacity grain texture, thin top and side highlights, an inset dark edge, contact shadow, and restrained backdrop mixing. Hover changes the edge and active surface. Press uses the Motion implementation or a short transform transition. Reader, editor and Settings dialogs use near-opaque surfaces. Light and dark maintain separate roles. Reduced transparency, or the specimen’s Opaque surfaces switch, removes backdrop diffusion. This is a browser material approximation. Optical mixing comes from the actual moving backdrop. It does not ray trace or bend the map.

Apple’s Materials and HIG inform separating control and reading surfaces and providing a solid accessibility fallback. Three.js, Drei and postprocessing were reviewed as technical options. An extra full-screen pass was avoided to keep the map responsive. The only spatial renderer is the existing Cineverse implementation.

Before merging, review the three finishes and the palette independently. [Interactive comparison](?size=1000&material=smoked) · [Palette comparison](palette.html)

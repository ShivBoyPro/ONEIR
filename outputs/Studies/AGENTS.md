# ONEIR design engineering

Use DESIGN.md as the approved decision register and SOURCE-MAP.md for provenance. The exclusive sources are the supplied Cosmos screenshots and public Cosmos website for aesthetic direction, Motion Primitives for UI components, and Cineverse for spatial visualization. Prefer the supplied screenshot when the live site's theme or signed-in state differs. The previous SuperPower and Dribbble studies are retired. Preserve ONEIR's established coordinate plane and keep all proposal work in Studies pending approval.

Use the skills in .agents/skills within this authority. Emil, Impeccable, Anthropic and Vercel advise on review. Treat any recommendation for a new library, palette, layout, easing or component as a proposal requiring explicit approval. Explain the source gap and rationale before implementing a new token. Keep experiments in design-references and preserve the production design history in ../ONEIR/DESIGN.md.

Use fictional fixtures only for browser testing and external design review. Keep local artifacts and font binaries under their license terms. Read upstream scripts before running them. Do not run Impeccable's bootstrap automatically.

Before completing any frontend change, capture before and after at all three viewports with visual-tests. Inspect screenshots side by side against the approved implementation or source demonstration. Exercise affected actions with real input, including keyboard and touch where relevant. Record viewport, reference revision, intentional differences and unresolved defects in the review. A successful capture is evidence for manual review.

## GitHub and Cloudflare workflow

Publish completed ONEIR code changes to the private GitHub repository at https://github.com/ShivBoyPro/ONEIR. Use the active review branch and verify the remote commit before reporting completion. Sync this isolated Studies checkout into the publication checkout when needed. After pushing, rebuild the fictional archive with `node build.mjs` and `node package-pages.mjs` from `design-references/cosmos/archive`. Deploy only the generated allowlisted folder to the existing `oneir-studies` Cloudflare Pages project from branch `codex/ui-reset`. Open https://oneir-studies.pages.dev/ and verify the updated build before reporting completion. Follow explicit user exceptions and report any blocked push or deployment. Keep unapproved work on its review branch and exclude personal records, credentials and local-only artifacts.

## Motion and materials

Apply MOTION.md to all frontend work. Use the approved Motion Primitives and Motion package for spatial continuity, immediate feedback, reversible layers and reduced-motion support. Verify normal and reduced motion, keyboard and touch, interrupted transitions and rapid repeated actions. Record a real interaction walkthrough for broad UI changes.

The user approved restrained matte optical glass as an extension of the Cosmos direction. Keep the treatment neutral or warm only where supported by the component role. The exact palette and finish presets remain in the Studies approval review. Keep pending materials and production integration on the review branch. Use an opaque alternative for reduced transparency.

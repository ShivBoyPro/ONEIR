# Skill inventory

Project install path: `.agents/skills/`. Source snapshots are pinned below. All ten priority names were found.

| Repository | Commit | Source path and installed skills |
|---|---|---|
| [ibelick/skills](https://github.com/ibelick/skills/tree/9cbc21ecaadc099e4ba6478b051b615cbe9d066a) | `9cbc21ecaadc099e4ba6478b051b615cbe9d066a` | `skills/`: extract-taste refine-taste create-design-md baseline-ui improve-ui fixing-accessibility fixing-motion-performance |
| [emilkowalski/skills](https://github.com/emilkowalski/skills/tree/8660acef2380863cd8a6f40febd208e4f396d0d2) | `8660acef2380863cd8a6f40febd208e4f396d0d2` | `skills/`: emil-design-eng review-animations |
| [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | `49f948faa9258a0c61caceaf225e179651397431` | `skills/.curated/`: playwright-interactive |
| [anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) | `c82f95bc9d46711013adb11f692bcd915f559ce0` | `skills/`: frontend-design |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/79e977aa410eb4fa4f6548b6fea35b20c9cc98b2) | `79e977aa410eb4fa4f6548b6fea35b20c9cc98b2` | `.agents/skills/`: impeccable |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | `skills/`: web-design-guidelines |

Ibelick and Emil use MIT. Impeccable and Anthropic frontend-design use Apache 2.0. Playwright Interactive includes its own license and notice. The Vercel checkout provides no standalone license file for web-design-guidelines. This local reference retains its attribution.

Impeccable is installed for document-based review only. Its launcher resolves an external engine and can download a binary. The launcher and engine are omitted. Vercel’s pinned review checklist is bundled with its skill. Do not auto-update it. No upstream skill script was executed.

Playwright Interactive expects a persistent JavaScript REPL and Playwright. The project capture runner uses pinned Playwright and Chromium. Extract/Refine Taste’s optional helpers use Node and Chromium or a loopback session server. The research canvas uses the checked-in browser runtime. create-design-md’s optional Google CLI is not needed for this approved-decisions register.

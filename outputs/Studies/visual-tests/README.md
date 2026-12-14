# Visual verification

From Studies, run `python3 -m http.server 4761 --bind 127.0.0.1`. From visual-tests, run `npm ci --ignore-scripts`, then `PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium` if Chromium is missing. Run `npm run capture -- captures/before` and repeat as `captures/after` after rebuilding Explore. Both runs should use the same browser version, host and viewport. The runner opens the static 1,000-dream fictional build and captures Explore and its reader at desktop, tablet and mobile sizes. Research pages are at /design-references/.

Compare each pair with the approved source demo and inspect affected interactions. Check wrapping, overlap, clipping, focus visibility and navigation. Record expected changes and remaining defects before completing the review. A reference change requires approval and a source map update.

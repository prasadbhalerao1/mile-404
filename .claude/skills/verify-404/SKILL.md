---
name: verify-404
description: Verify MILE 404's HTTP status contract (real pages 200, every invented path 404) against dev, preview or a deployed URL. Use after any change to routing, vite.config.ts, HTML entries, hosting config or the service worker.
---

# Verify the 404 contract

1. Pick the target:
   - dev: `npm run dev`, then `http://localhost:5173`
   - production build: `npm run build && npm run preview`, then `http://localhost:4173`
   - deployed: the public URL
2. Run `npm run verify:404 -- <baseUrl>`. Every line must be PASS.
3. Spot-check by hand what the script cannot see:
   - `curl -sI <baseUrl>/some/new/invented/path` → `HTTP/1.1 404`
   - A hard reload of an invented URL in the browser shows 404 for the *document* request in the Network panel.
   - With the service worker active (offline side quest), an invented URL still reports 404, including when offline.
4. If anything fails, fix the server or host config. Never fix it by redirecting to a 404 page or by setting status from client code.

Report the command output verbatim in your summary.

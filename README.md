# Real Deck Tarot Starter (78 cards)

## What you do
1) Download a *real* 78-card deck image pack that you have rights to use (public domain / CC0 / licensed).
2) Put all 78 images into: `assets/cards/raw/`
3) Generate the manifest:

   `node scripts/build-manifest.mjs`

   Optional: also copy+rename into a clean folder:

   `COPY_TO_CANONICAL=1 node scripts/build-manifest.mjs`

4) Run a local server (recommended):
   - VS Code → Live Server
   - or `python3 -m http.server 8000`

Open `http://localhost:8000/`

## Notes
- The site uses `assets/overlays/frame.svg` to add a mystical border over your real deck images.
- Replace the placeholder meanings in `app.js` with your own reading copy (or an LLM call).

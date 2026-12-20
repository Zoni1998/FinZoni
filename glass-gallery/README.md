# Laboratório Liquid Glass do FinZoni

Standalone gallery: no app globals, credentials, imports from financial code, remote network connections, or persisted inputs. The official renderer can sample only the demo document for local optical effects. Each document has a separate CSP.

Source: https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf (MIT). The `src/components/liquid-glass` tree and `styles.css` were copied without edits. The example files under `src/demos` adapt the MIT upstream demos. Exact npm dependencies are locked; use Node 24 and `npm ci --ignore-scripts`, then `npm run build`. Commit the build output in `laboratorio-vidro`; the core app does not need React, a build step, or the gallery to load. The optional gallery is intentionally not in the core offline precache.

## Official components in the main FinZoni UI

Build the isolated production controls with `./node_modules/.bin/vite build --config vite.live.config.mjs`. This outputs `../finzoni-glass-live/controls.js` and `controls.css`; commit both (and update their cache/version URL when changing them). This build does not replace the standalone gallery. The FinZoni boot module imports the controls after first paint. Existing native forms and handlers own all business behavior; no accounts, inputs, application state, or services are shared with the gallery.

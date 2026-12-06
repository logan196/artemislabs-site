# artemislabs-site

artemislabs.bio is served by GitHub Pages from branch `restore/2026-11-30-site-v2` (a built Next.js export, no framework source in this repo).

## Motion layer (live since 2026-12-06)
`overlay/motion-layer.css` and `overlay/motion-layer.js` add: floating dock nav, thesis word roll, "The hunt" section with word morph, "The people behind it" scramble line, fast heading decode. Existing content is untouched; the two injected sections are added by JS before `#umap-interrogated` and `#founders`.
`overlay/patch-index.py` adds the two tags to a built index.html.

## Rollback
The pre-motion site is branch `backup/2026-12-06-live-pre-motion` (2c0e8bc). To roll back: reset `restore/2026-11-30-site-v2` to that commit (the branch is protected and locked: lift the lock first), or remove the `<link ... motion-layer.css>` and `<script ... motion-layer.js>` tags from index.html.

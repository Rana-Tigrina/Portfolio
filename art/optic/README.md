# Optic 50

A standalone Three.js portfolio by section, with the lens assembly modelled in Blender. The current Next.js homepage stays in place. The built page lives at `/optic/index.html` and also runs directly from disk. Its font, model, shader code and scripts are all embedded. External project links need an internet connection.

## Preview and rebuild

From this directory, run `npm ci` and `npm run build` to refresh `../../public/optic/index.html`. To also write an offline file, run `node build.mjs /path/to/Optic-Portfolio.html`. Preview from the repository root with `python3 -m http.server 7424 --bind 127.0.0.1 -d public/optic`.

## Controls

- Scroll or swipe to scrub in either direction. Pause to settle on a section.
- Use an arrow key for a complete transition, or hold Shift and press an arrow to move 5% at a time. Home and End jump to the first and last sections.
- Work lists all five projects. The menu includes the profile and contact links. Escape closes an open panel.
- Sound starts off. When enabled, Web Audio synthesizes a filtered rush, mechanical clicks and a chord. Reduced motion follows the system preference.

## Editing

- `main.js` contains the portfolio copy, repository links, controls, sound and timing.
- `mechanism.js` poses the same nine cells throughout the experience. The shutter, projected pages and instanced fragments animate in the browser. `materials.js` defines the procedural glass, finishes and labels.
- `layout.html` and `style.css` define the page around the canvas.
- `optics.py` generates the editable source assembly and refreshes `assembly.glb`. Use a new .blend destination. The generator refuses to overwrite an existing .blend. Run it only if you want to replace the GLB with a freshly generated one.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P optics.py -- /private/tmp/Optic-new.blend
npm run build
```

For hand edits, preserve object names Cell0–Cell8, Crown and Leaf, material names, local origins and the Z optical axis. Export as GLB using Blender's default Y-up conversion. The live shaders, engraved type and animations are applied by Three.js.

# The Dive

A 24-second study of the lotus pond and submerged arcade from The Third Tap. The existing V7 story stays separate.

## Watch

Serve the repo's `public` directory and visit `/rana/dive/index.html`. The source page imports Three.js 0.180.0 from jsDelivr. The companion `The-Dive.html` contains the renderer and Blender meshes inline for offline review. Use a browser with WebGL 2.

Play starts with sound unless you have explicitly muted it. Space toggles playback when focus is outside a button. Scroll, swipe or use the time slider to scrub. CC switches English captions on or off.

## Rebuild the meshes

Run the following in a separate background Blender process at the repository root. Choose a new destination for the blend file. The script replaces the generated GLB in the repo.

```sh
blender -b --factory-startup --python-exit-code 1 -P art/dive/model.py -- /tmp/Monsoon.blend
```

Tested with Blender 5.3.1. The blend file contains three reusable pieces named Arcade, Cupola and Rana. Their local geometry and vertex colors feed the runtime. The layout in Blender is an asset sheet. The browser assembles the actual shot.

## Edit the shot

- `public/rana/dive/dive.js` contains camera and character paths in seconds, the caption track, synthesised audio and controls.
- `rana.js` animates the eyes, limbs and toes procedurally around the Blender torso.
- `world.js` places the garden, submerged architecture, flower screen, shoal, lights, bubbles and splash.
- `light.js` handles reflection, surface waves, caustics, distance haze, contact shading and glow.

The water is art-directed. Waves and bubbles follow the shot timing. The simulated light shafts and small score are study assets. The main portfolio and V7 are not linked to this route.

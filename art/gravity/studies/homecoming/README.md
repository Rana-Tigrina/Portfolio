# Homecoming

A local edition of the Kite Flight study. Run `node art/gravity/studies/homecoming/build.mjs` from the repository root. The build writes only to `output/homecoming/` and includes the résumé alongside the offline HTML. It uses the existing Gravity dependencies, fonts, shader, art, flock, and sculpture modules.

Use **Play tour** for the full sequence, or select **Education** and **Fly back to Delhi** for the return. Navigation fades between scenes. Tap the screen or move the pointer to reveal the controls, then use the footer to pause or resume. Scroll or drag the timeline to take control. With **Chapters → Reduce motion** enabled, navigation moves between still scenes.

The ten original chapters use the same animation score over the first 88% of the timeline. The last 12% drives the camera, the kite and its wake, and the assembly of India Gate. The cable is the first patchbay lead. The sheet uses the typewriter, telescope and book textures.

Run `node --test art/gravity/studies/homecoming/motion.test.mjs` for navigation, continuity and original-score checks.

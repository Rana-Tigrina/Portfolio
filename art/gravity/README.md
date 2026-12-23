# Gravity · Munawwar Malook

The homepage at `/` serves `/gravity/home.html` through a Next.js rewrite. The engine and three fonts use content-hashed URLs in `/gravity/assets/`. The self-contained version at `/gravity/index.html` includes the same scenes, shaders, icons and fonts for offline use. The current tour entry point is `studies/homecoming/main.js`. Keep `Munawwar-Malook.pdf` beside it. The root résumé URL is also rewritten to this directory. The other portfolio editions keep their existing paths.

## Try the tour

Start at India Gate and drag the island or tap its turn control. Scroll to Uncia and pick **Explore Pulse**. Compare the delivery clause with the two possible start dates. **On signing** holds the handoff and explains why. **On approval** lets you launch the rocket toward Jan Elaaj.

Recall a conversation, patch the cable at Qapp.ai, and check the meter at UrjaLens. Watch the hospital in the water as you scroll to Claimline. Use the SOAP typewriter to catch an unsupported detail, then ask the research assistant to test a citation. The book opens to two publications and IIT Madras. Choose **Fly back to Delhi** to follow the campus kite home. **Play tour** starts the full 45-second flight. The seven demos use fictional inputs and run locally. Claimline also compares the two public Texas samples in the linked replay report. Its coverage chart counts priced lines independently of payment matches. No employer documents, patient records or model credentials are needed.

- Arrow keys and Page Up or Page Down move between stops. Home and End go to the first and last scenes. Escape dismisses an example.
- **Chapters** lists all stops and includes the **Reduce motion** switch. The initial setting follows the device preference. Scrolling into an empty transition settles on a reading stop after the gesture ends.
- **Quick View** links each of four highlights to its supporting entry and collects the résumé, project repositories, research and contact links. The page also starts with this view when JavaScript or WebGL is unavailable.
- Direct links use `#gate`, `#uncia`, `#pulse`, `#jan-elaaj`, `#qapp`, `#urjalens`, `#claimline`, `#soap`, `#assistant`, `#research` `#education` and `#delhi`.

## Design and usability review

A color or a monogram alone cannot establish how a site was made. The studies below are preprints. They guided the checks on this portfolio.

| Risk | What happened here | What changed |
| --- | --- | --- |
| [Similar visual defaults across generated sites](https://arxiv.org/abs/2603.13036) | The M and dot, sunset palette and controls had little connection to the city. The miniature worlds already carried a recognizable identity. | Kept those worlds. A hand-drawn kite, Delhi postmark, chapter engravings, Fraunces titles, blue-green sky and carmine ink now carry the city into the interface. |
| [Controls that promise more than they implement](https://arxiv.org/abs/2607.22928) | The scenes invited exploration but gave visitors little to do. A demo could also close immediately when opened near a transition. | Added interactive models with visible outcomes. Opening a demo anchors its chapter. UrjaLens can open before its model pin appears. |
| [Contrast, labeling and keyboard failures](https://arxiv.org/abs/2611.29822) | Faded text, a light hover label on Qapp.ai and the moon behind Claimline’s GitHub link made reading difficult. Small screens also needed direct chapter access. | Kept visible text opaque, changed hover colors, shaded the affected link, labeled model controls and added a mobile chapter selector and keyboard stops. |
| [Drag-only interactions](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) and [continuous motion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | The cable and island needed tap alternatives. Visitors needed control of ambient motion. | Both gestures have buttons. Scene motion can be frozen separately. |
| Finding evidence of the work | Reading the portfolio required traveling through the presentation. | Experience comes first. Each chapter describes the contribution in first person. Quick View links directly to the résumé, public code and publications. |

## Performance check before the four additional chapters

The renderer creates the first scene immediately and prepares neighbors during idle time. It skips hidden scene transforms, moves particles in a vertex shader and reuses shadow maps between updates. Sustained slow frames reduce the 3D render scale during motion. The text layer keeps its resolution.

A local comparison sampled 240 equally spaced positions after warm-up in the same in-app browser at 665 × 685 CSS pixels and a pixel ratio of 2. The harness reset Three.js counters before each draw, included both render passes, and timed the draw and interface update with performance.now(). This isolates the scroll path without automatic playback, adaptive resolution or pointer interactions.

| Mean per sampled frame | Original | Revised |
| --- | ---: | ---: |
| Triangles | 155,491 | 114,636 |
| Draw calls | 113.05 | 101.10 |
| Time in draw and UI code | 3.11 ms | 2.04 ms |
| Interval between frames | 33.29 ms | 33.09 ms |

These measurements show reduced rendering work. Frame cadence in that browser remained around 30 fps. Device thermals, GPU time, network loading and performance on physical phones were outside this comparison.

## Build and verify

From `art/gravity`, run the following commands.

```sh
npm ci
npm run build
npm test
```

The public résumé is a one-page LaTeX document. From the repository root, run `tectonic --outdir public/gravity art/gravity/Munawwar-Malook.tex`. The checked-in PDF uses Times New Roman and Arial. TeX Gyre Termes and Heros are fallback fonts. Check the rendered page and text extraction after a font change. Keep each role and project to three bullets. The site serves the committed PDF directly.

The tests cover 10,001 positions in both directions, navigation, chapter timing, links in the static overview, bundled icons and fonts, and [contrast for solid color pairs](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Review moving backgrounds separately. Manual checks included 320 × 568 and 390 × 844 phone viewports and 1280 × 720 desktop. This review does not certify WCAG conformance.

The Fraunces Latin roman and italic files come from @fontsource/fraunces 5.3.2. The build includes their OFL alongside the Inter Tight, Three.js and project licenses.

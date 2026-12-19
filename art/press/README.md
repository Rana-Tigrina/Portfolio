# The Quiet River · V7

Munawwar Malook’s portfolio is a single HTML file. The paper plane flies through India Gate at first light, folds into a boat and follows an imagined Delhi waterfront into the evening. Scroll back to reverse the journey. Select **Fly through Delhi** to play the opening with steering controls or **Explore work** to start at the first project.

## Local preview

Run these commands from the repository root. The install step is only needed for a fresh checkout or a dependency change.

```sh
cd art/press
npm ci
npm run build
node --test assembly.test.mjs river/*.test.mjs
cd ../..
python3 -m http.server 7425 --bind 127.0.0.1 --directory public/press
```

Open [The Quiet River](http://127.0.0.1:7425/). If that port already serves a preview, check which directory it serves before restarting it. The generated file at `public/press/index.html` also opens directly in a WebGL 2 browser. Next.js serves it at `/press/index.html` and retains the existing homepage.

From `art/press`, run `node build.mjs /path/to/Quiet-River-V7.html` to save a second copy. The build embeds Three.js, Inter Tight, the shaders and license notices. Images, audio and 3D objects are generated locally. Only outbound links need a network connection.

The previous [Paper Flight V5](V5.md) source is still available. `node build.mjs --v5` rebuilds V5 into the same public file. Run `npm run build` again to restore V7. V7 shares the plane, Delhi fly-through and portfolio copy with V5. It has no dependency on the Blender printer model.

## Pull the thread

Follow the thread from the full stop after a heading to the object that explains its answer. Narrow screens use the orange diamond beside the section label. A paper tag hangs between the two. Tap it for the next example, pull it sideways to change the result, or focus it and use the arrow keys. Pulling the thread next to the heading works too.

During a crossing the tag turns over. The boat tows the name of the next landing until the tag turns back into a live result. Reversing partway winds the same tag back. Leave a landing in the opposite direction and the destination changes. Reduced motion keeps the result visible and skips the flip.

## Exploring the waterfront

| Landing       | Interaction                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| UrjaLens      | Choose a window to set usage in steps of 50 kVAh. The tag shows the extra charge at the illustrative rate.                     |
| Claimline     | Pull the net shortfall apart. The two boats carry the $7 excess and $24.80 shortfall separately.                               |
| Document Q&A  | Pick a shelf or search for SQLite. The thread follows the matching source in the reading room.                                 |
| Therapy Notes | Tap the chimes and follow the onset of a symptom from the sample transcript into a draft note.                                 |
| Civic RTI     | Tap a lamp or the water inlet to see which records the request would ask for.                                                  |
| Experience    | Tap a building, select an employer, swipe the scene or use the arrow keys on the water. Open a work story or the full history. |
| Research      | Tap the stars to turn a book of 25 lights into an eye. Follow the publication and award links for sources.                     |
| Contact       | Release a sky lantern. Save a vCard or a PNG postcard showing the current view and projects tried.                             |

Drag the scene horizontally to look around. Tap the water to make a ripple. Each landing also has a labelled action button. Trying a demo for the first time adds one lantern. The menu marks tried projects until the page reloads. The demos run on local examples. The search uses keyword matching over the project text. Each project drawer links to the full implementation.

The Delhi clock follows the fictional time of day in the scene. Open it to set the light by hand. **Follow scroll** restores the timeline. Sound starts off. Reduced motion skips the flight and switches between still views. The controls, stories and downloads remain available.

## Editing

- `river/main.js` connects native scrolling, anchor navigation, dialogs, input, optional audio and project state. The sections use their measured positions and allow extra room for longer entries.
- `river/journey.js` maps scrolling to the flight, river route and daylight palette. Its tests cover every arrival in both directions, longer sections, reduced motion, the clock palette and camera easing.
- `river/pattern.js` contains the shared sample calculations, tag labels and direction logic. `river/pattern.test.mjs` checks the amounts and crossing behaviour.
- `river/thread.js` projects the 3D objects into screen space for drawing and hit testing. `river/tags.js` prints the two faces on flexible Three.js geometry. The postcard captures the waterfront before the thread and tags are drawn.
- `river/voyage.js` coordinates the Three.js cameras, the folding plane and boat, lanterns, birds and light. The cover reuses `flight.js` and `delhi.js`.
- `river/bank.js` builds the buildings, trees and interactive lights from instanced geometry. `river/accents.js` draws the reading room marker, water spout and research constellation.
- `river/water.js` renders the near view and the reflected view of the same bank, then combines them with the sky, waves and touch ripples.
- `river/postcard.js` captures the current frame and visit history. `river/layout.html` and `river/style.css` control the document and responsive layouts.
- `copy.js` holds the project, employment and research content shared with V5.

## Browser checks

Try the guided flight and take over manually. Reverse during the fold. Pull the Claimline tag and check both signed amounts. Reverse between two stops and check the destination on the tag. Follow each navigation dot forward and back, including with reduced motion enabled. Open the menu midway through a crossing and follow a deep link such as `#research`. Check the clock and both publication links, experiment with all five projects, switch employers, and inspect the downloaded postcard. Repeat on a narrow phone and in landscape.

## Content sources

The two supplied CVs agree on the three employers, job titles and date ranges. The [LinkedIn profile](https://www.linkedin.com/in/md-munawwar-malook-6a310a434/) supplied updated publication links. The education review appears in [IEEE Xplore](https://ieeexplore.ieee.org/document/11735829) and received the [IC-SIT track award](https://ic-sit.in/best-paper/). The teletherapy publication is a [CRC Press book chapter](https://doi.org/10.1201/9781003731689-3).

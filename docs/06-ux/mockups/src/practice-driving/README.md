# The door Övningskörning, a proposal

A clickable sketch of the door Övningskörning (WP-128, #281) with the page around it: the purpose, the flow, the 30 moments, the law, the order to build in and five questions to the PO. It was drawn on 2026-12-28. The same day the PO found an order of moments too much for those who practise privately, and wants the door to be about the route that they drive. The app's development build has a sketch of that, which [NOTE-FOR-THE-PC.md](NOTE-FOR-THE-PC.md) describes. This page stays as it was first drawn, and has no requirement, no decision and no image in `docs/06-ux/mockups`.

Open `index.html` in a browser. The people and the figures in the phone are made up. The route is a drawing and no real place.

## The idea

Every practice drive gets one goal. Before it, the learner and the supervisor see the same film with the same five steps, each from their own seat. During it, the phone is put away for both, because the supervisor counts as the driver (körkortsförordningen 4 kap. 7 §). After it, the learner answers first and the supervisor answers without seeing it. Where the answers differ, there is something to talk about, and the next goal.

The compulsory course for the learner and the supervisor was abolished on 2026-08-01 (SFS 2026:469 and 2026:470).

## The files

| File | What it is |
|---|---|
| `index.html`, `page.css`, `page.js` | The page round the phone |
| `phone.js`, `phone.css` | The phone, 393 × 852 dp, with the tokens of the app. `Phone.show(name)` opens any page or sheet |
| `drawings.js` | Icons from Lucide, and the contour lines of the app |
| `media/ring.mp4` | The app's own introduction `driveInRing`, seen from above. The times of its five steps stand in `FIVE` in `phone.js` |
| `media/world-*.webp` | Small worlds from the app's 3D world. The car park, the meeting in the dark and the bend in winter are new |
| `media/home.webp` | Home, from `04-home/s01-home-end.png` |

## The law

Every quotation in `index.html` and in `RULES` in `phone.js` was compared word for word with its source on 2026-12-28. The page lists the sources. What has no provision is marked as advice (D-230).

## How the pictures were made

The scripts in `tools` run with the learner app's Expo server on port 8081. They use a copy of `tools/world/world.ts` with a clock that stands still between the pictures:

```sh
patch -o world2.ts ../../../../../../tools/world/world.ts world2.patch
W=393 H=400 COVERED=60 FLOOR=58 CLOCK=1 node film.ts driveInRing ring <folder> 30
node worlds.ts <folder>
node car-park.ts <folder>
node walk.ts <folder> pages
node walk.ts <folder> pairs
```

`film.ts` draws the film picture by picture. `worlds.ts` and `car-park.ts` draw the new small worlds. `walk.ts` taps through the sketch on a low phone, with every pair of answers, and says what does not work.

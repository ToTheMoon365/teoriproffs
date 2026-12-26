---
id: ADR-013
title: Scene engine of the simulator
status: accepted
date: 2026-12-26
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-039, D-042, D-113, D-144, D-147, D-209, D-210, D-213, D-215, ADR-002, ADR-005
traces to: SYS-180, SYS-184, SYS-185, SYS-188, SYS-194, SYS-195, SYS-204
---

# ADR-013 Scene engine of the simulator

## Context

- **The simulator needs an engine.** The PO approved a scene in 3D, seen from above and from the driver's seat, with sharp and smooth shapes and the feeling of real life (D-209). The learner should also be able to ask for a scene, and to meet the roads that they are going to drive (D-210).
- **The rules must be right.** No situation may teach a wrong order (SYS-188), and the playback stops before two road users touch (SYS-185).
- **It runs on a phone.** The app is Expo with React Native, the pilot runs in Expo Go and in an APK with updates over the air, so a library must be built into Expo Go or be plain JavaScript (ADR-002, D-113). Situations work offline. 95 % of the pictures take at most 17 ms on the reference phone (SYS-195).
- **It costs nothing to run without the PO's approval** (D-039), and AI is called only within the monthly cap (D-042).
- **We looked for a ready engine on 2026-12-25 and found none that does all of it:** the Swedish rules, a phone, offline, a scene from a question and real roads. The parts exist, and most of them are open source.

### What we measured

#### The playable page

The [playable page](../../06-ux/mockups/README.md#sources) is built as this decision says. `tools/weigh.mjs` measured it on 2026-12-26 in headless Chrome on the Mac (M2), with 412 by 860 points at twice the density. The processor was slowed down to a fourth, as a phone's might be. The graphics chip of a phone is not measured. In the roundabouts the learner drives in the middle of the traffic, with about 30 road users.

| Scene | Built in | Road users | Drawings | Triangles | The processor's time for a picture |
|---|---|---|---|---|---|
| Roundabout with one lane | 2.3 s | 30 | 270 | 381,000 | 5.8 to 6.6 ms |
| Roundabout with two lanes | 5.0 s | 29 | 303 | 376,000 | 5.5 to 6.5 ms |
| Who drives first in a crossing | 0.8 s | 3 | 258 | 337,000 | 3.8 to 4.3 ms |
| The stopping distance at a school | 0.8 s | 8 | 237 | 312,000 | 2.8 to 4.8 ms |
| A real roundabout, Danska vägen in Gothenburg | 5.5 s | 31 | 355 | 422,000 | 6.2 to 7.7 ms |

The code, the models, the signs and three take 6.4 MB, or 2.3 MB packed. The real place itself takes 9 kB. OpenStreetMap already holds 185 whole roundabouts in the area of Gothenburg.

**On the PO's phone**, whose screen shows 120 pictures a second, the page drew 90 to 120 pictures a second in the app's own web view. In a crossing with three road users, 95 % of them came within 8.5 ms.

#### The first situation in the app

"Who drives first?" is built in the app as this decision says (WP-102). `pnpm world cost` measured it on 2026-12-26 on the same Mac, in the same way, but with three points for each dp. The table has the time of the graphics chip for a picture while everyone drives: in the middle, and what 95 % of the pictures keep to. The processor takes 1.5 to 2 ms.

| View | Daylight | Darkness |
|---|---|---|
| From above | 5.4 ms, 12.1 ms | 14.7 ms, 38.9 ms |
| From behind the car | 6.9 ms, 15.3 ms | 35.2 ms, 41.4 ms |
| From the driver's seat | 8.6 ms, 13.7 ms | 33.3 ms, 38.8 ms |

- Rain, snow and fog cost as much as dry weather, and dusk as much as darkness.
- The first scene stands after 2 to 4 seconds in a production export, and the next ones after 0.1 to 0.2 seconds.
- The world adds 1.4 MB of code and 3.8 MB of models to the app, before they are packed.
- The world of a production export opened from files alone, without a network, both as a build has the files and as they lie after an update over the air.

## Decision

1. **One description for every scene.** A scene is data: the place, the light, the weather, the road users with where they come from and where they go, and the steps or the question. It comes from the content package, from a learner's question, or from a place on the learner's road. The same engine plays all three.
2. **The engine is our own, and it draws nothing.** Places, traffic, rules and judge are TypeScript without a user interface, in a package of their own, `packages/simulator`. The content build, the API, the phone and the tests run the same code, so what was checked is what the learner meets.
3. **three draws the scene in a web view inside the app.** It is a DOM component of Expo in the web view that Expo brings itself, `@expo/dom-webview`, with three and the models embedded in the app, so that it works offline. Titles, texts, buttons and the list for a screen reader stay native and lie around the picture. The app tells the world what to show through one set of properties, and the world only draws. It keeps the pace of the screen on the PO's phone, so `expo-gl` was not built.
4. **The models are our own.** Our kit makes them from distance functions and packs each into a file of numbers, so there is no bought or downloaded model, no licence to follow and no look that other apps share.
5. **AI writes a description and nothing else.** Claude gets the question, the form of a description and the places that the engine knows, through the gateway of ADR-005. The rule engine runs the description from start to end before anyone sees it. A scene that does not hold goes back once with its fault, and after that the learner gets the nearest checked situation. Claude never draws, and never says who drives first.
6. **Map data becomes a place on our side, and not on the phone.** NVDB comes first, and OpenStreetMap for what NVDB lacks, with its credit line. WP-114 (#265) checks both and their licences.
7. **A lighter picture first, and the list last.** A phone that draws fewer than 48 pictures a second gets fewer points, down to one for each dp. A phone that cannot draw the scene at all gets the list of its road users over the lines of the roads. It is the list that a screen reader reads, so everyone who does not see the scene has the same way to answer. It takes the place of the flat view of D-209, which would have been a second drawing of every scene (D-215). A phone can also take back a scene that stands there, by its graphics or by the whole process of the web view, as while the learner is in another app. The app then makes a new web view when the learner is back, and the scene begins where the answer was (SWR-APP-381).

## What is measured next

None of this decides between the web view and `expo-gl`, because both give the graphics chip the same work.

- **The time of a picture in the app**, on the PO's phone and on the reference phone, a Samsung Galaxy A14, against the 17 ms of SYS-195 (TC-APP-297). A tester reads it in the app's own settings (SWR-APP-380).
- **Darkness and the first scene.** The lamps cost the most, and WP-178 (#364) makes both faster.
- **Claude's descriptions:** about 50 questions from learners, with the share of scenes that hold at the first try, before the code of WP-171 (#356). This is a paid call within the cap, and it needs the PO's approval (D-039).

## Consequences

- **No cost to run a situation**, no licence and no new service. A new scene from a question costs about 1 öre at the prices of ADR-005 (4,000 tokens in and 800 out on Claude Haiku 5.5, with VAT), or about SEK 85 a month if 50 testers ask five times every day.
- **The lessons get the same world.** The theory lessons with scenes (D-146) can play scenes of the same form.
- **Two new dependencies in the app:** three, and react-native-web, which Expo needs to run a DOM component. Both are plain JavaScript under the MIT License. The web view comes with Expo and is built into Expo Go.
- **The world is a page with files of its own** in the app's bundle. The licence check reads that bundle too. An update over the air has to keep the names of its files, which WP-179 (#365) sees to.
- **Expo has a patch of ours.** Its web view sends the first properties of a DOM component before the phone has made the view. Nothing is lost, but each time is an uncaught error (expo/expo#49173). The patch in `patches/` waits until the page is ready, a test in the app guards it, and it goes when a version of Expo has the fix.
- **We own the engine.** Each new kind of place, such as a motorway or a car park, is code that we write and test. A learner can ask only about places that the engine knows, and the app says so when it does not.
- **A web view is a second engine beside the app.** It takes memory, and a phone in battery saver may slow it down, as Expo's documentation says.
- **RISK-012 grows.** The simulator is larger than when it was planned, so the kinds of place come one at a time.

## Alternatives considered

- **Simulators for self-driving cars:** CARLA, MetaDrive, SUMO and esmini, with Scenic to describe scenes. They are open source and strong, but made for computers with their own engines, and they know nothing of teaching or of the Swedish rules. Our description borrows from how they split a place from what happens in it. Research such as ARISE has a language model write a scene, runs it and lets the model repair it, which is what section 5 does.
- **AI that films the world,** such as Decart's Oasis 3. It costs USD 0.02 a second, so a minute costs about SEK 12, a thousand times a scene of ours. TechCrunch's test found that the world drifts: a crossing was gone when the driver turned back, and the car drove through others. It cannot promise a right order, and it needs a connection. World Labs takes about USD 1.20 for a still world, and the interface with that price closes on 2027-01-08. We found no public interface to Genie 3.
- **Google Street View.** Real pictures, but each one costs, they stand still, and other cars and people in them cannot be moved.
- **A game engine,** such as Unity or Godot. It makes the app large, and its parts cannot be updated over the air (D-113, D-147).
- **`expo-gl` with three.** It is built into Expo Go too. But three does not run on the thread that Expo offers for smooth drawing, so it would share the app's own thread, and every call to the graphics chip would cross from JavaScript to native code. It is the way back if the web view is too slow or too heavy.
- **WebGPU in React Native.** It is not in Expo Go.
- **Ready tools for streets,** such as osm2streets, OSM2World and Streets GL. osm2streets turns OpenStreetMap into lanes and junctions and has the right licence, but its interface is not stable. We read it as an example and may take it in later. 3DStreet is under the AGPL, which does not suit a closed app.
- **The flat view alone,** as D-144 had it. It costs the least and teaches the order, but not where a driver looks, and the PO chose 3D (D-209).

## Sources

All were read on 2026-12-25.

- Expo: [DOM components](https://docs.expo.dev/guides/dom-components/), [GLView](https://docs.expo.dev/versions/latest/sdk/gl-view/) and [WebView](https://docs.expo.dev/versions/latest/sdk/webview/)
- [three.js](https://github.com/mrdoob/three.js), [TypeGPU on React Native and Expo Go](https://docs.swmansion.com/TypeGPU/integration/react-native)
- [CARLA](https://github.com/carla-simulator/carla), [MetaDrive](https://github.com/metadriverse/metadrive), [SUMO](https://github.com/eclipse-sumo/sumo), [esmini](https://github.com/esmini/esmini), [Scenic](https://github.com/Scenic-Foundation/Scenic) and [ARISE](https://arxiv.org/pdf/2601.14743)
- [TechCrunch on Oasis 3](https://techcrunch.com/2026/06/10/decarts-new-world-model-can-simulate-hours-of-photorealistic-driving-with-some-caveats/) and [World Labs' prices](https://docs.worldlabs.ai/api/pricing)
- [Google's prices for Street View](https://developers.google.com/maps/documentation/streetview/usage-limits)
- [osm2streets](https://github.com/a-b-street/osm2streets), [OSM2World](https://github.com/tordanik/OSM2World) and [3DStreet](https://github.com/3dstreet/3dstreet)
- [NVDB's road network and features](https://bransch.trafikverket.se:443/contentassets/e0faf1739d244cb384aadf8c1f7a91dd/introduktion-till-nvdbs-vagnat-och-foreteelser.pdf), [Trafikverket's licence](https://wiki.openstreetmap.org/wiki/WikiProject_Sweden/trafikverket), [OpenStreetMap's licence](https://www.openstreetmap.org/copyright) and [SMHI's terms](https://www.smhi.se/data/om-smhis-data/villkor-for-anvandning)

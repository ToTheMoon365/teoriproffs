# The simulator in the app

This folder holds the simulator: its page by place in traffic (S34), a place with its exercises (S53), a round of situations (S36), and the end of the round (S44). In a situation the learner says who drives first and then sees it happen, or drives with a teacher beside. Before a new kind of drive an introduction shows how one does it. This page says how it is put together, how to look at its 3D world on a computer, how to measure it, how to take the pictures of the situations, and what may not change without a word from the PO.

The approved pictures are [s34-places.jpg, s34-road.jpg, s36-order.jpg, s36-drive.jpg, s36-introduction.jpg and s36-calm.jpg](../../../../docs/06-ux/mockups/13-simulator/README.md), and [ADR-013](../../../../docs/decisions/adr/ADR-013-scene-engine-of-the-simulator.md) says why it is built this way.

## The pages and a round

The content decides what there is: the package names the places with their exercises (`simulatorPlaces` in `package.yaml`), and each situation names its exercise and its number in it. A new situation, exercise or place needs no code.

| What | Where |
|---|---|
| What the learner has solved, the choice of a round, and when a situation comes back | [packages/core/src/situations.ts](../../../../packages/core/src/situations.ts) |
| The same situation with other vehicles, and the houses on other sides | `variantsOf` in [packages/simulator](../../../../packages/simulator/README.md) |
| The answers on the device, which never change | [packages/local-store/src/situations.ts](../../../../packages/local-store/src/situations.ts) |
| What the pages show, from the content and the answers | `situationFacts.ts` |
| S34: the road through the places and the exercises, the card with the situation that comes, and the learner's car | `WorldsRoad.tsx` with its rows `PlaceSign.tsx`, `WorldStop.tsx`, `NextSituationCard.tsx` and `RoadEnd.tsx`, `RoadStretch.tsx` and `RoadCar.tsx`, `roadOfWorlds.ts` with the way that they follow, `src/screens/SimulatorScreen.tsx` |
| S53: a place with its exercises | `ExerciseTiles.tsx`, `InReality.tsx` with the accidents and the scale of the risk, `src/screens/PlaceScreen.tsx` |
| S34 and S53: how dangerous it is what an exercise is about, in one, two or three triangles (D-235) | `RiskMark.tsx`, and `spokenExercise.ts` with what a screen reader says |
| S36: a round, and one situation of it | `roundScope.ts`, `useSituationRound.ts`, `src/screens/SituationRoundScreen.tsx`, `SituationPlayer.tsx` |
| S44: the end of a round | `roundEnd.ts`, `EndOfRound.tsx` |

The road on S34 has no fixed heights, because texts grow. Each row says where it stands (`onLayout`), and then the road is laid behind the rows, with its ends under the worlds and the cards. The car follows a list of points on the thread that draws, and the page goes along with it (`useCar`).

The light and the weather belong to the learner and not to the situation (D-218). `choices.ts` keeps them on the phone, as it keeps the view and which introductions the learner has seen.

## Three parts

| Part | Where | What it does |
|---|---|---|
| The engine | [packages/simulator](../../../../packages/simulator/README.md) | Works out the crossing, the roundabout, the motorway or the country road, who drives first by the rules, how everyone drives, and what the teacher sees. It draws nothing. |
| The page | The files of this folder, from `SituationPlayer.tsx` | Asks, takes what the learner does, explains it, and has the sheets and the buttons. It is ordinary React Native. |
| The world | `world/`, from `World.tsx` | Draws the scene in 3D with three, in a web view of its own inside the app (a DOM component of Expo). |

A situation is of one of two kinds, and some have an introduction before them. Each of the three has a hook that gives the page what it shows and the world what it draws (`Play` in `play.ts`):

| Kind | Hook | The rest of it |
|---|---|---|
| "Vem kör först?" | `useOrderPlay.tsx` | `SituationSheet.tsx`, `RoadUserList.tsx`, `situationWords.ts` |
| "Vad gör du?", the learner drives | `useDrivePlay.tsx` | `DriveControls.tsx` with the arrows and one pedal, or two on a road, `DrivePill.tsx` with the words of the teacher and `WayDrawing.tsx` or `RoadDrawing.tsx`, `DriveSheet.tsx` with the result, `driveWords.ts` and `roadWords.ts`, and `ride.ts` |
| The introduction, before the first try | `useIntroductionPlay.tsx` | `introduction.ts` with the view and the time of each step, `IntroductionSheet.tsx` with the words that turn, `StepLine.tsx` with the line of steps, and `FilmCover.tsx`, where a tap stops the time |

The page tells the world everything through the properties `StageProps` in `world/stage.ts`: the scene, the light, the weather, the view, the numbers, whether everyone drives, and in a drive what the learner does. The world calls back with seven things: it is ready, somebody was tapped, everyone has driven and how fast the pictures came, a drive has come to something new, how sharp the picture can be, the learner turned the head, and that it cannot draw or has lost the scene. Both work out what happens with the same engine, so the sheet never says anything else than the picture shows.

**The drive of the learner goes on in the world**, because the engine is ten times as fast in the web view as on the page. `Ride` in `ride.ts` holds it: the page sends the pedals and the taps on the arrows, and gets back what the teacher says and how it ended. The list drives with the same `Ride`, with somebody in the learner's place (SWR-APP-436). When the scene is lost, `useRideHere.ts` lets it go on in the page, a few milliseconds at a time.

**An introduction is a drive too** (D-222). The engine takes the whole drive before it shows (`RoadFilm` in the package), and `Film` in `world/film.ts` goes through it at the pace of the words, so that each step lasts as long as it takes to hear. `RoadFilmAct` in `world/road-film.ts` draws it as any other drive, with the gap in green, the names beside what a step is about, and the head that turns to the mirrors and over the shoulder. For another introduction, add its steps with their provisions and its script in the engine, its views in `introduction.ts` and its words in the texts. What no provision says begins with "Råd:" or "Tumregel:" (D-230). `road-film.test.ts` says when a step is too short for its words and its looks (SWR-APP-469).

**The page waits for each situation by a number** (`asked` in `useScene.ts`). It goes up when another situation is on its way, and the world says it back when that one stands there, also in a place that is already built. Until then the lines of the place are on the page, and the lines of the next one have time to be drawn (SWR-APP-375).

**A phone can take the scene back**, by its graphics or by the whole process of the web view, as while the learner is in another app. `useScene.ts` follows it: the page shows the lines of the place, waits until the learner is back, and makes a new web view. So the world can begin in any phase, in the middle of an answer. A phone that soon loses it again gets the list (SWR-APP-381, SWR-APP-382).

**The border between the page and the world is `StageProps` and `WorldProps`.** The two sides can be worked on at the same time as long as those stay as they are.

## The files of the world

| Files | What they draw |
|---|---|
| `stage.ts`, `camera.ts`, `pace.ts` | The loop, the three views and the flight between them, and how sharp the picture is |
| `springs.ts`, `melt.ts` | How things move that have weight: the camera, the head and the body of a car on its springs. Where the scene jumps, one picture melts into the next |
| `act.ts`, `order.ts`, `drive.ts`, `road-drive.ts`, `film.ts`, `road-film.ts` | What happens in a place, as the stage sees it: the order that the learner gives, the drive of the learner with its blue way, its marks and its sound, through a roundabout or along a road, or the film of an introduction with its clock |
| `place.ts`, `ring.ts` | A crossing and a roundabout, each with its houses, its lamps and its green |
| `long-road.ts`, `road-ground.ts`, `forest.ts`, `pieces.ts` | A long road: its signs, rails and posts, its asphalt with the paint, the forest beside it, and the pieces of 100 metres of which only those in the picture are drawn |
| `land.ts`, `ground.ts`, `gardens.ts`, `town.ts`, `green.ts`, `leaves.ts`, `signs.ts` | What they are made of: the asphalt with its paint, the kerbs and the land round it, the houses and lamps, the trees and hedges with the picture of their leaves, the signs |
| `vehicles.ts`, `people.ts`, `actors.ts`, `cockpit.ts`, `windscreen.ts` | The vehicles, the bodies of the people and the cyclist, who stands where, the inside of the learner's car with the hands on the wheel, and the drops and flakes on its windscreen |
| `bones.ts`, `gait.ts`, `walkers.ts` | The bones that bend a body, how somebody walks, and those who walk in the scene |
| `sky.ts`, `light.ts`, `lamps.ts`, `weather.ts` | The sky, the sun with its shadow, the lamps of the night, the rain, the snow and the fog |
| `country/` | What only the country road has: its land with the fields, the forest and the side roads, the farm, the station and the village with the people who walk there, the railways with their barriers and the train, the deer, and who is ahead outside the picture |
| `lower-edge.ts`, `upper-edge.ts`, `rear-mirror.ts` | On a road: the speed beside its limit with the signs that warn, and who comes from behind outside the picture; who and what comes ahead, on the country road; and the mirror over the road from the seat |
| `labels.ts`, `over.ts`, `marks.ts`, `band.ts` | The signs, numbers and names over the scene, and what lies on the road: the marks of a mistake and the way of the learner's car |
| `sound.ts` | The horn and the relay of the turn signal, which are made and not recorded |
| `countrySigns.ts`, `motorwaySigns.ts`, `townSigns.ts` and `signPictures.ts` in the folder above | The pictures of the signs beside each road, of the signs of a town, and of those that every place shares, copied from the content. `tools/content/boards.ts` lays the boards of the motorway and of the town out of pieces of these pictures, and a test compares them (D-229, D-236) |
| `solid.ts`, `surfaces.ts` | The two materials that nearly everything is made of: what has a colour of its own, and what has a pattern or shows a picture |
| `noise.ts`, `samples.ts`, `models.ts`, `shared.ts` | The noise that makes nothing quite even, one of everything so that its shaders are ready in time, the models, and what every material reads |

The models are our own. The kit in `docs/06-ux/mockups/src/simulator/kit` describes each shape with distance functions and writes the files in `apps/learner/assets/simulator`.

## Look at it and measure it

Start the app's development server with `pnpm demo`. Then `pnpm world` opens the real `World.tsx` in a headless Chrome, with the 25 situations of the test package. It runs on macOS, Windows and Linux. `CHROME=<path>` names another Chrome or Edge, and `--port` another port than 8081. Keep the pictures outside the repository.

| Command | Does |
|---|---|
| `pnpm world look ../before` | Saves pictures of each situation in the folder `../before`. An order has six: the three views, the mistake from above and from the seat, and the right order. A drive has fourteen: the three views at its start and where the learner has to decide, and four moments on its way. They are the same each time, point by point. |
| `pnpm world look ../before 3,13` | Only situations 3 and 13. |
| `pnpm world compare ../before ../after ../diff` | Says how many points differ between two such folders, and draws where. |
| `pnpm world cost 1,8` | Measures each view, at rest and while everyone drives: pictures a second, the time of the processor and of the graphics chip, drawings and triangles. |
| `pnpm world models` | Makes the models again from the kit. It needs no server. |

`cost` slows the processor to a fourth, as a phone's might be, and draws three points for each dp. It cannot slow the graphics chip, so compare the graphics time before and after a change on the same computer, and never with a phone. The first of its three times is the surest, because a slow picture also waits for the screen.

**On a phone** a development build measures itself. Play a situation to its end, and then open Test och utveckling in the settings, signed in as the tester. Om bygget has the pictures in a second and their sharpness in the last drive, the time within which 95 % of them came, and how long the first scene took. Dela sends it as text (SWR-APP-380).

The situations of the test package, which `pnpm world` draws: 1 day, 2 a cyclist, 3 rain with give-way signs, 4 dusk with a left turn, 5 a cyclist from the other side, 6 snow with a stop sign, 7 fog, 8 night with a stop sign, 9 a left turn, on the country road 10 a sharp bend, 11 a tractor, 12 a railway with barriers, 13 deer, 14 the way into the village, in a roundabout 15 a drive with nobody near, 16 a taxi from the left, 17 a truck that waits, 18 a drive with one who turns out, 19 a drive with a row of cars, 20 a drive in much traffic, and on the motorway 21 a drive on to it, 22 off it, 23 past a truck, 24 over to the left lane with a fast car behind, 25 with somebody on the slip road. The numbers follow the IDs in the release, so another kind of drive can move them.

## The pictures of the situations

S34, S53 and S44 show a situation as a small world: a round piece of its place on a bowl of stone (D-224). The app has one for each situation of car B, in `apps/learner/assets/situations`. The development build of the app takes them in the real 3D world (`world/island.ts`), in daylight and dry weather with everyone at the line: it cuts the piece out, gives it a small garden of its own (`world/island-garden.ts`), makes the vehicles and the sign of the learner's road larger, draws the learner's way in blue, and gives back a picture that one sees through round the world. No release has this code. In a drive through a roundabout the learner's car has come to the line, and the others drive. Where somebody walks over the learner's road, the piece lies round their crossing instead, in the second in which the car stands and lets them pass. Every picture of a road would show the same road, so there each is taken in the second that says what its drive is about, such as between the two lanes (`tools/pictures/moments.ts`). `situationPictures.ts` lists them. A situation without a picture, as those of the test package, shows the lines of its roads on a round ground.

The situation that stands for an exercise (`face.ts`) has a larger picture too, in `apps/learner/assets/worlds`, because its world fills the page of S34. `worldPictures.ts` lists those. The small world on the sign of Simulator on Home is a third kind, `assets/signpost/things/sim.webp`: a bit of a road with a large car (`onSign` in `tools/pictures/situations.ts`).

After a situation has changed or come, run `node tools/content/dev-release.ts` and then `pnpm world:pictures`, while the app's development server runs. It takes only the pictures that are missing or that show an older scene, and a test fails until it has. **After a change of the 3D world, run `pnpm world:pictures --all`**, because no test can see that a tree looks different. Look at the pictures before you commit them.

## How it stays fast

A picture has to take at most 17 ms on the phone (SYS-195). This is what we have learnt:

- **Few drawings.** Everything of one material is one drawing. Each point knows its colour, how it shines and how much light reaches it, so a whole vehicle is one drawing and all fences are one. A scene takes about 40 drawings from above and 70 from the seat.
- **Shapes of their own for the shadow and for far away.** What throws a shadow lies in a layer of its own (`shadowLayer`) and is simple. A vehicle some way off has a simpler model.
- **The shadow is drawn only when someone has moved**, and the mirror at half the pace.
- **Each kind of place is built once.** From one situation to the next only the paint and the signs change, and the gardens turn. A new drive in the same place changes nothing but those who drive. A motorway and a country road are each one long road with a stretch for each situation, so nothing at all is built between two of them.
- **Never one material for a `Mesh` and an `InstancedMesh`.** three then looks up its program in every picture. The same goes for the material of the shadow: use `customDepthMaterial`.
- **The first picture comes first.** The scene shows as soon as the view that the learner sees is drawn. What one sees only from the two others is made in short turns after that, and each view is drawn once unseen, so that no picture waits for the graphics chip in the middle of a drive.
- **Few materials.** Each one is a program that the phone has to translate before the first picture, and that takes most of the time until the scene stands there. The scene needs 22, and 14 of them for its first picture. Before you make a new material, see if `solid.ts` or `surfaces.ts` can draw it. The phone translates them while the place is built (`samples.ts`).
- **A point asks only the lamps that reach it** (`lamps.ts`), and what stands behind something else is not lit at all. So the night costs little more than the day.
- **The picture gets fewer points before it gets slow** (`pace.ts`). It is the last way out, because the PO wants sharp pictures.
- **Texts are HTML over the picture**, so they are always sharp.

## What has to hold

- **It works without a network.** In a release the page is served from `file://`, so files are read as `world/files.ts` does it, and nothing comes from the internet.
- **The engine decides.** The world never works out who drives first, where somebody is, or what the teacher says.
- **Everything moves as smoothly as in a game**, as the PO wants it. The camera sets off gently, lands gently and keeps its speed when the learner chooses another view on the way. Every movement goes by the clock and is worked out exactly (`springs.ts`), so it is the same however unevenly the pictures come. Where the scene has to jump, the pictures melt into each other. A wrong order slows down before two almost touch, and never stops dead (SWR-APP-482).
- **The approved look is the least.** A change that one can see is shown to the PO as pictures before and after, and the PO says yes before it is merged. The PO wants sharp pictures, a smooth flow and no lag, round and lifelike vehicles, people and trees, and clear signs for everyone.
- **Models and textures are our own.** A downloaded or bought one needs the PO's yes and a licence in the [tools landscape](../../../../docs/decisions/tools-landscape.md). There are no real brands and no real people.
- **Reduced motion gives still pictures** (`still`), and the labels never cover each other or the buttons (`bar`).
- **The test of the PO's phone decides**, not the computer.

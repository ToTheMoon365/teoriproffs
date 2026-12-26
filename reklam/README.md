# The promo film of the simulator

A vertical film of 46 seconds for the simulator of Teoriproffs: 1080 × 1920, 60 pictures a second, with its own music. Every picture comes from the app's own 3D world, which the film studio in this folder opens in headless Chrome and drives by its own clock. Nothing in the app is changed for it. The music and all the sounds are worked out by `music.mjs`, so nothing in the film is bought or borrowed.

The finished film and the page that shows it are in [page/](page/). The folder is called `reklam` because the Product Owner named it so; it is Swedish for advertising.

## Before anyone uses the film

The film shows more than the app has. The crossing, the light and the weather, the three views and the reasons are in the app. These are not:

- The roundabout. It is being built in WP-103 and WP-183.
- The country road, the motorway and the street with stone houses.
- The moose, the lake, the field of flowers and the northern lights.

An advertisement must not promise what a buyer does not get. So before the film is shown to customers, either the app has these places, or the film is cut to what the app has.

## What happens in it

| Seconds | Picture | Words | Music |
|---|---|---|---|
| 0 to 6 | From the seat: a truck from the right, and the brakes too late. Time stands still, and goes backwards | Ingen skylt. Vem ska vänta? Tur att det är en simulator. En gång till. | The car, the horn, then all of it backwards |
| 6 to 10 | From above: a finger taps the order, and Kör | Vem kör först? | The question, and a build |
| 10 to 16.5 | The car drives off, and the camera goes round it through the town | Rätt! Häng med. I stan, i sol. | The tune: F G Am C |
| 16.5 to 24 | Up over the street, over the roundabout, and down behind the car | I rondellen, i regn. Se det uppifrån. Bakifrån. | F G, then the calm |
| 24 to 27.3 | In through the rear window. A truck comes out of the fog, and a moose stands by the road | Från förarplatsen. På landsvägen, i dimma. | Far away, as from inside the car |
| 27.3 to 30 | Out through the windscreen, over the flowers, against the sun | På landsvägen, i låg sol. | It opens, and builds again |
| 30 to 38 | Down the ramp and onto the motorway. A truck is overtaken under the northern lights | På motorvägen, i mörker. I snö. Förstå trafiken med egna ögon. | The same tune, larger |
| 38 to 42 | The motorway shrinks into a phone, which shows the crossing with its reasons | Du ser varför. Direkt i mobilen. | F G |
| 42 to 46 | The logo is painted | Appen som hjälper dig att klara kunskapsprovet. Kommer snart. | Home to C |

From second 6 to second 38 it is one take without a cut.

## How to make it

The film needs what the app needs (see the [README of the repository](../README.md)), and also Chrome and ffmpeg: `brew install ffmpeg` on a Mac, or `winget install Gyan.FFmpeg.Essentials` on Windows. The variable `FFMPEG` names another one.

Start the app's development server and leave it running:

```sh
pnpm demo
```

Then, in another terminal:

| Command | Does |
|---|---|
| `node reklam/film.mjs` | Films all of it, makes the music and joins them into `reklam/out/simulator.mp4` |
| `node reklam/film.mjs look tour 12,14.5,26.3` | Takes pictures at these times and puts them on one sheet, `reklam/out/look.png` |
| `node reklam/film.mjs flow tour 10-38` | Makes a small quick film of a stretch and lays it out, ten pictures a second, in `reklam/out/flow.png` |
| `node reklam/film.mjs part tour:14-18` | Films one part again, and joins it with the rest |
| `node reklam/film.mjs join` | Makes only the music, and joins |
| `node reklam/film.mjs page` | Makes the smaller copy for the page, and its cover |
| `node reklam/hear.mjs` | Measures the sound of each part, for someone who cannot hear it |

All of the film takes about two minutes on a computer with a fast graphics card (an RTX 3080) that does nothing else, and longer when it is busy. Look first with `look` and `flow`, which take some seconds, and film last. Do not change a file under `apps/learner` while it films, because the development server loads it at once.

Git ignores `reklam/out`. The film in `page/` is about 22 MB, and each new version of it stays in the history of the repository for good. So replace it only when the Product Owner has approved a new film.

## Where things are

| File | What |
|---|---|
| `film.mjs` | The commands above, and the list of the parts |
| `render.mjs` | Opens the app's world in Chrome, gives it the files below, and takes the pictures |
| `studio.js` | The studio inside the page: the clock, the lens, the words, and how each picture is the mean of several moments, which gives blur, depth and smooth edges |
| `shots.mjs` | The shots `hook`, `tour` and `phone`: what is seen when, the words, the finger and the phone |
| `journey-world.js` | The long world of the tour: the line of the road, the land, the town, the roundabout, the forest, the lake, the motorway and the signs |
| `journey.js` | The drive: the speed, the lane, everyone else, the light and the weather, the sky, the lamps and the camera |
| `roundabout.js` | The roundabout of the engine, from the branch of WP-103. Take it from `packages/simulator` when that is merged |
| `music.mjs` | The music and the sounds, 120 beats a minute, so a bar is two seconds |
| `moose/` | The moose, and the script that built it with the kit of the mockups |
| `page/` | The page with the film |

The studio reaches into the app's world: `Stage`, `Camera`, `Melt`, `Town`, `Greenery`, `Vehicle` and others in `apps/learner/src/simulator/world`. When one of them changes its name or its form, the studio stops with an error that names what it did not find. The film was made with the world of WP-178.

## How to change it

Everything in the tour goes by the time of the film alone, so any part of it can be filmed by itself, and the joins are not seen. Lists of times and values hold most of it:

- **The words:** `said` near the top of `shots.mjs`. `[sun:sol.]` gives a word its colour, and `_` keeps two words together.
- **The camera:** `eyes`, `goals` and `fields` in `journey.js`. The places are metres ahead of the car, to its left and up. `polar` gives an angle round the car, a distance and a height.
- **The speed and the lane:** `speedAt` and `lane` in `journey.js`. The world goes at 1.6 times its own pace (`PACE`), and the speedometer shows the speed of the world, so the car keeps the limits.
- **The weather and the light:** `skyKeys`, `rainAt`, `wetAt`, `fallsAt`, `snowAt` and `northern` in `journey.js`, and the skies themselves in `skiesOf`.
- **The others on the road:** `J.cast` in `journey.js`.
- **The road and the land:** `bendAt`, `high` and the functions after them in `journey-world.js`. `s` is how far along the road a place is, and `d` how far to the left of its middle.
- **The music:** `groove` plays a bar and `sing` the tune. Move a bar when a cut moves, so that the pictures land on the beat.

## Ideas for later

- The film in the other languages of the app: English, Arabic (from right to left) and Somali. Only the words, the page and the sign over the motorway are Swedish.
- A cut of 15 seconds and one of 6, and the film in the formats 1:1 and 16:9.
- A film for each new kind of place, when the simulator gets it.
- The world of the tour as a first draft of the roundabout in the app (WP-183), and of country roads and motorways.

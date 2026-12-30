# The roads for a practice drive

The phone finds out by itself what a practice drive held: the roundabouts, the crossroads and who gives way there, the lights, the crossings, the car parks and the speeds (EP-024). For that it needs the roads of the area as a file, and it keeps the route to itself. These tools make the file, and a drive that nobody made to try it on. The analysis itself is in [packages/simulator/src/route](../../packages/simulator/README.md#a-recorded-drive).

| File | What it does |
|---|---|
| `pack.ts` | `packOf(map, area, { keeps, isTown })` turns the open map of an area into the file for the phone |
| `area.ts` | Makes the map of a whole area, with which a development build reads real drives |
| `official.ts` | Puts the main roads and the signs of Trafikverket's register into the open map of an area, before the two above read it |
| `picture.ts` | Reads the pictures of that register |
| `rings.ts` | Puts into the open map how many lanes a roundabout has, where the map does not say it |
| `signs.ts` | Gathers where the signs beside the roads of an area stand, from what photographs show |
| `land.ts` | `landOf({ houses, trees, green })` turns the houses, the trees and the green land of the open map into what the film of a drive shows around the streets |
| `town.ts` | `townOf(map)` says where a town is, from the houses of the open map. Sweden's open map has no borders of the built-up areas |
| `drive.ts` | `driven(roads, stops, …)` drives through real streets as a learner does, with the mistakes that one asks for, and says what a phone would say of it, some metres wrong |
| `receive.ts` | Takes the drives that a tester sends from the phone to this computer over the home network |
| `look.ts` | Tells what the app finds on such a drive, place by place and lane by lane, to hold each sign against its street |
| `example.ts` | Makes the example that the app shows before the first drive, `apps/learner/src/driving/route/example.json` |
| `roads.test.ts` | Tests the file, and that at least 97 of 100 places of 16 made-up rounds are found |
| `rings.test.ts` | Tests what the tool says of the lanes of a roundabout, and that it says nothing where it is not sure |
| `signs.test.ts` | Tests that each sign is there once, as somebody last saw it |
| `land.test.ts` | Tests what stands around the roads, and that the phone finds what is near a drive |

## The map

The map is OpenStreetMap under the [ODbL](https://opendatacommons.org/licenses/odbl/), so every map that the app draws from it says "© OpenStreetMap contributors". The [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) gives the area of the example, which costs nothing. The example needs four files: the roads from this query, and the houses, the trees and the green land from the queries of [a whole area](#the-map-of-a-whole-area) below. Save the answers outside the repository, put [the register](#the-signs-come-from-trafikverket) and [the lanes of the roundabouts](#the-lanes-of-a-roundabout) into the roads, and make the example with them. Without the register the example loses its built-up areas and most of its main roads:

```sh
node tools/roads/official.ts <roads.json> <roads-nvdb.json> <a folder for the pictures>
node tools/roads/rings.ts <roads-nvdb.json> <roads-rings.json> [<said.json>]
pnpm roads:example <roads-rings.json> <houses.json> <trees.json> <green.json>
pnpm exec prettier --write apps/learner/src/driving/route/example.json
```

```text
[out:json][timeout:90];
(
  way(57.6300,11.8950,57.6780,11.9750)["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|service)$"];
)->.r;
.r out body qt;
node(w.r); out body qt;
// The cycle ways, which say where one crosses a road.
(way(57.6300,11.8950,57.6780,11.9750)["highway"="cycleway"];way(57.6300,11.8950,57.6780,11.9750)["highway"~"^(path|footway)$"]["bicycle"="designated"];); out body qt;
way(57.6300,11.8950,57.6780,11.9750)["amenity"="parking"]; out tags center qt;
```

## The map of a whole area

A real drive needs the map of the whole area around it. The files go to `apps/learner/src/driving/route/areas/`, which git ignores, and Metro takes them into the app:

```sh
pnpm roads:area <the area's name> <roads.json> <houses.json> <trees.json> <green.json>
```

It makes `<area>.json` with the roads, and `<area>-land.bin` with what the film of a drive shows around them. [Where a sign stands](#where-a-sign-stands) comes after it, as `<area>-signs.json`. The film reads the second file itself, and only when somebody opens it. Without the trees and the green land the tool makes only the roads, and the film then shows the streets alone.

A road without a name is called by the number on its signs, such as E4 and väg 40 (`names.ts`). A number that only the authority uses, such as F 846, stands on no sign, so the app does not say it.

Four queries give the four files. The numbers are the south, the west, the north and the east of the area, here those of the example. An area of 60 by 60 kilometres is about 70 MB from the Overpass API and 3 MB for the phone. The houses only say where a town is, so the tool works without them, and then no road has a town around it.

```text
[out:json][timeout:170][maxsize:900000000][bbox:57.6300,11.8950,57.6780,11.9750];
way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|service)$"]->.r;
.r out body qt;
node(w.r); out body qt;
// The cycle ways, which say where one crosses a road.
(way["highway"="cycleway"];way["highway"~"^(path|footway)$"]["bicycle"="designated"];); out body qt;
way["amenity"="parking"]; out tags center qt;
node["highway"="speed_camera"]; out body qt;
```

```text
[out:json][timeout:170][maxsize:900000000][bbox:57.6300,11.8950,57.6780,11.9750];
way["building"]->.b;
.b out body qt;
node(w.b); out skel qt;
```

```text
[out:json][timeout:170][bbox:57.6300,11.8950,57.6780,11.9750];
node["natural"="tree"]; out skel qt;
```

```text
[out:json][timeout:170][maxsize:900000000][bbox:57.6300,11.8950,57.6780,11.9750];
(
  way["natural"~"^(wood|water|scrub|heath|bare_rock)$"];
  way["landuse"~"^(forest|grass|meadow|recreation_ground|cemetery|allotments)$"];
  way["leisure"~"^(park|pitch|garden|golf_course)$"];
  way["amenity"="parking"];
  relation["natural"~"^(wood|water|scrub)$"];
  relation["landuse"~"^(forest|grass|meadow)$"];
  relation["leisure"="park"];
);
out geom qt;
```

## The signs come from Trafikverket

Trafikverket's register of the roads (NVDB) is the source of truth for the signs and the rules of a road (D-239). The open map lacks most main roads, for example. So put the register into the open map first, then [the lanes of the roundabouts](#the-lanes-of-a-roundabout), and make the files for the phone from what comes out:

```sh
node tools/roads/official.ts <roads.json> <roads-nvdb.json> <a folder for the pictures>
node tools/roads/rings.ts <roads-nvdb.json> <roads-rings.json> [<said.json>]
```

The [open map service](https://nvdbpakarta.trafikverket.se/) of the register answers without an account and without a fee, and its data is CC0. The tool asks it for pictures of a whole area (WMS 1.1.1, `GetMap`), which takes a few hundred questions for 80 by 80 kilometres, and keeps them in the folder, so that the next run asks for nothing:

| Service, under `https://geo-netinfo.trafikverket.se/MapService/wms.axd/` | Layers |
|---|---|
| `NetInfoRoad_1_3` | `Huvudled`, `Stopplikt` and `Vajningsplikt`, which the tool reads. Not read yet: `AntalKorfalt2`, the lanes, `ForbudMotOmkorning`, `Kollektivkorfalt` and `Cykelgata` |
| `NetInfo_1_10` | Not read yet: `Vagbredd`, `Cirkulationsplats`, `Hastighetsgrans`, `Motorvag`, `Motortrafikled`, `PlankorsningVagJarnvag`, `Farthinder`, `TattbebyggtOmrade`, `GangfartsOmrade`, `Gagata`, `ATK_Matplats`, `ForbudMotTrafik`, `ForbjudenFardriktning`, `Svangmojlighet`, `GCMpassage` and more |

`GetFeatureInfo` on a point with a colour gives the line or the sign itself with the day from which it holds. No layer says where the sign of a rule stands.

A wrong sign teaches a wrong rule, so the tool leaves out what it is not sure of. A sign gets a place only where it is clear which road it is on, that one may drive there to the crossing, and that this road can be the one that gives way: not a main road before a road that is none, and not the road that goes on where another ends. A road is outside a built-up area only where every road of the area is at least 40 metres away. In the region of the pilot, 254 of 266 signs agreed with what people had drawn at the same place in the open map, road and kind, and the tool left out 137 of 891. The register does not hold every sign of a municipality either, so no page may say that a road lacks a sign.

## Where a sign stands

The register says where a rule holds, and not where its sign stands. A main road begins on a map where two lines meet, often in a roundabout, while its sign stands on the road after it. So the app asks photographs (D-244). [Mapillary](https://www.mapillary.com/) has millions of them, which people took as they drove, and has found the signs on them: the kind, the place, the way that the sign faces and when somebody last saw it.

```sh
node tools/roads/signs.ts <the area's file, without its ending> <a folder that keeps the answers>
```

It writes `<area>-signs.json` beside the map of the area. The tool wants a key of an app at Mapillary, which costs nothing. It reads it from `MAPILLARY_TOKEN` or from `~/.config/teoriproffs/mapillary`, and never writes it anywhere. The [terms](https://www.mapillary.com/terms) want the logo of Mapillary with a link to its home page wherever its data shows, so the map of a drive has both.

- **It is a witness and no register.** Nobody drives with a camera everywhere, so a sign that is on no photograph may still stand there.
- **A photograph gets old.** Where it says another limit than the map, or a main road where the map has none, the map is right. The app takes the newest of two photographs of one post.
- **Some kinds are wrong in Sweden.** We looked at some of each kind on the photographs. Those that Mapillary calls `limited-access-road`, `living-street`, `end-of-living-street`, `one-way-straight`, `camera--g2` and `advisory-maximum-speed-limit` were other signs, so the tool leaves them out.

Where nobody has photographed a sign, the engine shows one only where the rules want it and where the photographs of the region say that it usually stands there (`packages/simulator/src/route/roadSigns.ts`). The rules let a sign that is said again after a crossroads stand at most 40 metres after it in a built-up area and 100 metres outside (TSFS 2019:74, chapter 1, section 18). This is what the photographs of the region since 2015 show, in metres after the place:

| Place | Sign | Photographed | One in ten before | Half before | Nine in ten before |
|---|---|---|---|---|---|
| Out of a roundabout | Limit | 12 of 17, 71 % | 11 | 33 | 55 |
| Out of a roundabout | Main road | 21 of 26, 81 % | 16 | 46 | 83 |
| Along the road, where it changes | Limit | 75 of 95, 79 % | -25 | 0 | 28 |
| Along the road, where it changes | Main road | 10 of 19, 53 % | 0 | 32 | 94 |
| Straight on over a crossroads | Another limit | 15 of 35, 43 % | 0 | 61 | 102 |
| Straight on over a crossroads | A main road that goes on | 328 of 445, 74 % | 6 | 46 | 148 |
| Straight on over a crossroads | A main road that begins | 28 of 34, 82 % | 16 | 50 | 140 |
| After a turn at a crossroads | Another limit | 63 of 119, 53 % | 11 | 45 | 111 |
| After a turn at a crossroads | A main road that begins | 257 of 329, 78 % | 5 | 41 | 140 |
| Where a slip road on to a motorway begins | Motorway | 17 of 35, 49 % | -1 | 18 | 57 |
| Where a motorway or its slip road ends | End of the motorway | 25 of 45, 56 % | -249 | -72 | -22 |
| The border of a built-up area | Built-up area, and its end | 9 of 108, 8 % | – | – | – |

So a limit after a crossroads and the signs of a built-up area show only where somebody photographed them. The others stand 40 metres after the place, and along the road where the map lets the rule begin.

Signs of one place share a post. On 36 photographed posts the order from the top was a warning, the limit, what else is forbidden, what is ordered, the signs of the road, and the sign of a main road lowest. The limit was over the main road on all seven posts with both. At most three signs belong in one set (TSFS 2019:74, advice to chapter 1, section 3 of vägmärkesförordningen).

## Who gives way where a road comes in beside a main road

Whoever comes in on a main road gives way, but not where they come in without changing lanes (trafikförordningen, chapter 3, section 21). Where a slip road gets a lane of its own, nobody gives way, and no map says that in one word. So the engine looks for it in this order (`packages/simulator/src/route/places.ts`):

1. A sign of giving way in the register or on the open map settles it.
2. Without a sign the lanes settle it, but only outside towns and from 60 km/h: the main road has as many lanes after the place as the two roads had before it. For that the file of an area also says which roads have one lane for each way by the map, and not only which ones have more. Many a road has neither, and then nobody knows.
3. Otherwise the app asks the two who were there, once.

The open map has 2,264 places in Sweden where a slip road that is not one of a motorway comes in beside another road (2026-12-30). This is how many of them have a sign of giving way on the map:

| The lanes of the road | Places | With a sign |
|---|---|---|
| One more after the slip road, from 60 km/h | 835 | 4 % |
| One more after it, up to 50 km/h | 94 | 21 % |
| As many before and after | 893 | 47 % |
| The map does not say | 412 | 26 % |

In a town the new lane is often one for a turn, and the slip road has a sign. Nobody draws every sign either, so the true shares are higher. That is why the rule in the app says "utan väjningsskylt", also where the lanes settle it.

## The lanes, and how a change of lanes is found

The file of an area also has the lanes of each road that has more than one for a way, from the tags `lanes`, `turn:lanes` and `placement` of the open map (`lanes.ts`). In the region of the pilot the map knows them on every motorway and on every road with a roadway for each way.

A phone is as wrong as a lane is wide. So the engine weaves the places of the phone and what its gyroscope felt into one path, and tells a change of lanes only where the story of the path without it is much worse (`packages/simulator/src/route/changes.ts`). It says nothing near a place where the road gets more lanes or fewer, or in a sharp bend.

What the gyroscope felt counts only when it agrees with the road on the map or with the headings of the places. It takes both, because the line of a road is rough, and in a town the headings of a phone are some degrees wrong. A place that lies more than 16 metres from the line of its road has gone astray, as under a bridge, and says nothing of the car. There the engine follows what the gyroscope felt.

A drive without the gyroscope, or with a phone that lay loosely, still has the headings of its places. A good receiver knows them well enough at speed. A poor one lets them go wrong together with its places, and then the path sways where the car keeps its lane. So the engine measures that sway, and says nothing when it is more than 0.4 metres in five seconds.

The numbers in it were fitted to real drives in open data, and then tried on others. Nothing of that data is in the repository or in the app:

| Data | Licence | What it gives |
|---|---|---|
| [comma2k19](https://github.com/commaai/comma2k19), two cars on a motorway in California | MIT | The gyroscope of a phone, a good receiver, the poor one of the phone, and the true path |
| [Lane changes on Dutch motorways](https://doi.org/10.4121/19170302.v2), two phones in one car | CC0 | How wrong two phones from 2018 are, and 215 changes timed by hand from a film |

| Phone | Found | Wrong |
|---|---|---|
| A good receiver, on the car that the numbers were fitted to | 19 of 21 | 1 of 20 |
| The same, on the car that they had never seen | 11 of 16 | 0 of 11 |
| A good receiver whose headings are 4 degrees wrong, as in a town, on both cars | 30 of 37 | 1 of 31 |
| With half of the error of the phones from 2018, on both cars, each drive twice | 56 of 74 | 6 of 62 |

So it misses one in five with a good receiver. Three of those seven were two lanes at once, on a road with four lanes or more. No open data has a Swedish road, or [a roundabout with two lanes](#which-lane-they-took).

By the headings alone:

| Phone | Found | Wrong |
|---|---|---|
| A good receiver, both cars | 23 of 91 | 0 of 23 |
| The two phones from 2018, with headings made from their places | 31 of 428 | 2 of 33 |
| The poor receiver of the phone | 0 of 90 | 0 of 0 |

These count every change of the drives, also where no path can be judged. Of those on roads that can be judged it finds about half with a good receiver.

### How the phone sums up its turns

The app keeps one number five times a second, how far the car turned (`apps/learner/src/driving/record/turns.ts`). That code itself was tried on the gyroscope and the places of the phone in those two cars, with the phone turned any way, one place a second, and the places up to two seconds late: 30 of 37 found, and 1 of 31 wrong.

A holder shakes the phone some tens of times a second. A phone that is asked seldom hears a slow turn in that shaking, so it has to be asked often. With a shaking of 0.1 radians a second at 13, 26, 47 and 84 times a second:

| Asked every | Found | Wrong | Silent about |
|---|---|---|---|
| 20 ms | 0 of 2 | 0 of 0 | 35 |
| 10 ms | 21 of 27 | 0 of 21 | 10 |
| 5 ms | 26 of 33 | 1 of 27 | 4 |
| 2 ms | 26 of 33 | 1 of 27 | 4 |

So the app asks every 2 ms, and takes what the phone gives.

## The lane beside a fast road

Whoever joins a motorway goes over once from the lane beside it, and whoever leaves one drives into such a lane. So here the engine knows that it happened, and asks only where (`packages/simulator/src/route/slipLanes.ts`). It weighs every way to have gone over by the path of the car. When those that fit do not agree to within some 20 metres, the car of the film goes over where a calm driver does, and the engine says that it guesses.

The open map does not always have that lane. In Sweden, on roads with a roadway for each way and a limit from 70 km/h (2026-12-30):

| Slip road | Places | The road has a lane more beside it | As many lanes as before |
|---|---|---|---|
| On to the road | 2,528 | 1,595, 63 % | 847, 34 % |
| Off the road | 3,003 | 1,051, 35 % | 1,860, 62 % |

Half of those lanes are shorter than 96 metres on the way on and 92 metres on the way off, and nine of ten are shorter than 300 metres. Where the map has no such lane, the path of the car shows it, because the car had a road under it.

## The lanes of a roundabout

Whoever comes to a roundabout with two lanes has to choose one in good time. The open map has 4,153 roundabouts in Sweden (2026-12-30), and it does not say how many lanes most of them have. So `rings.ts` looks for it in this order, piece by piece of the way around:

1. Somebody who was there. A file outside the repository can have the lanes of a piece by its number in the open map, such as `{"4711": 2}`.
2. The open map itself.
3. The other pieces of the same roundabout, when all of them that are known say the same.
4. The streets, for a roundabout whose line has a radius from 20 metres: it has two lanes when a street with two leads in and another one with two leads out.

What is left stays without lanes. There the phone guesses, and says that it does: two lanes when a street with two leads in, and else one (`packages/simulator/src/route/places.ts`). The two in the car answer with one press, and their word holds each time they drive there.

How often that is right was measured in all of Sweden, where the open map has the lanes itself:

| What tells | Right |
|---|---|
| All the other pieces, when they agree | 4,753 of 4,785 pieces, 99 % |
| The streets of a large one | 292 of 301 roundabouts, 97 % |
| The guess of two lanes | 560 of 648 roundabouts, 86 % |
| The guess of one lane | 921 of 1,127 roundabouts, 82 % |

In the region of the pilot the open map knew 175 pieces of 316, and the streets told 5 more. For 28 of the 51 roundabouts that lacked their lanes, one could count them on photographs of [Mapillary](#where-a-sign-stands), and their pieces went into the file of point 1. Two more were on photographs where one could not count them, and nobody had photographed the other 21.

Eight of the 90 roundabouts there have two lanes only on a part of the way around, up to a road where the outer lane leads out. Whoever drives past that road is in the inner lane, so there the map tells which lane it was.

A lane on the way in that only turns right seems to say that the roundabout has one lane less. All of Sweden says that it does not help: with such lanes left out, the guess is right for 83.3 per cent of the roundabouts, and with them for 83.4. This is how often the piece after a way in has two lanes or more:

| The way in | Two lanes or more |
|---|---|
| One lane | 954 of 3,718, 26 % |
| Two lanes, none of them only for a turn to the right | 159 of 181, 88 % |
| Two lanes, one of them only for a turn to the right | 62 of 88, 70 % |
| Two lanes without arrows on the map | 1,038 of 1,132, 92 % |

Trafikverket's register does not help. It has the lanes (`AntalKorfalt2`) of few roundabouts. It knows how wide many of them are (`Vagbredd`), but a random 200 of all of Sweden showed that this says too little: of the pieces that are 7 to 8 metres wide about half have one lane and half have two, and even the narrow and the wide ones were right for only 287 of 347 pieces.

### Which lane they took

A lane in a roundabout is about as wide as a phone is wrong, and one is there only for some seconds. But the speeds and the turns of the car give its path as one stiff shape, right to within some decimetres. The engine lays that shape on the places of the phone and on the lines of the map at the same time, from 95 metres before the roundabout to 60 metres after it (`packages/simulator/src/route/ringLanes.ts`). Then it sees how far beside the lines the path lies well before the roundabout, just before it, in it and after it.

Those four numbers are held against every way to go through: from which lane, in which one around, and out in which one. Each way also counts by how many people drive like that. Most who turn left come in the left lane and take the inner one. Nobody has counted that in Sweden, so these shares are a traffic teacher's.

When one of the two lanes is at least 90 per cent likely, the app says that the phone saw it. Otherwise it takes the likelier one, and says that it guesses. Over 400 made-up drives with the errors of a phone, and with drivers who choose their lane as most people do, that gave:

| | Drives | Right |
|---|---|---|
| The phone saw it | 358 | 99 % |
| The app guesses | 42 | 83 % |

With drivers who choose their lane by chance, which nobody does, the phone saw it in 298 of 400, and that was right in 89 per cent. All but one of its mistakes were turns to the right, where the two lanes lie side by side for a quarter of the way around only.

Real drives are harder. The map draws a roundabout as a rough circle, and whoever drives straight through often cuts across both lanes. So there the engine seldom settles it, and the two in the car can say which lane they took.

## A real drive never comes here

Where somebody drove, and how fast, is personal, and a speed over the limit at a place can be data about an offence. So no real drive is in the repository, in a test or in an issue, and none goes to a map service. Ask the Overpass API for a whole area, and never for the places of a drive.

A tester can send one drive at a time to the computer that the app comes from, with the button at the foot of the drive, "Skicka till datorn". Only a development build has it. Start the computer's side first, with a folder outside the repository:

```sh
node tools/roads/receive.ts <folder>
node tools/roads/look.ts apps/learner/src/driving/route/areas/<area>.json <folder>/<drive>.json
```

The second command says what they met and where they changed lanes, at which time and on which street, with whether the street is a main road and lies in a built-up area.

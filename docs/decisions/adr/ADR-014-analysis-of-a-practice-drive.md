---
id: ADR-014
title: Analysis of a practice drive
status: accepted; decision 5 amended by D-240, decision 2 by D-244
date: 2026-12-29
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-039, D-113, D-149, D-182, D-230, D-238 to D-240, D-244, ADR-001, ADR-002, ADR-013
traces to: SYS-295, SYS-298, SYS-301, SYS-302, SYS-305, SYS-311, SYS-314, SYS-315, SYS-317 to SYS-319
---

# ADR-014 Analysis of a practice drive

## Context

- **The app records a drive and says what it held** (D-149, D-238): the roundabouts, the crossroads with their signs, the lights, the speed beside the limit, and what to practise. For that it has to lay the places of the phone over a map that knows the rules of the roads.
- **Where somebody drives is personal.** A speed over the limit at a place can be data about an offence, and a learner may be 16 years old. The PO's decision is that a drive never leaves the phone (D-149).
- **The signs come from Trafikverket's register** (D-239), and what it lacks from the open map.
- **It runs on a phone, in Expo Go and offline** (ADR-002, D-113), and it costs nothing to run without the PO's approval (D-039).

### What we measured

| What | Result |
|---|---|
| Places found with a phone that is 5 metres wrong, on made-up rounds over real streets | More than 97 of 100 with the right rule, exit and turn, and fewer than 3 for every 100 that were not there (TC-APP-452) |
| Changes of lanes on 40 made-up drives, each with a phone that is some metres wrong | More than 9 of 10 found, and none told of that was none (TC-APP-457) |
| Changes of lanes on real drives in open data, with a good receiver | 30 of 37 found, and 1 of the 31 told of was none ([tools/roads](../../../tools/roads/README.md)) |
| A made-up drive of 79 km in 48 minutes, in the app's JavaScript in the emulator on the Mac | The roads are read in 0.5 s, the way is followed in 0.5 s, and the drive is judged in 0.4 s |
| The map of an area of 60 by 60 km | 2.8 MB with the roads for the analysis, 10.6 MB with the drawn map, and 4.9 MB with the houses, the trees and the green land |
| The example, in a development build | 0.2 MB with the roads and the drive, 2.6 MB with the drawn map, and 0.5 MB for what draws it |

A phone is slower than the emulator, so the times are measured again on a real drive (WP-247).

## Decision

1. **The phone does all the work.** The engine in `packages/simulator/src/route` is TypeScript without a user interface, as the rest of the simulator (ADR-013). It gets the places of the phone and the map of the area, and gives the way, the places on it, what went well and what to practise. The tests run the same code.
2. **The map comes with the app as files.** `tools/roads` makes them on a developer's computer, for a whole area at a time: the register of the road authority first, and OpenStreetMap for what it lacks. Photographs from Mapillary say where a sign stands, in a file of their own (D-244). Nobody is asked about the places of a drive, so nobody can learn them. A sign that is not clear is left out, and the app asks those in the car.
3. **The way is found with a hidden Markov model**, as Newson and Krumm described it in 2009. For each place it weighs how far it is from each road near it, and how well the way between two places on the roads fits the distance between them. A phone that is some metres wrong then does not jump to the street beside.
4. **The map is drawn by MapLibre GL JS** from our own tiles in our own style, in the web view that draws the simulator (ADR-013). three draws the car on it. Where a phone cannot draw it, the app draws a simple map itself.
5. **The app records only while it is open on the screen.** It asks for the place once a second with `expo-location`, and keeps the screen on and dark. With `expo-sensors` it feels how the car turns, and keeps one number five times a second (D-240). A phone is as wrong as a lane is wide, so the places alone do not tell a change of lanes. It needs no permission for the place in the background, which is the most sensitive one that a phone has.
6. **The drives have a database of their own on the phone.** Nothing of it is in the store that the sync reads (ADR-001).
7. **A rule of the engine names its limits in one place**, with the reason for each number. When a rule changes, the app reads the drives again.

## Consequences

- **No cost for each drive**, no service, no key and no personal data at anybody else.
- **It works without a connection**, also in a forest.
- **An area has to be made before somebody drives there.** Outside the areas the app shows the way and judges nothing (SWR-APP-583). More areas make the app larger, so a release may have to download them, signed as the content is (WP-247).
- **The map gets old.** Its day is in the file. A new one is made with the tools, and then the app reads the drives again.
- **A call or a locked screen leaves a gap** in the way, because the recording stands still when the app is not on the screen. The way then has two parts, and the app guesses nothing in between.
- **We own the engine** and the style of the map.
- **`expo-location` brings a library of Google** whose licence the PO has not decided on (D-182). Until then no release has the door (SWR-APP-591).
- **Five new dependencies in the app:** `expo-location`, `expo-keep-awake`, `expo-sensors`, `maplibre-gl` and the types `@types/geojson`, and two for the tools: `@maplibre/geojson-vt` and `@maplibre/vt-pbf`. The [tools landscape](../tools-landscape.md) lists them with their licences.

## Alternatives considered

- **A service that lays a drive over its map,** such as Google's Roads API or Mapbox Map Matching. Each drive goes to a company, in pieces of up to 100 places, for a price, and it needs a connection.
- **A server of our own** with OSRM or Valhalla. They are open source and strong, but the drives would leave the phone, and the server costs money every month.
- **The analysis on our API.** It is the same code, but the drive would be with us. Nothing that the learner gets needs that.
- **The nearest road to each place.** It is the simplest way, and it is often the wrong road at a crossroads, beside a larger road and under a bridge.
- **MapLibre, Mapbox or Google Maps as a native part of the app.** They draw faster than a web view. MapLibre and Mapbox are not in Expo Go. Google Maps fetches its pictures for the place where one drives, needs a key and an account with billing, and does not let us draw our own map.
- **Tiles from the servers of OpenStreetMap.** Their rules forbid use offline, and they would see where one drives.
- **Recording in the background.** The phone could be locked, but the app would have to ask for the place all the time. That is more than the drive needs, and Google Play and Apple look at such apps one by one.
- **A camera that sees where the learner looks.** It is a decision of its own, and waits for the PO (D-238).

## Sources

- P. Newson and J. Krumm, "Hidden Markov Map Matching Through Noise and Sparseness", ACM SIGSPATIAL GIS 2009
- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/), and [MapLibre React Native with Expo](https://maplibre.org/maplibre-react-native/docs/setup/expo/), which says that it does not run in Expo Go. Read on 2026-12-29.
- [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/). Read on 2026-12-29.
- [Google's Roads API](https://developers.google.com/maps/documentation/roads/snap), with its 100 points for a request. Read on 2026-12-29.
- [OSRM](https://github.com/Project-OSRM/osrm-backend) and [Valhalla](https://github.com/valhalla/valhalla)
- [The tile usage policy of OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/), and the [Open Database License](https://opendatacommons.org/licenses/odbl/) of its data. Read on 2026-12-29.
- NVDB, Trafikverket's register: D-239 and [tools/roads/README.md](../../../tools/roads/README.md#the-signs-come-from-trafikverket)
- [The terms of Mapillary](https://www.mapillary.com/terms) and its [API](https://www.mapillary.com/developer/api-documentation): D-244 and [tools/roads/README.md](../../../tools/roads/README.md#where-a-sign-stands). Read on 2026-12-30.

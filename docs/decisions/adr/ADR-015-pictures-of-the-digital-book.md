---
id: ADR-015
title: Pictures of the digital book
status: accepted
date: 2026-12-29
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-037, D-039, D-152, D-176, D-181, D-230, D-241, ADR-002, ADR-011, ADR-013
traces to: SYS-043, SYS-208, SWR-CMS-101, SWR-CMS-102
---

# ADR-015 Pictures of the digital book

## Context

- **Every lesson needs pictures that teach.** A heading has one clear picture, and every question of a check has a picture of its own (D-241). The book has 60 moments, so it needs about 400 to 540 pictures.
- **They must be right.** A sign, a line on the road, a lamp on the dashboard and the place of a car follow a provision (D-230). A picture that is almost right teaches something wrong.
- **They must look like Sweden and like real life.** The PO wants realistic pictures with vehicles that one meets on Swedish roads. The PO turned down flat drawings and pictures from the simulator (D-241).
- **They cost nothing without the PO's approval** (D-039), and we must have the right to use everything in them.
- **They come with the app.** The lessons work offline, and an update over the air carries what changed (ADR-010, ADR-011).

## Decision

1. **A picture is a script.** Each scene is a short Python script that Blender runs without a window. It puts the road, the cars, the people, the signs and the light in their places, in metres. A mistake is mended in the script, and the picture is drawn again. Kits of our own make the roads, the towns, the forests, the inside of a car and the weather, so that a new scene is some ten lines.
2. **Measures come from the rules.** The widths of lanes, the lines and the places of signs are those of the regulations on signs and markings. Signs are Transportstyrelsen's own files (ADR-011), and the symbols of lamps are drawn after UN/ECE Regulation No 121.
3. **The models are free to use.** Surfaces, skies and some plants come from Poly Haven (CC0), the people from Microsoft's Rocketbox (MIT), and vehicles and trees from makers who share them under CC BY. A list holds the maker, the licence and the address of each one. We take off marks of the makers of the cars and give them Swedish number plates.
4. **Numbers are laid on after the drawing.** A scene says where each number stands in the world, and a second step lays the numbers over the finished picture in the app's typeface. A picture has no words, so that a translation needs no new picture.
5. **The app carries WebP.** Each picture is 1080 by 675 points and at most 130 kB. `apps/learner/assets/book/` holds them, and `bookPictures.ts` gives them the names that the block `scene` of a lesson uses. The content tests fail when a lesson names a picture that the app does not have, when a picture is too heavy, or when a text points at a number that its picture does not have.
6. **Every picture is looked at twice**: as a sketch, for what it teaches, and finished, as it stands in its lesson on a phone.

## Consequences

- The first chapter takes about 5 MB. The whole book will take 25 to 35 MB in the app. The pictures come to a device once, because an update carries only what changed.
- A picture takes 20 seconds as a sketch and one to two minutes in full quality on the Mac. A chapter is drawn in one to two hours, on one computer at no cost.
- The models and the surfaces are about 3 GB, so they stay outside the repository. The scripts and the list of the models come into it (`tools/pictures/book/`), so that the workshop can be built again.
- The makers under CC BY must be named in the app. The page with the open-source notices (S27) gets them before the pilot's release, and each licence is read again then.
- The simulator keeps its own look. The book and the simulator share the rules and the signs and nothing else.

## Alternatives considered

- **Pictures from the simulator's world** (ADR-013). They were free and at once right by the rules. The PO turned them down: the book is to look like real life.
- **Flat drawings in SVG** (ADR-011). Light and sharp, and used first. The PO found them too simple.
- **Pictures made by AI.** They can look real, but nothing holds a sign, a line or a lamp to its rule, and the same car does not come back in the next picture. Each one also costs money (D-039). WP-147 may still try them for the question bank.
- **Photographs.** A free photograph seldom shows just the situation, and never without somebody's number plate. A photographer costs money.
- **A game engine**, such as Unreal or Unity. They draw in real time, which a still picture does not need, and their scenes are made by hand in an editor and not in a text file that git can compare.

## Sources

- [Blender](https://www.blender.org/about/license/), GNU General Public License: what one makes with it is one's own.
- [Poly Haven: licence](https://polyhaven.com/license), CC0.
- [Microsoft Rocketbox avatars](https://github.com/microsoft/Microsoft-Rocketbox), MIT License.
- [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv)
- [WebP](https://developers.google.com/speed/webp)

# The promo films "Bli den andra"

Two vertical films that sell the app, 1080 × 1920 with 60 pictures a second, and the studio that makes them. Every other car falls, because every other learner fails the theory test. The blue one falls into a phone and drives in one take through the six doors of the signpost. The folder is called `reklam`, Swedish for advertising.

| File | What |
|---|---|
| [film/film.mp4](film/film.mp4) | The long film, 51 seconds |
| [film/kort.mp4](film/kort.mp4) | The short film, 20 seconds: one file for TikTok, Instagram and Facebook |
| [film/omslag.jpg](film/omslag.jpg) | The cover of the short film |
| [film/texter.md](film/texter.md) | The texts to post with it |

`node reklam/bli-den-andra/visa.mjs` shows all of it on a phone in the same network, with buttons that copy the texts.

## Before customers see them

An advertisement must not promise what a buyer does not get. Both films show the practice drives ("Kör på riktigt"), which only a development build has (SWR-APP-591, WP-247). So they have to be in the released app before the films are used, or the film says that they come later. "Kommer snart" in the last picture goes when the app is out.

"Varannan kuggar teoriprovet" rests on Trafikverket's figure for 2025: 40.6 % passed the theory test for category B. The source stands in the picture.

## What is ours and what is not

The scenes, the music and the sounds are made here, and no music is licensed. These come from others:

- The road signs, and their typeface Tratex, from Transportstyrelsen.
- The typefaces Readex Pro and Literata, under the SIL Open Font License, as in the app.
- The light of the scenes, an HDR picture of a studio from Poly Haven (CC0).

## What the studio needs

`pnpm install` in the repository, Blender 5.2 with a graphics card that has OptiX, ffmpeg, Chrome, and Python with numpy, scipy and Pillow. Name them with `BLENDER`, `PYTHON` and `CHROME` if they are not on the path. Two files are not in the repository. Put them in `utifran/`, which git ignores:

- `studio_small_09_2k.hdr` from <https://polyhaven.com/a/studio_small_09>, in 2K and HDR.
- `tratex.ttf`, the road signs' typeface Tratex from Transportstyrelsen.

## How to make them

Run these in this folder. Git ignores what they make: `rut/` for the single pictures, `prov/` for tries and `ut/` for the films.

| Step | Commands |
|---|---|
| The road, the eye and the map, after a change of the way | `$PYTHON bygg/tid.py`, `$PYTHON bygg/kam.py`, `$PYTHON bygg/karta-rita.py`, `bash foto.sh karta 2200 1700 1` |
| The pages on the book and the cards, after a change in `tex/html` | `bash foto.sh <page> <width> <height> <scale>`: `hoger` and `vanster` 1400 2000 2, `blad2` 1400 2000 1, `kort1` to `kort3` 1640 2260 1, `svar1` to `svar3` 1440 280 1 |
| The signs and the logo, after a change in the app | `node bygg/skylt-ark.mjs` and `bash foto.sh ark 6912 6912 1`, and `node bygg/logga-ut.mjs` |
| The music | `GAIN=0.74 node musik.mjs` and `GAIN=0.74 node kort.mjs`, in `ljud/` |
| The screen of the phone | `$PYTHON bygg/skarmar.py`, and with `kort` after it for the short film |
| A rough long film, some minutes | `bash rita.sh grov 6 35 12`, then `bash lagg.sh grov grov 540 6` |
| The long film, about two hours on an RTX 3080 | `bash rita.sh slut 1 100 48 blur dof f0.3`, then `bash lagg.sh slut film 1080 1` |
| The short film, which takes its pictures from the long one | `bash bl.sh mobil.py sheet 806 960 1 100 48 "$PWD/rut/slut-kort/m" kort skip blur`, then `bash kort.sh` |
| The last look | `$PYTHON bygg/slutkoll.py ut/kort.mp4 prov/slut.jpg` |

Put a film in `film/` only when the Product Owner has approved it, because each version stays in the history for good.

## Where things are

- **The times:** `bygg/tid.py` for the long film and `bygg/kort_tid.py` for the short one. The music has 112.5 beats a minute, so a beat is 32 pictures.
- **The words:** `bygg/ord.py`, and `bygg/kort.py` for the short film. `bygg/fritt.py` measures that the apps' own buttons cover none of them.
- **The scenes:** `rad.py` the cars that fall, `stolpe.py` the signpost with its worlds (`bok.py`, `skyltvagg.py`, `port.py`, `klocka.py`, `korsning.py` and `karta.py`), `mobil.py` the phone and `logga.py` the logo. `verktyg.py` has the tools that they share.
- **Put together:** `klipp.py` and `kort.py`, with the sky from `himmel.py`.
- **The music:** `ljud/klang.mjs` the instruments, `spel.mjs` what both tunes share, `musik.mjs` and `kort.mjs` the tunes. `hor.py` measures them for someone who cannot hear them.
- **Finders of faults:** `hopp.py` and `steg.py` for pictures that jump, `skarv.py`, `spets.py`, `hjul.py` and `nara.py` for a close look, and `mat-*.py`, `fri.py` and `ute.py` for the road.
- **The app's pages:** `skarm/`, taken from an emulator.

# The maps of whole areas

A development build reads a recorded practice drive with the map of its area, which lies here as `<area>.json`. Beside it lie `<area>-land.bin` with the houses, the trees and the green land for the film of the drive, and `<area>-signs.json` with where the signs stand that somebody has photographed. Git ignores the maps, because they are large and tell where somebody drives. [tools/roads](../../../../../../tools/roads/README.md#the-map-of-a-whole-area) says how to make one.

Without a map the app still records a drive and draws where the phone was. When the map comes later, the app reads the same drive again with it.

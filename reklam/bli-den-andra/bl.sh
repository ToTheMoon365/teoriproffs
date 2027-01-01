#!/bin/bash
# bl.sh <script.py> <args…>: runs a script of bygg/ in Blender, and says only what matters
. "${BASH_SOURCE[0]%/*}/miljo.sh" 2>/dev/null || . ./miljo.sh
"$BLENDER" -b --factory-startup -P "$FILM/bygg/$1" -- "${@:2}" 2>&1 | grep -v "^Fra:\|^Saved\|^ *$\|Blender 5\|Time:\|^Read\|quit\|render           | Saved\|HIPEW" | tail -${RADER:-25}

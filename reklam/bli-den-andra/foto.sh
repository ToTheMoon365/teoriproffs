#!/bin/bash
# foto.sh <name> <width> <height> <scale>: a picture of the page tex/html/<name>.html, with nothing behind it, to tex/<name>.png
. "${BASH_SOURCE[0]%/*}/miljo.sh" 2>/dev/null || . ./miljo.sh
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --default-background-color=00000000 --virtual-time-budget=8000 --force-device-scale-factor=$4 --window-size=$2,$3 --screenshot="$FILM/tex/$1.png" "file:///$FILM/tex/html/$1.html" 2>&1 | grep -v "^$\|DevTools\|ERROR\|WARNING" | tail -2

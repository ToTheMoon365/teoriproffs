#!/bin/bash
# rita.sh <folder> <step> <scale> <samples> [extra words]: draws everything that Blender draws of the long film into rut/<folder>. Pictures that are there already are left alone, so it can be stopped and started.
#   A rough one: rita.sh grov 6 35 12. The real one: rita.sh slut 1 100 48 blur dof f0.3
# The wall of 324 signs costs much to work out, so the worlds are only there in the pictures where one sees them (d0 to d5). One Blender at a time is the fastest.
. "${BASH_SOURCE[0]%/*}/miljo.sh" 2>/dev/null || . ./miljo.sh
O=$FILM/rut/$1; ST=$2; SC=$3; SA=$4; shift 4; X="skip $*"
left() { local f; for ((f=$2; f<=$3; f+=ST)); do [ -s "$O/$1/$(printf %04d $f).png" ] || return 0; done; return 1; }
post() { left a $1 $2 && bash bl.sh stolpe.py sheet $1 $2 $ST $SC $SA $O/a worlds "${@:3}" $X; }
post 452 $((930-ST)) d0 d2 d3 d4 d5; post 1102 $((2146-ST)) d0 d2 d3 d4 d5; post 930 $((1102-ST)); post 2146 2440
left a 0 $((256-ST)) && bash bl.sh rad.py sheet 0 $((256-ST)) $ST $SC $SA $O/a $X
left a 256 $((452-ST)) && bash bl.sh rad.py sheet 256 $((452-ST)) $ST $SC $SA $O/a around $X
left b 256 $((452-ST)) && bash bl.sh rad.py sheet 256 $((452-ST)) $ST $SC $SA $O/b under $X
left m 2404 2692 && bash bl.sh mobil.py sheet 2404 2692 $ST $SC $SA $O/m $X
left l 2686 3040 && bash bl.sh logga.py sheet 2686 3040 $ST $SC $SA $O/l $X
# The screen of the phone on the floor lights up, and its glass is gone before the car falls: three states, which mjuk.py lets go over into each other.
if [ "$ST" = 1 ] && [ ! -s "$O/mjuk" ]; then M=$FILM/rut/mjuk
  bash bl.sh rad.py sheet 256 273 1 $SC $SA $M/closed around closed $*; bash bl.sh rad.py sheet 256 283 1 $SC $SA $M/open around open $*; bash bl.sh rad.py sheet 372 390 1 $SC $SA $M/clear around clear $*
  "$PYTHON" bygg/mjuk.py ${O##*/} && echo done > "$O/mjuk"; fi
echo ready

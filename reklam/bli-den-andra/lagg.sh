#!/bin/bash
# lagg.sh <layers> <out name> <width> <step> [strings] [crf]: lays the pictures of the long film together, some strings at a time, and puts the music on. It comes to ut/<out name>.mp4
. "${BASH_SOURCE[0]%/*}/miljo.sh" 2>/dev/null || . ./miljo.sh
D=$1; O=$2; W=$3; ST=$4; N=${5:-6}; T=rut/lagg-$O; mkdir -p $T ut; : > $T/lista.txt; END=3040
for p in $(seq 0 $((N-1))); do a=$(( (END / ST * p / N) * ST )); b=$(( (END / ST * (p+1) / N) * ST )); "$PYTHON" bygg/klipp.py $D $T/$p.mp4 $W $ST $a $b & echo "file '$p.mp4'" >> $T/lista.txt; done; wait
ffmpeg -y -loglevel error -f concat -safe 0 -i $T/lista.txt -i ljud/musik.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${6:-20} -maxrate 14M -bufsize 28M $BT -af "volume=$(loud ljud/musik.wav)dB" -c:a aac -b:a 192k -shortest -movflags +faststart -metadata title="Teoriproffs: Bli den andra" ut/$O.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact ut/$O.mp4

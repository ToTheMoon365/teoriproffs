#!/bin/bash
# kort.sh: lays the short film together and makes the file for TikTok, Instagram and Facebook: ut/kort.mp4. With BARA=ljud the pictures stay as they are, and only the file is made anew.
#   What the three ask for (their own pages for developers, read on 2027-01-01): MP4 with H.264 and AAC, 9:16 in 1080 x 1920, a fixed rate of 23 to 60 pictures a second, closed groups of 2 to 5 seconds,
#   at most 25 Mbit/s and 300 MB, 3 to 90 seconds, sound in 48 kHz, no edit list and the index first in the file.
. "${BASH_SOURCE[0]%/*}/miljo.sh" 2>/dev/null || . ./miljo.sh
if [ "$BARA" != ljud ]; then N=${N:-10} "$PYTHON" bygg/kort.py "$FILM/rut/kort-bild.mp4" || exit 1
  ffmpeg -y -loglevel error -i rut/kort-bild.mp4 -an -c:v libx264 -preset slow -crf 16 -maxrate 22M -bufsize 30M -bf 0 -g 120 -keyint_min 120 -sc_threshold 0 $BT rut/kort-v.mp4 || exit 1; fi
# Without an edit list the coder's own first 1024 values of sound are heard, so as many are taken away from the silence at the start. The sound is coded by itself, so that both tracks start at zero and every picture lasts as long.
ffmpeg -y -loglevel error -i ljud/kort.wav -af "atrim=start_sample=1024,asetpts=PTS-STARTPTS,volume=$(loud ljud/kort.wav)dB" -c:a aac -b:a 192k -ar 48000 rut/kort-a.aac
mkdir -p ut; ffmpeg -y -loglevel error -i rut/kort-v.mp4 -i rut/kort-a.aac -map 0:v -map 1:a -c copy -movflags +faststart -use_editlist 0 -metadata title="Teoriproffs: Bli den andra" ut/kort.mp4
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,profile,width,height,avg_frame_rate,nb_frames,start_time,has_b_frames -of compact ut/kort.mp4

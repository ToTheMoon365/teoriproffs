# Where the studio lies and which programs it uses; the other scripts read it. Name your own with BLENDER, PYTHON and CHROME.
cd "$(cd "${BASH_SOURCE[0]%/*}" 2>/dev/null && pwd || pwd)"
FILM="$(pwd -W 2>/dev/null || pwd)"                                        # programs of Windows want C:/…
BLENDER=${BLENDER:-blender}; PYTHON=${PYTHON:-python3}; CHROME=${CHROME:-google-chrome}
loud() { ffmpeg -hide_banner -nostats -i "$1" -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | awk '{print -14 - $2}'; }          # what it takes to -14 LUFS
BT="-profile:v high -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709"

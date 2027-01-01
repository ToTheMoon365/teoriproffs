# Where everything is. The studio lies in the repository and takes the typefaces, the signs and the car from the app. Two files come from outside, into utifran/: see the README.
import os
FILM = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/') + '/'
REPO = os.path.dirname(os.path.dirname(FILM[:-1])) + '/'
_letters = REPO + 'apps/learner/node_modules/@expo-google-fonts/readex-pro/'
BOLD, PLAIN = _letters + '600SemiBold/ReadexPro_600SemiBold.ttf', _letters + '400Regular/ReadexPro_400Regular.ttf'
TRATEX, LIGHT = FILM + 'utifran/tratex.ttf', FILM + 'utifran/'

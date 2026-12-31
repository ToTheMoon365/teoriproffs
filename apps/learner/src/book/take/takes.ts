// The lessons whose pictures follow the text (D-242). The words come from the release, so
// a newer one can have more steps than its take has pictures, and then the last one stays.
import { beams } from './beams';
import { brakes } from './brakes';
import { changing } from './changing';
import { cleaner } from './cleaner';
import { clues } from './clues';
import { controls } from './controls';
import { country } from './country';
import { duties } from './duties';
import { eco } from './eco';
import { energy } from './energy';
import { fit } from './fit';
import { footprint } from './footprint';
import { forbids } from './forbids';
import { free } from './free';
import { freeway } from './freeway';
import { friends } from './friends';
import { gaze } from './gaze';
import { handling } from './handling';
import { humble } from './humble';
import { intent } from './intent';
import { limits } from './limits';
import { load } from './load';
import { margins } from './margins';
import { meeting } from './meeting';
import { mindset } from './mindset';
import { must } from './must';
import { night } from './night';
import { novice } from './novice';
import { order } from './order';
import { overtaking } from './overtaking';
import { owning } from './owning';
import { pace } from './pace';
import { painted } from './painted';
import { points } from './points';
import { position } from './position';
import { priority } from './priority';
import { rescue } from './rescue';
import { rested } from './rested';
import { ride } from './ride';
import { roundabout } from './roundabout';
import { safety } from './safety';
import { shines } from './shines';
import { sight } from './sight';
import { slippery } from './slippery';
import { slowly } from './slowly';
import { sober } from './sober';
import { speed } from './speed';
import type { Take } from './take';
import { squares } from './squares';
import { standing } from './standing';
import { stay } from './stay';
import { thrills } from './thrills';
import { travel } from './travel';
import { triangles } from './triangles';
import { turning } from './turning';
import { tyres } from './tyres';
import { vehicleChecks } from './vehicleChecks';
import { vehicles } from './vehicles';
import { waits } from './waits';
import { walkers } from './walkers';
import { weather } from './weather';

const takes: Readonly<Record<string, Take>> = {
  'se-b-lesson-controls': controls,
  'se-b-lesson-vehicle-checks': vehicleChecks,
  'se-b-lesson-tyres': tyres,
  'se-b-lesson-owning-a-car': owning,
  'se-b-lesson-vehicle-types': vehicles,
  'se-b-lesson-load-and-trailers': load,
  'se-b-lesson-safety-systems': safety,
  'se-b-lesson-handling': handling,
  'se-b-lesson-laws-of-motion': speed,
  'se-b-lesson-braking': brakes,
  'se-b-lesson-road-surface': slippery,
  'se-b-lesson-visibility': sight,
  'se-b-lesson-manoeuvring': slowly,
  'se-b-lesson-environmental-impact': footprint,
  'se-b-lesson-environmental-requirements': cleaner,
  'se-b-lesson-fuels-and-electric-cars': energy,
  'se-b-lesson-eco-driving': eco,
  'se-b-lesson-travel-choices': travel,
  'se-b-lesson-attention': gaze,
  'se-b-lesson-interaction': meeting,
  'se-b-lesson-speed-and-risk': pace,
  'se-b-lesson-safety-margins': margins,
  'se-b-lesson-anticipation': clues,
  'se-b-lesson-first-aid': rescue,
  'se-b-lesson-darkness': night,
  'se-b-lesson-winter-and-weather': weather,
  'se-b-lesson-rural-roads': country,
  'se-b-lesson-basic-rules': order,
  'se-b-lesson-emergency-vehicles-and-railways': free,
  'se-b-lesson-accident-duties': duties,
  'se-b-lesson-placement': position,
  'se-b-lesson-lanes': changing,
  'se-b-lesson-speed-rules': limits,
  'se-b-lesson-give-way': priority,
  'se-b-lesson-roundabouts': roundabout,
  'se-b-lesson-turning': turning,
  'se-b-lesson-meeting-and-overtaking': overtaking,
  'se-b-lesson-no-overtaking': stay,
  'se-b-lesson-stopping-and-parking': standing,
  'se-b-lesson-pedestrians-and-cyclists': walkers,
  'se-b-lesson-signals-to-others': intent,
  'se-b-lesson-lights': beams,
  'se-b-lesson-in-the-car': ride,
  'se-b-lesson-motorways': freeway,
  'se-b-lesson-warning-signs': triangles,
  'se-b-lesson-priority-signs': waits,
  'se-b-lesson-prohibitory-signs': forbids,
  'se-b-lesson-mandatory-signs': must,
  'se-b-lesson-information-signs': squares,
  'se-b-lesson-direction-signs': points,
  'se-b-lesson-road-markings': painted,
  'se-b-lesson-traffic-signals': shines,
  'se-b-lesson-experience': novice,
  'se-b-lesson-self-insight': humble,
  'se-b-lesson-alcohol-and-drugs': sober,
  'se-b-lesson-fatigue-and-stress': rested,
  'se-b-lesson-group-pressure': friends,
  'se-b-lesson-risk-taking': thrills,
  'se-b-lesson-attitudes': mindset,
  'se-b-lesson-health': fit,
};

export const takeOf = (lesson: string): Take | undefined => takes[lesson];

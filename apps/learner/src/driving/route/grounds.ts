// The colours of where they drove (EP-024): one blue that gets deeper the
// faster the road is, so that they read without a legend and also for those who
// do not tell colours apart. A car park is grey, because nobody drives far there.
import type { Ground } from '@teoriproffs/simulator/route';

/** In the order of the page: from the slowest road to the fastest, and the car parks last. */
export const grounds = ['town', 'country', 'motorway', 'yard'] as const satisfies readonly Ground[];

export const groundColours: Readonly<Record<Ground, string>> = {
  town: '#4a94dc',
  country: '#2560a8',
  motorway: '#0f2a52',
  yard: '#9db1c9',
};

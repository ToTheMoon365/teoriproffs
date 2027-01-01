// The pages that Home can open out of a sign (WP-258), as their routes export
// them. Only a development build has the Home with the signpost. In every
// other build a page is what it was.
import type { ComponentType } from 'react';

let signpost: typeof import('./GrownPage') | undefined;
if (__DEV__) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- an import would put it into every build
  signpost = require('./GrownPage') as typeof import('./GrownPage');
}

/** A page that goes back into its sign when it has come out of one. */
export function fromSign(Page: ComponentType): ComponentType {
  return signpost === undefined ? Page : signpost.withWayBack(Page);
}

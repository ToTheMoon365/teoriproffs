// The colours of the pictures that the app draws of a place and of a drive
// (EP-024). They are those of the large map (map/mapStyle.ts): soft land, white
// streets, and the way in a clear blue.
export const mapColours = {
  ground: '#ebe7de',
  street: '#ffffff',
  edge: '#d2cbbd',
  middle: '#dbd5c9',
  /** The green in the middle of a roundabout, as the parks of the large map have it. */
  island: '#c9e8b6',
  way: '#2c66ab',
  /** A road with its lanes: the asphalt and its rim, what is painted on it, and the way there, which is lighter so that one sees it. */
  asphalt: '#7d8896',
  rim: '#5f6a78',
  paint: '#ffffff',
  driven: '#1f5fd0',
  /** The turn signal of the car. */
  signal: '#ff9a1f',
  /** Where they arrived. */
  end: '#1f8a5b',
} as const;

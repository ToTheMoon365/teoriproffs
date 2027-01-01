import { Platform } from 'react-native';

/**
 * Whether the page below stays drawn under one that fades in over it. Android
 * takes a page off the screen once another covers it, and shows an empty frame
 * as it puts it back, so there the page opens as one that lets the one below
 * through. On an iPhone only an ordinary page has the swipe back.
 */
export const pageStaysUnder = Platform.OS === 'android';

// Reads the files that the app brings with it: the models and the typeface.
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';

/**
 * Reads a file from the app. In a release the web view opens its files from
 * the app itself, which only this older request may read.
 */
export function bytesOf(address: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', address);
    request.responseType = 'arraybuffer';
    request.onload = () => {
      const bytes = request.response as ArrayBuffer | null;
      if (bytes === null || bytes.byteLength === 0) reject(new Error(`Nothing in ${address}`));
      else resolve(bytes);
    };
    request.onerror = () => {
      reject(new Error(`Cannot read ${address}`));
    };
    request.send();
  });
}

/**
 * Loads the typeface of the app for the labels, because a web view does not
 * have the fonts of the app around it. Without it they show in the system font.
 */
export async function loadTypeface(): Promise<void> {
  // In a web view a file that is imported is its address, and not a number.
  const address = ReadexPro_600SemiBold as unknown as string;
  try {
    const face = new FontFace('Readex Pro', await bytesOf(address), { weight: '600' });
    document.fonts.add(await face.load());
  } catch {
    // The labels are still there to read.
  }
}

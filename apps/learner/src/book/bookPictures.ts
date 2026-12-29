// The pictures of the book by the name that a scene of a lesson gives (D-240).
// Each one is drawn by a script of tools/pictures/book, which also writes this
// file, and none of them comes from the simulator.
import busLeavingStop from '../../assets/book/bus-leaving-stop.webp';
import crossroadsRightHandRule from '../../assets/book/crossroads-right-hand-rule.webp';
import keepCrossingClear from '../../assets/book/keep-crossing-clear.webp';
import parkingExit from '../../assets/book/parking-exit.webp';
import stopSignLine from '../../assets/book/stop-sign-line.webp';

export const bookPictures: Readonly<Partial<Record<string, number>>> = {
  'bus-leaving-stop': busLeavingStop,
  'crossroads-right-hand-rule': crossroadsRightHandRule,
  'keep-crossing-clear': keepCrossingClear,
  'parking-exit': parkingExit,
  'stop-sign-line': stopSignLine,
};

// The pictures of the book by the name that a scene of a lesson gives (D-240).
// Each one is drawn by a script of tools/pictures/book, which also writes this
// file, and none of them comes from the simulator.
import busLeavingStop from '../../assets/book/bus-leaving-stop.webp';
import checkingLights from '../../assets/book/checking-lights.webp';
import crossroadsRightHandRule from '../../assets/book/crossroads-right-hand-rule.webp';
import dashboardLights from '../../assets/book/dashboard-lights.webp';
import driversSeat from '../../assets/book/drivers-seat.webp';
import gearsAndBrake from '../../assets/book/gears-and-brake.webp';
import inspection from '../../assets/book/inspection.webp';
import keepCrossingClear from '../../assets/book/keep-crossing-clear.webp';
import lampSymbols from '../../assets/book/lamp-symbols.webp';
import parkingExit from '../../assets/book/parking-exit.webp';
import stopSignLine from '../../assets/book/stop-sign-line.webp';
import treadDepth from '../../assets/book/tread-depth.webp';
import tyrePressure from '../../assets/book/tyre-pressure.webp';
import underTheBonnet from '../../assets/book/under-the-bonnet.webp';
import walkAround from '../../assets/book/walk-around.webp';
import winterTyres from '../../assets/book/winter-tyres.webp';

export const bookPictures: Readonly<Partial<Record<string, number>>> = {
  'bus-leaving-stop': busLeavingStop,
  'checking-lights': checkingLights,
  'crossroads-right-hand-rule': crossroadsRightHandRule,
  'dashboard-lights': dashboardLights,
  'drivers-seat': driversSeat,
  'gears-and-brake': gearsAndBrake,
  inspection,
  'keep-crossing-clear': keepCrossingClear,
  'lamp-symbols': lampSymbols,
  'parking-exit': parkingExit,
  'stop-sign-line': stopSignLine,
  'tread-depth': treadDepth,
  'tyre-pressure': tyrePressure,
  'under-the-bonnet': underTheBonnet,
  'walk-around': walkAround,
  'winter-tyres': winterTyres,
};

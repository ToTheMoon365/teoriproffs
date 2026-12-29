// The pictures of the book by the name that a scene of a lesson gives (D-240).
// Each one is drawn by a script of tools/pictures/book, which also writes this
// file, and none of them comes from the simulator.
import automaticGearLever from '../../assets/book/automatic-gear-lever.webp';
import blueLampLit from '../../assets/book/blue-lamp-lit.webp';
import borrowingACar from '../../assets/book/borrowing-a-car.webp';
import brakeLampLit from '../../assets/book/brake-lamp-lit.webp';
import busLeavingStop from '../../assets/book/bus-leaving-stop.webp';
import carAgainstAPost from '../../assets/book/car-against-a-post.webp';
import checkingLights from '../../assets/book/checking-lights.webp';
import coolantBelowMin from '../../assets/book/coolant-below-min.webp';
import crossroadsRightHandRule from '../../assets/book/crossroads-right-hand-rule.webp';
import dashboardLights from '../../assets/book/dashboard-lights.webp';
import driversSeat from '../../assets/book/drivers-seat.webp';
import emptyRoadAtStopSign from '../../assets/book/empty-road-at-stop-sign.webp';
import fourTyres from '../../assets/book/four-tyres.webp';
import frostOnTheRoad from '../../assets/book/frost-on-the-road.webp';
import gearsAndBrake from '../../assets/book/gears-and-brake.webp';
import inspection from '../../assets/book/inspection.webp';
import keepCrossingClear from '../../assets/book/keep-crossing-clear.webp';
import lampSymbols from '../../assets/book/lamp-symbols.webp';
import leavingTheCar from '../../assets/book/leaving-the-car.webp';
import missedDate from '../../assets/book/missed-date.webp';
import newCar from '../../assets/book/new-car.webp';
import oneBrakeLampOut from '../../assets/book/one-brake-lamp-out.webp';
import parkingExit from '../../assets/book/parking-exit.webp';
import pressureGauge from '../../assets/book/pressure-gauge.webp';
import sellingACar from '../../assets/book/selling-a-car.webp';
import snowyNumberPlate from '../../assets/book/snowy-number-plate.webp';
import stopSignLine from '../../assets/book/stop-sign-line.webp';
import studdedTyreInSpring from '../../assets/book/studded-tyre-in-spring.webp';
import treadDepth from '../../assets/book/tread-depth.webp';
import tyreInSnow from '../../assets/book/tyre-in-snow.webp';
import tyrePressure from '../../assets/book/tyre-pressure.webp';
import underTheBonnet from '../../assets/book/under-the-bonnet.webp';
import unpaidBill from '../../assets/book/unpaid-bill.webp';
import walkAround from '../../assets/book/walk-around.webp';
import winterTyres from '../../assets/book/winter-tyres.webp';

export const bookPictures: Readonly<Partial<Record<string, number>>> = {
  'automatic-gear-lever': automaticGearLever,
  'blue-lamp-lit': blueLampLit,
  'borrowing-a-car': borrowingACar,
  'brake-lamp-lit': brakeLampLit,
  'bus-leaving-stop': busLeavingStop,
  'car-against-a-post': carAgainstAPost,
  'checking-lights': checkingLights,
  'coolant-below-min': coolantBelowMin,
  'crossroads-right-hand-rule': crossroadsRightHandRule,
  'dashboard-lights': dashboardLights,
  'drivers-seat': driversSeat,
  'empty-road-at-stop-sign': emptyRoadAtStopSign,
  'four-tyres': fourTyres,
  'frost-on-the-road': frostOnTheRoad,
  'gears-and-brake': gearsAndBrake,
  inspection,
  'keep-crossing-clear': keepCrossingClear,
  'lamp-symbols': lampSymbols,
  'leaving-the-car': leavingTheCar,
  'missed-date': missedDate,
  'new-car': newCar,
  'one-brake-lamp-out': oneBrakeLampOut,
  'parking-exit': parkingExit,
  'pressure-gauge': pressureGauge,
  'selling-a-car': sellingACar,
  'snowy-number-plate': snowyNumberPlate,
  'stop-sign-line': stopSignLine,
  'studded-tyre-in-spring': studdedTyreInSpring,
  'tread-depth': treadDepth,
  'tyre-in-snow': tyreInSnow,
  'tyre-pressure': tyrePressure,
  'under-the-bonnet': underTheBonnet,
  'unpaid-bill': unpaidBill,
  'walk-around': walkAround,
  'winter-tyres': winterTyres,
};

// The pictures of the book by the name that a scene of a lesson gives (D-240).
// Each one is drawn by a script of tools/pictures/book, which also writes this
// file, and none of them comes from the simulator.
import airbag from '../../assets/book/airbag.webp';
import automaticGearLever from '../../assets/book/automatic-gear-lever.webp';
import bLicence from '../../assets/book/b-licence.webp';
import blueLampLit from '../../assets/book/blue-lamp-lit.webp';
import borrowingACar from '../../assets/book/borrowing-a-car.webp';
import boxOnTheShelf from '../../assets/book/box-on-the-shelf.webp';
import brakeLampLit from '../../assets/book/brake-lamp-lit.webp';
import busLeavingStop from '../../assets/book/bus-leaving-stop.webp';
import carAgainstAPost from '../../assets/book/car-against-a-post.webp';
import carAndCaravan from '../../assets/book/car-and-caravan.webp';
import checkingLights from '../../assets/book/checking-lights.webp';
import childSeat from '../../assets/book/child-seat.webp';
import childSeatInFront from '../../assets/book/child-seat-in-front.webp';
import coolantBelowMin from '../../assets/book/coolant-below-min.webp';
import crossroadsRightHandRule from '../../assets/book/crossroads-right-hand-rule.webp';
import crumpleZones from '../../assets/book/crumple-zones.webp';
import dashboardLights from '../../assets/book/dashboard-lights.webp';
import driverAssistance from '../../assets/book/driver-assistance.webp';
import driversSeat from '../../assets/book/drivers-seat.webp';
import emptyRoadAtStopSign from '../../assets/book/empty-road-at-stop-sign.webp';
import fourTyres from '../../assets/book/four-tyres.webp';
import frostOnTheRoad from '../../assets/book/frost-on-the-road.webp';
import gearsAndBrake from '../../assets/book/gears-and-brake.webp';
import girlWithoutABelt from '../../assets/book/girl-without-a-belt.webp';
import heavySnow from '../../assets/book/heavy-snow.webp';
import inspection from '../../assets/book/inspection.webp';
import keepCrossingClear from '../../assets/book/keep-crossing-clear.webp';
import lampSymbols from '../../assets/book/lamp-symbols.webp';
import leavingTheCar from '../../assets/book/leaving-the-car.webp';
import loadInTheCar from '../../assets/book/load-in-the-car.webp';
import loadStickingOut from '../../assets/book/load-sticking-out.webp';
import longPlanks from '../../assets/book/long-planks.webp';
import longVehicles from '../../assets/book/long-vehicles.webp';
import lorryAhead from '../../assets/book/lorry-ahead.webp';
import missedDate from '../../assets/book/missed-date.webp';
import motorcycleParked from '../../assets/book/motorcycle-parked.webp';
import newCar from '../../assets/book/new-car.webp';
import noBeltYet from '../../assets/book/no-belt-yet.webp';
import oneBrakeLampOut from '../../assets/book/one-brake-lamp-out.webp';
import parkingExit from '../../assets/book/parking-exit.webp';
import pressureGauge from '../../assets/book/pressure-gauge.webp';
import roofBox from '../../assets/book/roof-box.webp';
import seatBelt from '../../assets/book/seat-belt.webp';
import sellingACar from '../../assets/book/selling-a-car.webp';
import slowTriangle from '../../assets/book/slow-triangle.webp';
import slowVehicle from '../../assets/book/slow-vehicle.webp';
import snowyNumberPlate from '../../assets/book/snowy-number-plate.webp';
import stopSignLine from '../../assets/book/stop-sign-line.webp';
import studdedTyreInSpring from '../../assets/book/studded-tyre-in-spring.webp';
import swedishVehicles from '../../assets/book/swedish-vehicles.webp';
import trailerLoad from '../../assets/book/trailer-load.webp';
import trailerOnTheMotorway from '../../assets/book/trailer-on-the-motorway.webp';
import treadDepth from '../../assets/book/tread-depth.webp';
import tyreInSnow from '../../assets/book/tyre-in-snow.webp';
import tyrePressure from '../../assets/book/tyre-pressure.webp';
import underTheBonnet from '../../assets/book/under-the-bonnet.webp';
import unpaidBill from '../../assets/book/unpaid-bill.webp';
import walkAround from '../../assets/book/walk-around.webp';
import whiteVan from '../../assets/book/white-van.webp';
import winterTyres from '../../assets/book/winter-tyres.webp';

export const bookPictures: Readonly<Partial<Record<string, number>>> = {
  airbag,
  'automatic-gear-lever': automaticGearLever,
  'b-licence': bLicence,
  'blue-lamp-lit': blueLampLit,
  'borrowing-a-car': borrowingACar,
  'box-on-the-shelf': boxOnTheShelf,
  'brake-lamp-lit': brakeLampLit,
  'bus-leaving-stop': busLeavingStop,
  'car-against-a-post': carAgainstAPost,
  'car-and-caravan': carAndCaravan,
  'checking-lights': checkingLights,
  'child-seat': childSeat,
  'child-seat-in-front': childSeatInFront,
  'coolant-below-min': coolantBelowMin,
  'crossroads-right-hand-rule': crossroadsRightHandRule,
  'crumple-zones': crumpleZones,
  'dashboard-lights': dashboardLights,
  'driver-assistance': driverAssistance,
  'drivers-seat': driversSeat,
  'empty-road-at-stop-sign': emptyRoadAtStopSign,
  'four-tyres': fourTyres,
  'frost-on-the-road': frostOnTheRoad,
  'gears-and-brake': gearsAndBrake,
  'girl-without-a-belt': girlWithoutABelt,
  'heavy-snow': heavySnow,
  inspection,
  'keep-crossing-clear': keepCrossingClear,
  'lamp-symbols': lampSymbols,
  'leaving-the-car': leavingTheCar,
  'load-in-the-car': loadInTheCar,
  'load-sticking-out': loadStickingOut,
  'long-planks': longPlanks,
  'long-vehicles': longVehicles,
  'lorry-ahead': lorryAhead,
  'missed-date': missedDate,
  'motorcycle-parked': motorcycleParked,
  'new-car': newCar,
  'no-belt-yet': noBeltYet,
  'one-brake-lamp-out': oneBrakeLampOut,
  'parking-exit': parkingExit,
  'pressure-gauge': pressureGauge,
  'roof-box': roofBox,
  'seat-belt': seatBelt,
  'selling-a-car': sellingACar,
  'slow-triangle': slowTriangle,
  'slow-vehicle': slowVehicle,
  'snowy-number-plate': snowyNumberPlate,
  'stop-sign-line': stopSignLine,
  'studded-tyre-in-spring': studdedTyreInSpring,
  'swedish-vehicles': swedishVehicles,
  'trailer-load': trailerLoad,
  'trailer-on-the-motorway': trailerOnTheMotorway,
  'tread-depth': treadDepth,
  'tyre-in-snow': tyreInSnow,
  'tyre-pressure': tyrePressure,
  'under-the-bonnet': underTheBonnet,
  'unpaid-bill': unpaidBill,
  'walk-around': walkAround,
  'white-van': whiteVan,
  'winter-tyres': winterTyres,
};

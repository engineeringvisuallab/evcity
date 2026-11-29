import type { Mission } from './MissionTypes';
import { ENGINEERING_BY_ID } from '../city/EngineeringZones';
import { EVLAB_PAD_SINK, localToWorld } from '../evlab/EVLabSite';
import { HALL, PRESENTER } from '../evlab/EVLabLayout';
import { INFRA_PLACEMENTS } from '../engineering/InfraSites';
import { PL as OFF_PL } from '../engineering/offshore/layout';

/** The presenter's place behind the lectern in WORLD metres (the EVLab frame is turned by the J1 yaw since Step R0d). */
const PRESENTER_WORLD = localToWorld(PRESENTER.x, PRESENTER.z);

/**
 * MISSIONS (data only). Add a mission = add one object here; nothing else changes.
 * All text the player reads or hears is English. Answers are computed from the numbers in `data`, never typed by hand.
 * Locations are the centres of the engineering areas, so they always lie on real, dry ground.
 */

function centre(id: string, dx = 0, dz = 0): { x: number; z: number } {
  const a = ENGINEERING_BY_ID.get(id);
  if (!a) throw new Error(`mission place: unknown engineering area ${id}`);
  return { x: Math.round((a.x0 + a.x1) / 2) + dx, z: Math.round((a.z0 + a.z1) / 2) + dz };
}

// --- 1. waterlogging: rational method
const RAIN = { C: 0.85, i: 80, A: 2, V: 1.5 };
const Q = (RAIN.C * RAIN.i * RAIN.A) / 360; // m3/s
const DRAIN_AREA = Q / RAIN.V;

// --- 2. stopping sight distance on a wet road
const SSD = { V: 60, t: 2.5, f: 0.35 };
const REACT = 0.278 * SSD.V * SSD.t;
const BRAKE = (SSD.V * SSD.V) / (254 * SSD.f);

// --- 3. simply supported beam with a uniform load
const BEAM = { L: 6, w: 12 };
const M_MAX = (BEAM.w * BEAM.L * BEAM.L) / 8;
const R_END = (BEAM.w * BEAM.L) / 2;

// --- 5. transmission line current
const LINE = { P: 5e6, V: 11000 };
const I_LINE = LINE.P / (Math.sqrt(3) * LINE.V);

// --- 6. nuclear power plant: efficiency, rejected heat, cooling water, decay, inverse square
const NUC_PLACEMENT = INFRA_PLACEMENTS.find((p) => p.id === 'nuclear');
if (!NUC_PLACEMENT) throw new Error('mission place: nuclear plant placement missing');
/** the road in front of the control room, inside the gate (plant frame x -3, z +12; the plant is not turned, yaw 0) */
const NUC_FRONT = { x: NUC_PLACEMENT.x - 3, z: NUC_PLACEMENT.z + 12 };
const NUC = { Pth: 3000, Pel: 1000, dT: 10, cp: 4.186 };
const NUC_EFF = (NUC.Pel / NUC.Pth) * 100; // %
const NUC_REJECT = NUC.Pth - NUC.Pel; // MW to the cooling tower
const NUC_FLOW = (NUC_REJECT * 1000) / (NUC.cp * NUC.dT) / 1000; // m3/s (1 m3 = 1000 kg): MW*1000 kW / (kJ/kgK * K) = kg/s, / 1000
const RAD = { A0: 800, half: 5, t: 15 };
const RAD_LEFT = RAD.A0 * Math.pow(0.5, RAD.t / RAD.half);
const DOSE = { D1: 400, r1: 1, r2: 4 };
const DOSE_FAR = DOSE.D1 * (DOSE.r1 * DOSE.r1) / (DOSE.r2 * DOSE.r2);

// --- 7. offshore platform: unit conversion, wind energy, sea pressure, air gap, helicopter flight
const OFF_PLACEMENT = INFRA_PLACEMENTS.find((p) => p.id === 'offshore');
if (!OFF_PLACEMENT) throw new Error('mission place: offshore placement missing');
/** the deck of the platform near the top of the stair (platform frame x 0, z 12; the site is not turned). Arrival counts the horizontal distance only. */
const OFF_DECK = { x: OFF_PLACEMENT.x + OFF_PL.x, z: OFF_PLACEMENT.z + OFF_PL.z + 12 };
const OFFS = { bblDay: 12000, bbl: 0.159, rating: 5, cf: 0.45, turbines: 3, depth: 45, rho: 1025, g: 9.81, crest: 11, deckUnder: 16.8, dist: 90, speed: 225 };
const OFF_M3 = OFFS.bblDay * OFFS.bbl; // m3 per day
const OFF_AVG = OFFS.rating * OFFS.cf; // MW per turbine
const OFF_YEAR = OFFS.turbines * OFF_AVG * 8760; // MWh per year
const OFF_P = (OFFS.rho * OFFS.g * OFFS.depth) / 1000; // kPa (gauge)
const OFF_GAP = OFFS.deckUnder - OFFS.crest; // m
const OFF_FLIGHT = (OFFS.dist / OFFS.speed) * 60; // minutes

export const MISSIONS: readonly Mission[] = [
  {
    // Step 4: the mission place is the green marker on the stage of the real Presentation Hall, exactly where the presenter stands (behind the lectern).
    id: 'present-evlab',
    kind: 'hall',
    title: 'Presentation at the EVLab Office',
    place: { x: PRESENTER_WORLD[0], z: PRESENTER_WORLD[1], radius: 1.2, lift: HALL.stageH + EVLAB_PAD_SINK, label: 'EVLab Office (Presentation Hall stage)' },
    brief: 'Go to the EVLab office, into the Presentation Hall. Walk onto the stage and step on the green marker behind the lectern, choose a topic, and present it by reading each page aloud.',
    arrival: 'You are on the marker. The presentation starts.',
    questions: [],
    pass: 0.6,
    badge: 'Presenter',
    workDone: 'The audience applauded your presentation.',
  },
  {
    id: 'drain-transport',
    kind: 'field',
    title: 'Waterlogging on the Transport Road',
    place: { ...centre('eng-transport'), radius: 60, label: 'Transport Engineering Area' },
    brief: 'Residents report that water stays on the road for hours after heavy rain. Go to the Transport Engineering Area, check the site data, and find the size of the drain.',
    arrival: 'You are at the site. Read the site data, then answer the questions.',
    data: [
      { label: 'Catchment area', value: `${RAIN.A} ha (paved)` },
      { label: 'Runoff coefficient C', value: String(RAIN.C) },
      { label: 'Design rainfall intensity', value: `${RAIN.i} mm/h` },
      { label: 'Flow velocity in the drain', value: `${RAIN.V} m/s` },
    ],
    questions: [
      {
        q: 'Use the rational method. What is the peak discharge in cubic metres per second?',
        kind: 'number', answer: Q, tol: 0.05, unit: 'm³/s',
        hint: 'Q equals C times i times A, divided by 360, with i in millimetres per hour and A in hectares.',
        formula: 'Q = C · i · A / 360',
        explain: `Q = ${RAIN.C} × ${RAIN.i} × ${RAIN.A} / 360 = ${Q.toFixed(3)} m³/s.`,
      },
      {
        q: 'Which method estimates peak runoff from a small catchment?',
        kind: 'text', groups: [['rational']],
        hint: 'It is named after the simple relation between rainfall and runoff.',
        explain: 'The rational method is used for small catchments, usually below about 50 hectares.',
      },
      {
        q: 'The drain flows full at 1.5 metres per second. What cross-section area is needed, in square metres?',
        kind: 'number', answer: DRAIN_AREA, tol: 0.05, unit: 'm²',
        hint: 'Continuity: discharge equals area times velocity.',
        formula: 'A = Q / V',
        explain: `A = ${Q.toFixed(3)} / ${RAIN.V} = ${DRAIN_AREA.toFixed(3)} m². A 0.5 m by 0.5 m drain is enough.`,
      },
    ],
    pass: 0.67,
    badge: 'Drainage Engineer',
    workDone: 'Workers are building the new drain.',
  },
  {
    id: 'ssd-vehicle',
    kind: 'field',
    title: 'Braking on a Wet Road',
    place: { ...centre('eng-vehicle'), radius: 60, label: 'Vehicle Engineering Area' },
    brief: 'Cars skid and crash on the wet test road. Go to the Vehicle Engineering Area and work out the stopping sight distance so the speed limit sign can be placed correctly.',
    arrival: 'You are at the test road. Use the data board and answer the questions.',
    data: [
      { label: 'Design speed V', value: `${SSD.V} km/h` },
      { label: 'Reaction time t', value: `${SSD.t} s` },
      { label: 'Friction on wet road f', value: String(SSD.f) },
      { label: 'Road gradient', value: 'level (0 %)' },
    ],
    questions: [
      {
        q: 'What is the reaction distance in metres?',
        kind: 'number', answer: REACT, tol: 0.05, unit: 'm',
        hint: 'Distance equals 0.278 times speed in kilometres per hour times reaction time.',
        formula: 'd₁ = 0.278 · V · t',
        explain: `d₁ = 0.278 × ${SSD.V} × ${SSD.t} = ${REACT.toFixed(1)} m.`,
      },
      {
        q: 'What is the braking distance on the wet road, in metres?',
        kind: 'number', answer: BRAKE, tol: 0.05, unit: 'm',
        hint: 'Braking distance equals V squared divided by 254 times f.',
        formula: 'd₂ = V² / (254 · f)',
        explain: `d₂ = ${SSD.V}² / (254 × ${SSD.f}) = ${BRAKE.toFixed(1)} m.`,
      },
      {
        q: 'What is the total stopping sight distance in metres?',
        kind: 'number', answer: REACT + BRAKE, tol: 0.05, unit: 'm',
        hint: 'Add the reaction distance and the braking distance.',
        formula: 'SSD = d₁ + d₂',
        explain: `SSD = ${REACT.toFixed(1)} + ${BRAKE.toFixed(1)} = ${(REACT + BRAKE).toFixed(1)} m.`,
      },
      {
        q: 'On a wet road, does the braking distance increase or decrease?',
        kind: 'text', groups: [['increase', 'longer', 'more', 'greater', 'higher']],
        explain: 'Wet pavement lowers friction, so the braking distance gets longer.',
      },
    ],
    pass: 0.75,
    badge: 'Road Safety Engineer',
    workDone: 'Workers are placing the speed limit signs at the right distance.',
  },
  {
    id: 'beam-structures',
    kind: 'field',
    title: 'Floor Beam Check',
    place: { ...centre('eng-structures'), radius: 60, label: 'Structural Engineering Area' },
    brief: 'A new floor beam is being cast at the Structural Engineering Area. Check the forces in the beam before the contractor pours concrete.',
    arrival: 'You are at the beam. Read the load data and answer the questions.',
    data: [
      { label: 'Beam type', value: 'Simply supported' },
      { label: 'Span L', value: `${BEAM.L} m` },
      { label: 'Uniform load w', value: `${BEAM.w} kN/m (including self weight)` },
    ],
    questions: [
      {
        q: 'What is the reaction at each support, in kilonewtons?',
        kind: 'number', answer: R_END, tol: 0.05, unit: 'kN',
        hint: 'The total load is shared equally by the two supports.',
        formula: 'R = w · L / 2',
        explain: `R = ${BEAM.w} × ${BEAM.L} / 2 = ${R_END} kN.`,
      },
      {
        q: 'What is the maximum bending moment, in kilonewton metres?',
        kind: 'number', answer: M_MAX, tol: 0.05, unit: 'kN·m',
        formula: 'M = w · L² / 8',
        explain: `M = ${BEAM.w} × ${BEAM.L}² / 8 = ${M_MAX} kN·m.`,
      },
      {
        q: 'Where does the maximum bending moment occur?',
        kind: 'text', groups: [['mid', 'centre', 'center', 'middle']],
        explain: 'For a uniform load on a simply supported beam, the bending moment is greatest at midspan.',
      },
    ],
    pass: 0.67,
    badge: 'Structural Engineer',
    workDone: 'The contractor is pouring the concrete.',
  },
  {
    id: 'meeting-campus',
    kind: 'meeting',
    title: 'Site Progress Meeting',
    place: { ...centre('eng-campus'), radius: 60, label: 'Engineering Campus' },
    brief: 'The Chief Engineer has called a progress meeting at the Engineering Campus. Be on time and be ready to answer her questions.',
    arrival: 'Good morning. Please take a seat. We will start with a few quick questions.',
    questions: [
      {
        by: 'Chief Engineer',
        q: 'The slab is M25 concrete. What does the number 25 mean?',
        kind: 'text', groups: [['compressive', 'strength'], ['28'], ['mpa', 'n/mm', 'newton', 'mega']], need: 2,
        hint: 'It is a strength, measured after 28 days.',
        explain: 'M25 means a characteristic compressive strength of 25 MPa at 28 days.',
      },
      {
        by: 'Chief Engineer',
        q: 'For how many days must ordinary Portland cement concrete be cured at least?',
        kind: 'number', min: 7, max: 14, unit: 'days',
        explain: 'IS 456 asks for at least 7 days of curing for ordinary Portland cement, and more in hot weather.',
      },
      {
        by: 'Safety Officer',
        q: 'Name one personal protective item every worker must wear on site.',
        kind: 'text', groups: [['helmet', 'hard hat', 'hardhat', 'boots', 'safety shoes', 'vest', 'gloves', 'goggles', 'harness', 'glasses']], need: 1,
        explain: 'A helmet, safety shoes, a high visibility vest, gloves and goggles are the basic kit.',
      },
    ],
    pass: 0.67,
    badge: 'Site Engineer',
    workDone: 'Meeting approved. The team starts the next stage tomorrow.',
  },
  {
    id: 'present-grid',
    kind: 'presentation',
    title: 'Transmission Line Presentation',
    place: { ...centre('eng-grid'), radius: 60, label: 'Power Grid Area' },
    brief: 'Present the new 11 kilovolt transmission line to the board at the Power Grid Area. The board will ask three questions.',
    arrival: 'The board is ready. Please begin your presentation.',
    data: [
      { label: 'Slide 1', value: 'Project: new 11 kV line' },
      { label: 'Slide 2', value: 'Load: 5 MW, three phase, power factor 1' },
      { label: 'Slide 3', value: 'Protection: relay and breaker at the substation' },
    ],
    questions: [
      {
        by: 'Board Member',
        q: 'Why is electric power transmitted at high voltage?',
        kind: 'text', groups: [['loss', 'losses', 'i2r', 'heating', 'heat'], ['current']], need: 1,
        hint: 'For the same power, a higher voltage means a lower current.',
        explain: 'Higher voltage means a lower current for the same power, so the I squared R loss in the line is smaller.',
      },
      {
        by: 'Board Member',
        q: 'A three phase line at 11 kilovolts carries 5 megawatts at unity power factor. What is the line current in amperes?',
        kind: 'number', answer: I_LINE, tol: 0.05, unit: 'A',
        hint: 'Power equals root three times line voltage times line current.',
        formula: 'I = P / (√3 · V)',
        explain: `I = 5 000 000 / (1.732 × 11 000) = ${I_LINE.toFixed(0)} A.`,
      },
      {
        by: 'Board Member',
        q: 'Which device opens the circuit automatically when a short circuit happens?',
        kind: 'text', groups: [['circuit breaker', 'breaker', 'relay', 'fuse']], need: 1,
        explain: 'A relay senses the fault and the circuit breaker opens the circuit.',
      },
    ],
    pass: 0.67,
    badge: 'Power Engineer',
    workDone: 'The board approved the project.',
  },
  {
    id: 'nuclear-field',
    kind: 'field',
    title: 'Power from a Reactor',
    place: { ...NUC_FRONT, radius: 25, label: 'Nuclear Power Plant (control room)' },
    brief: 'The nuclear plant must report its performance to the grid operator. Go to the Nuclear Power Plant, stand in front of the control room, read the plant data and answer the questions.',
    arrival: 'You are in front of the control room. Read the plant data on the board.',
    data: [
      { label: 'Reactor thermal power', value: `${NUC.Pth} MW` },
      { label: 'Generator electrical output', value: `${NUC.Pel} MW` },
      { label: 'Cooling water temperature rise in the condenser', value: `${NUC.dT} °C` },
      { label: 'Specific heat of water', value: `${NUC.cp} kJ per kg per °C` },
    ],
    questions: [
      {
        q: 'What is the thermal efficiency of the plant, in percent?',
        kind: 'number', answer: NUC_EFF, tol: 0.05, unit: '%',
        hint: 'Efficiency is electrical output divided by thermal power, times one hundred.',
        formula: 'η = P_el / P_th × 100',
        explain: `η = ${NUC.Pel} / ${NUC.Pth} × 100 = ${NUC_EFF.toFixed(1)} %.`,
      },
      {
        q: 'How much heat does the plant send to the cooling tower, in megawatts?',
        kind: 'number', answer: NUC_REJECT, tol: 0.05, unit: 'MW',
        hint: 'The heat that does not become electricity must be rejected.',
        formula: 'Q = P_th − P_el',
        explain: `Q = ${NUC.Pth} − ${NUC.Pel} = ${NUC_REJECT} MW.`,
      },
      {
        q: 'How much cooling water must flow through the condenser, in cubic metres per second? One cubic metre of water weighs one thousand kilograms.',
        kind: 'number', answer: NUC_FLOW, tol: 0.05, unit: 'm³/s',
        hint: 'Mass flow equals heat divided by specific heat times temperature rise. Then divide by one thousand.',
        formula: 'ṁ = Q / (c · ΔT)',
        explain: `ṁ = ${NUC_REJECT} 000 kW / (${NUC.cp} × ${NUC.dT}) = ${(NUC_FLOW * 1000).toFixed(0)} kg/s = ${NUC_FLOW.toFixed(1)} m³/s.`,
      },
      {
        q: 'What do the control rods do inside the reactor?',
        kind: 'text', groups: [['absorb', 'absorbs', 'absorbing', 'absorption', 'capture', 'neutron', 'neutrons', 'slow the reaction', 'control the reaction']], need: 1,
        hint: 'They are made of a material that takes in neutrons.',
        explain: 'Control rods absorb neutrons. Pushed in, they slow the chain reaction; pulled out, power rises; dropped all at once, they shut the reactor down.',
      },
      {
        q: 'Why does the water in the primary loop not boil at over three hundred degrees?',
        kind: 'text', groups: [['pressure', 'pressurized', 'pressurised', 'pressurizer']], need: 1,
        hint: 'Think about the pressurizer.',
        explain: 'The primary loop is kept at about 155 bar by the pressurizer. At that pressure water boils only at about 345 °C.',
      },
    ],
    pass: 0.8,
    badge: 'Nuclear Plant Engineer',
    workDone: 'The shift engineer signs the plant performance report and sends it to the grid operator.',
  },
  {
    id: 'nuclear-safety',
    kind: 'meeting',
    title: 'Radiation Safety Meeting',
    place: { ...NUC_FRONT, radius: 25, label: 'Nuclear Power Plant (control room)' },
    brief: 'The safety officer of the Nuclear Power Plant calls a short meeting before the maintenance crew enters the controlled area. Go to the control room and answer her questions.',
    arrival: 'The safety officer is waiting. The meeting begins.',
    data: [
      { label: 'Source activity at start', value: `${RAD.A0} Bq, half-life ${RAD.half} h` },
      { label: 'Dose rate at 1 m from a point source', value: `${DOSE.D1} microsievert per hour` },
    ],
    questions: [
      {
        by: 'Safety Officer',
        q: 'Name two of the three basic ways to reduce a worker\'s radiation dose.',
        kind: 'text', groups: [['time', 'less time', 'short time'], ['distance', 'far', 'farther', 'further'], ['shield', 'shielding', 'screen', 'lead', 'concrete', 'barrier']], need: 2,
        hint: 'Time, distance and a third one: put something between you and the source.',
        explain: 'Spend less time near the source, stay far from it, and use shielding. The three together are the basic rule of radiation protection.',
      },
      {
        by: 'Safety Officer',
        q: `A source has an activity of ${RAD.A0} becquerel and a half-life of ${RAD.half} hours. What is its activity after ${RAD.t} hours, in becquerel?`,
        kind: 'number', answer: RAD_LEFT, tol: 0.05, unit: 'Bq',
        hint: `${RAD.t} hours is three half-lives. Halve the activity three times.`,
        formula: 'A = A₀ · (½)^(t / T½)',
        explain: `${RAD.t} / ${RAD.half} = ${RAD.t / RAD.half} half-lives, so A = ${RAD.A0} × (½)^${RAD.t / RAD.half} = ${RAD_LEFT.toFixed(0)} Bq.`,
      },
      {
        by: 'Safety Officer',
        q: `The dose rate is ${DOSE.D1} microsievert per hour at ${DOSE.r1} metre from a small source. What is the dose rate at ${DOSE.r2} metres, in microsievert per hour?`,
        kind: 'number', answer: DOSE_FAR, tol: 0.05, unit: 'µSv/h',
        hint: 'Dose rate falls with the square of the distance.',
        formula: 'D₂ = D₁ · (r₁ / r₂)²',
        explain: `D₂ = ${DOSE.D1} × (${DOSE.r1} / ${DOSE.r2})² = ${DOSE_FAR.toFixed(0)} µSv/h.`,
      },
      {
        by: 'Safety Officer',
        q: 'Which building is the last barrier that keeps radioactive material inside the plant?',
        kind: 'text', groups: [['containment', 'reactor building', 'dome']], need: 1,
        explain: 'The containment building, with its thick steel-lined concrete walls and dome, is the last barrier.',
      },
      {
        by: 'Safety Officer',
        q: 'If all outside electric power is lost, which machines start to keep the cooling pumps running?',
        kind: 'text', groups: [['diesel', 'emergency generator', 'standby generator', 'generators', 'generator']], need: 1,
        explain: 'The emergency diesel generators start within seconds and power the safety systems.',
      },
    ],
    pass: 0.6,
    badge: 'Radiation Safety Officer',
    workDone: 'The safety officer signs the work permit. The maintenance crew enters the controlled area.',
  },
  {
    id: 'offshore-field',
    kind: 'field',
    title: 'Offshore Production Report',
    place: { ...OFF_DECK, radius: 16, label: 'Offshore Platform (main deck)' },
    brief: 'The offshore platform must send its daily production and wind energy report ashore. Go to the Offshore Platform, climb the stair to the main deck, read the data and answer the questions.',
    arrival: 'You are on the main deck. Read the platform data.',
    data: [
      { label: 'Oil production', value: `${OFFS.bblDay.toLocaleString('en-US')} barrels per day` },
      { label: 'One barrel', value: `${OFFS.bbl} cubic metres` },
      { label: 'Wind turbines', value: `${OFFS.turbines} turbines, ${OFFS.rating} MW each, capacity factor ${OFFS.cf * 100} %` },
      { label: 'Water depth at the platform', value: `${OFFS.depth} m, sea water density ${OFFS.rho} kg per cubic metre` },
    ],
    questions: [
      {
        q: 'How much oil does the platform produce per day, in cubic metres?',
        kind: 'number', answer: OFF_M3, tol: 0.05, unit: 'm³/day',
        hint: 'Multiply the barrels by the volume of one barrel.',
        formula: 'V = barrels × 0.159',
        explain: `V = ${OFFS.bblDay} × ${OFFS.bbl} = ${OFF_M3.toFixed(0)} m³ per day.`,
      },
      {
        q: 'What is the average electric power of ONE wind turbine, in megawatts?',
        kind: 'number', answer: OFF_AVG, tol: 0.05, unit: 'MW',
        hint: 'The capacity factor is the share of the rated power that the turbine gives on average.',
        formula: 'P_avg = P_rated × capacity factor',
        explain: `P = ${OFFS.rating} × ${OFFS.cf} = ${OFF_AVG.toFixed(2)} MW.`,
      },
      {
        q: 'How much energy do the three turbines give in one year (8760 hours), in megawatt-hours?',
        kind: 'number', answer: OFF_YEAR, tol: 0.05, unit: 'MWh',
        hint: 'Average power of all turbines times the hours of a year.',
        formula: 'E = n × P_avg × 8760',
        explain: `E = ${OFFS.turbines} × ${OFF_AVG.toFixed(2)} × 8760 = ${OFF_YEAR.toFixed(0)} MWh.`,
      },
      {
        q: 'What is the water pressure (above atmospheric) on the sea bed under the platform, in kilopascals?',
        kind: 'number', answer: OFF_P, tol: 0.05, unit: 'kPa',
        hint: 'Pressure grows with depth: density times gravity times depth. Divide by 1000 for kilopascals.',
        formula: 'p = ρ · g · h',
        explain: `p = ${OFFS.rho} × ${OFFS.g} × ${OFFS.depth} = ${(OFF_P * 1000).toFixed(0)} Pa = ${OFF_P.toFixed(0)} kPa, about 4.5 bar.`,
      },
      {
        q: 'Why are blocks of metal, called anodes, fixed to the legs under the water?',
        kind: 'text', groups: [['corrosion', 'corrode', 'corrodes', 'rust', 'protect', 'protection', 'sacrificial', 'cathodic']], need: 1,
        hint: 'They dissolve instead of the steel.',
        explain: 'Sacrificial anodes corrode instead of the steel legs. This is cathodic protection against corrosion.',
      },
    ],
    pass: 0.8,
    badge: 'Offshore Engineer',
    workDone: 'The platform manager signs the daily report and sends it ashore by radio.',
  },
  {
    id: 'offshore-safety',
    kind: 'meeting',
    title: 'Offshore Safety Briefing',
    place: { ...OFF_DECK, radius: 16, label: 'Offshore Platform (main deck)' },
    brief: 'The offshore installation manager gives a safety briefing to new crew on the main deck of the platform. Climb the stair and answer her questions.',
    arrival: 'The installation manager is waiting. The briefing begins.',
    data: [
      { label: 'Highest wave crest expected', value: `${OFFS.crest} m above the still sea` },
      { label: 'Underside of the deck', value: `${OFFS.deckUnder} m above the still sea` },
      { label: 'Distance to the shore base', value: `${OFFS.dist} km, helicopter speed ${OFFS.speed} km/h` },
    ],
    questions: [
      {
        by: 'Installation Manager',
        q: 'How much clearance, called the air gap, is left between the highest wave crest and the underside of the deck, in metres?',
        kind: 'number', answer: OFF_GAP, tol: 0.05, unit: 'm',
        hint: 'Subtract the wave crest height from the deck underside height.',
        formula: 'air gap = deck underside − wave crest',
        explain: `${OFFS.deckUnder} − ${OFFS.crest} = ${OFF_GAP.toFixed(1)} m.`,
      },
      {
        by: 'Installation Manager',
        q: 'How long does the helicopter flight to the shore base take, in minutes?',
        kind: 'number', answer: OFF_FLIGHT, tol: 0.05, unit: 'min',
        hint: 'Time is distance divided by speed. Multiply hours by sixty.',
        formula: 't = d / v × 60',
        explain: `t = ${OFFS.dist} / ${OFFS.speed} × 60 = ${OFF_FLIGHT.toFixed(0)} min.`,
      },
      {
        by: 'Installation Manager',
        q: 'Name two ways to leave the platform in an emergency.',
        kind: 'text', groups: [['lifeboat', 'lifeboats', 'boat'], ['helicopter', 'helideck', 'air'], ['life raft', 'raft', 'rafts', 'vessel', 'ship']], need: 2,
        hint: 'Think of the orange boats on the east side, the helideck, and the supply vessel.',
        explain: 'People can leave by lifeboat, by helicopter, or be picked up by a vessel or life raft.',
      },
      {
        by: 'Installation Manager',
        q: 'Why is the flare boom so long and why is the gas burned there?',
        kind: 'text', groups: [['far', 'away', 'distance', 'heat'], ['safe', 'safety', 'pressure', 'relief', 'burn', 'burned']], need: 1,
        hint: 'Think of heat and of pressure relief.',
        explain: 'Excess gas from the pressure relief valves is burned safely, far from the people, because the flame is very hot.',
      },
      {
        by: 'Installation Manager',
        q: 'What heavy fluid in the well, together with a set of valves on top of it, stops a blowout?',
        kind: 'text', groups: [['mud', 'drilling mud', 'blowout preventer', 'bop', 'preventer']], need: 1,
        hint: 'The derrick pumps it down the drill pipe.',
        explain: 'Heavy drilling mud holds back the pressure of the reservoir, and the blowout preventer, a stack of valves, can seal the well.',
      },
    ],
    pass: 0.6,
    badge: 'Offshore Safety Officer',
    workDone: 'The installation manager signs your safety card. You may work on the platform.',
  },
];

export const MISSION_BY_ID: ReadonlyMap<string, Mission> = new Map(MISSIONS.map((m) => [m.id, m]));

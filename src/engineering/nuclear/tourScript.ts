import type { TourStop } from '../core/types';
import { nuclearVoice, type NuclearVoiceId } from '../../i18n/voice/nuclear.en';

const s = (id: NuclearVoiceId, partId: string | undefined, titleBn: string, az: number, el: number, dist: number, target?: [number, number, number], focus?: TourStop['focus']): TourStop => ({
  id,
  partId,
  titleBn,
  voiceId: id,
  text: nuclearVoice[id],
  shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target },
  focus,
});

/** N-1/N-2 tour: the whole site, the gate, the administration building, the checkpoint, the reactor, the primary loop, the secondary side, the cooling tower, spent fuel, emergency power, radiation zones, the control room and a plant summary. Camera azimuth 0 = camera on the south (+z) side looking north. */
export const NUCLEAR_TOUR: TourStop[] = [
  s('intro', undefined, 'The Nuclear Power Site at a Glance', 25, 38, 380, [0, 10, 0]),
  s('gate', 'gate', 'Main Gate & Security', 15, 14, 48, [0, 3, 98], [-8, 0, 94, 14, 7, 108]),
  s('admin', 'siteworks', 'Administration Building & Car Park', 205, 22, 95, [0, 4, 78], [-80, 0, 70, 90, 8, 92]),
  s('checkpoint', 'security', 'Protected Area Security Checkpoint', 160, 16, 48, [0, 3, 46], [-14, 0, 40, 14, 9, 52]),
  s('containment', 'reactor', 'Reactor Containment Building', 70, 18, 120, [-60, 20, -35], [-83, 0, -58, -37, 48, -12]),
  s('vessel', 'reactor', 'The Reactor Vessel', 90, 12, 44, [-60, 10, -35], [-64, 1, -39, -56, 18, -31]),
  s('rods', 'reactor', 'Fuel Core & Control Rods', 100, 20, 30, [-60, 12, -35], [-63, 4, -38, -57, 20, -32]),
  s('primary', 'primary', 'The Primary Loop', 80, 38, 70, [-58, 10, -36], [-76, 0, -52, -42, 24, -20]),
  s('steamgen', 'primary', 'Steam Generator', 75, 16, 38, [-48, 12, -29], [-52, 1, -33, -44, 24, -25]),
  s('pump', 'primary', 'Reactor Coolant Pump', 80, 20, 22, [-51, 4, -34], [-54, 0, -37, -48, 8, -31]),
  s('pressurizer', 'primary', 'Pressurizer', 40, 22, 34, [-63, 9, -46], [-66, 0, -49, -60, 18, -43]),
  s('steam', 'secondary', 'Main Steam Lines', 45, 24, 70, [-28, 26, -38], [-72, 20, -52, 12, 32, -20]),
  s('hall', 'secondary', 'The Turbine Hall', 5, 22, 85, [47, 8, -35], [14, 0, -50, 80, 22, -20]),
  s('turbine', 'secondary', 'HP and LP Steam Turbines', 8, 14, 42, [39, 11, -35], [21, 7, -39, 58, 16, -31]),
  s('generator', 'secondary', 'Generator and Transformer', 330, 12, 32, [72, 8, -35], [62, 0, -39, 90, 14, -30]),
  s('condenser', 'secondary', 'The Condenser', 10, 10, 30, [45, 4, -35], [31, 1, -38, 60, 8, -32]),
  s('feedwater', 'secondary', 'Feedwater System', 15, 14, 24, [24, 6, -25], [14, 0, -30, 34, 16, -21]),
  s('cooling', 'cooling', 'Cooling Water Circuit', 30, 20, 70, [74, 4, -48], [28, 0, -54, 100, 8, -43]),
  s('tower', 'cooling', 'The Cooling Tower', 10, 14, 120, [100, 30, -57], [83, 0, -75, 117, 55, -39]),
  s('intake', 'cooling', 'Make-up Water Intake', 95, 14, 34, [112, 2, -55], [104, 0, -61, 124, 6, -48]),
  s('fuelbuilding', 'fuel', 'Spent Fuel Building', 12, 24, 70, [-60, 6, 4], [-80, 0, -4, -40, 14, 20]),
  s('pool', 'fuel', 'The Spent Fuel Pool', 0, 30, 30, [-62, 3, 3], [-73, 0, -2, -51, 8, 8]),
  s('crane', 'fuel', 'Fuel Handling Crane', 20, 18, 22, [-62, 6, 3], [-70, 4, -3, -54, 10, 9]),
  s('casks', 'fuel', 'Dry Cask Storage', 340, 20, 42, [-105, 3, 8], [-120, 0, 0, -90, 8, 16]),
  s('diesel', 'edg', 'Emergency Diesel Generators', 180, 18, 52, [42, 4, 34], [15, 0, 28, 70, 10, 40]),
  s('zones', 'zones', 'Radiation Zones', 200, 20, 60, [-60, 2, -35], [-86, 0, -61, -34, 8, -9]),
  s('controlroom', 'control', 'Main Control Building', 90, 14, 38, [-20, 4, 6], [-32, 0, -3, -8, 9, 15]),
  s('panels', 'control', 'The Control Room Video Wall', 100, 6, 16, [-27, 3, 6], [-31, 1, -4, -22, 5, 16]),
  s('scram', 'control', 'The SCRAM Button', 70, 10, 10, [-24, 2, 5], [-27, 0, 3, -21, 4, 7]),
  s('summary', undefined, 'The Whole Plant', 20, 38, 330, [10, 10, -30]),
];

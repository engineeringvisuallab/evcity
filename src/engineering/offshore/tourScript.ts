import type { TourStop } from '../core/types';
import { offshoreVoice, type OffshoreVoiceId } from '../../i18n/voice/offshore.en';
import { DK, PL, TURBINES, SUBSEA_WELL } from './layout';

/** platform-local -> site-local */
const p = (x: number, y: number, z: number): [number, number, number] => [PL.x + x, y, PL.z + z];
/** focus box from platform-local min / max corners */
const fb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): [number, number, number, number, number, number] => [PL.x + x0, y0, PL.z + z0, PL.x + x1, y1, PL.z + z1];

const s = (id: OffshoreVoiceId, partId: string | undefined, title: string, az: number, el: number, dist: number, target?: [number, number, number], focus?: TourStop['focus']): TourStop => ({
  id,
  partId,
  titleBn: title,
  voiceId: id,
  text: offshoreVoice[id],
  shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target },
  focus,
});

const T2 = TURBINES[1];

/**
 * Tour: whole site, jacket, splash zone + anodes, sea-bed foundation (camera under water), deck, wells, derrick, separator, gas, oil, power, flare, living quarters + helideck, crane, boat landing, supply vessel,
 * risers, pipelines (under water), subsea well (under water), wind farm, turbine, monopile, cables, summary. Camera azimuth 0 = camera on the south (+z) side looking north, 90 = east.
 */
export const OFFSHORE_TOUR: TourStop[] = [
  s('intro', undefined, 'The Offshore Site at a Glance', 300, 26, 560, [20, 10, 20]),
  s('jacket', 'jacket', 'The Steel Jacket', 35, 8, 135, p(0, 0, 0), fb(-24, -46, -20, 24, 17, 22)),
  s('splash', 'jacket', 'Splash Zone and Anodes', 60, 10, 26, p(16.6, -2, 13.6), fb(13, -12, 10, 20, 8, 18)),
  s('foundation', 'jacket', 'Mudmats and Piles on the Sea Bed', 50, -4, 52, p(21, -41, 18), fb(14, -48, 10, 28, -36, 26)),
  s('deck', 'topsides', 'The Main Deck', 25, 36, 88, p(0, 22, 0), fb(-20, DK - 1.2, -16, 20, DK + 8, 16)),
  s('wells', 'process', 'Wells and Christmas Trees', 30, 24, 32, p(-9.5, DK + 2, 0), fb(-14.5, DK, -8, -4.5, DK + 5, 8)),
  s('derrick', 'process', 'The Drilling Derrick', 55, 12, 82, p(-9.5, DK + 22, 0), fb(-14, DK + 5, -5, -5, DK + 44, 5)),
  s('separator', 'process', 'The Three-Phase Separator', 350, 30, 30, p(6, DK + 3, -9), fb(0, DK, -12, 12, DK + 5, -4)),
  s('gas', 'process', 'Gas: Scrubber and Compressor', 350, 28, 32, p(14, DK + 3, -6), fb(10, DK, -12, 20, DK + 8, -1)),
  s('oil', 'process', 'Oil: the Export Pump', 350, 25, 26, p(6, DK + 1, -15), fb(1, DK, -21, 12, DK + 3, -12)),
  s('power', 'process', 'Gas Turbine Generators', 15, 20, 32, p(-5, DK + 3, 12), fb(-13, DK, 10, 3, DK + 10, 15)),
  s('flare', 'topsides', 'The Flare System', 95, 10, 100, p(-33, DK + 16, -28), fb(-46, DK, -43, -17, DK + 32, -13)),
  s('quarters', 'topsides', 'Living Quarters and Helideck', 100, 14, 58, p(15, DK + 8, 8), fb(5, DK, -3, 28, DK + 16, 20)),
  s('crane', 'topsides', 'The Pedestal Crane', 25, 14, 46, p(-17, DK + 9, 15), fb(-20, DK, 8, -10, DK + 28, 34)),
  s('landing', 'topsides', 'Boat Landing, Pontoon and Stair', 110, 20, 82, p(2, 8, 42), fb(-16, -6, 17, 14, DK + 1, 58)),
  s('vessel', 'vessel', 'The Supply Vessel', 60, 14, 62, p(-10, 5, 50), fb(-18, -5, 20, -2, 17, 82)),
  s('risers', 'jacket', 'The Export Risers', 180, 10, 46, p(8, 6, -20.5), fb(3, -46, -23, 13, DK + 2, -18)),
  s('pipelines', 'subsea', 'Pipelines on the Sea Bed', 0, 8, 62, [PL.x + 8, -41, -280], [PL.x - 4, -46, -296, PL.x + 16, -38, -250]),
  s('subsea', 'subsea', 'The Subsea Satellite Well', 40, 10, 42, [SUBSEA_WELL.x, -41, SUBSEA_WELL.z], [SUBSEA_WELL.x - 5, -46, SUBSEA_WELL.z - 5, SUBSEA_WELL.x + 5, -38, SUBSEA_WELL.z + 5]),
  s('windfarm', 'wind', 'The Wind Farm', 275, 9, 330, [170, 70, 20], [125, -46, -190, 235, 155, 215]),
  s('turbine', 'wind', 'Inside the Turbine: Nacelle and Rotor', 285, 14, 150, [T2.x, 90, T2.z], [T2.x - 60, 36, T2.z - 12, T2.x + 60, 154, T2.z + 12]),
  s('monopile', 'wind', 'The Monopile Foundation', 15, 10, 44, [T2.x, 8, T2.z], [T2.x - 7, -4, T2.z - 7, T2.x + 7, 24, T2.z + 8]),
  s('cable', 'jacket', 'The Power Cable and J-Tube', 90, 12, 46, p(23, 4, 6), fb(21, -46, 3, 26, DK, 9)),
  s('summary', undefined, 'The Whole Site', 330, 30, 600, [20, 10, 20]),
];

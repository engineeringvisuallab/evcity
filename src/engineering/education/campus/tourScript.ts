import type { TourStop } from '../../core/types';
import { campusVoice, type CampusVoiceId } from '../../../i18n/voice/campus.en';

type Focus = TourStop['focus'];
const s = (id: CampusVoiceId, partId: string | undefined, titleBn: string, az: number, el: number, dist: number, target?: [number, number, number], focus?: Focus): TourStop => ({
  id,
  partId,
  titleBn,
  voiceId: id,
  text: campusVoice[id],
  shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target },
  focus,
});

/**
 * Azimuth 0 = camera on the south (+z) side looking north, 90 = camera on the east side.
 * The tour walks in: gate -> administration -> quad -> lecture hall -> library -> workshop (lathes, mills, crane) -> materials lab (testing machine, other tests)
 * -> electrical lab (roof, wind turbine) -> hostels -> mess hall -> sports ground -> the access drive.
 * Focus boxes are local [minX, minY, minZ, maxX, maxY, maxZ] (same frame as campus/layout.ts).
 */
export const CAMPUS_TOUR: TourStop[] = [
  s('intro', undefined, 'The Engineering Institute at a Glance', 165, 36, 330, [0, 5, 0]),
  s('gate', 'gate', 'Main Gate', 190, 16, 55, [-90, 2, 82], [-100, 0, 76, -74, 7, 92]),
  s('admin', 'gate', 'Administration', 20, 20, 62, [-45, 3, 69], [-62, 0, 62, -28, 8, 76]),
  s('quad', 'gate', 'The Central Quad', 200, 38, 130, [0, 2, 12], [-45, 0, -22, 45, 4, 45]),
  s('lecture', 'lecture', 'Lecture Hall Block', 15, 18, 100, [0, 6, -45], [-32, 0, -61, 32, 12, -29]),
  s('library', 'library', 'Central Library', 20, 18, 85, [68, 6, -45], [48, 0, -60, 88, 12, -30]),
  s('dept', 'academic', 'Department Buildings', 10, 20, 95, [0, 5, -75], [-34, 0, -83, 34, 12, -67]),
  s('auditorium', 'academic', 'The Auditorium', 15, 20, 85, [70, 5, -75], [50, 0, -84, 90, 15.5, -66]),
  s('workshop', 'workshop', 'Mechanical Workshop', 12, 20, 95, [-101, 3, -62], [-129, 0, -75, -73, 9, -49]),
  s('lathe', 'workshop', 'Lathes', 10, 22, 38, [-100, 1.5, -70], [-126, 0, -71.5, -76, 2.6, -68.5]),
  s('mill', 'workshop', 'Milling Machines', 12, 24, 34, [-104, 1.5, -60], [-120, 0, -62, -88, 3.4, -58]),
  s('crane', 'workshop', 'The Overhead Crane', 14, 14, 62, [-101, 7, -62], [-129, 3, -75, -73, 9, -49]),
  s('matlab', 'matlab', 'Materials & Structures Lab', 12, 20, 95, [-101, 3, -26], [-129, 0, -38, -73, 9, -14]),
  s('utm', 'matlab', 'The Universal Testing Machine', 8, 18, 22, [-121, 2.5, -28], [-123, 0, -29.5, -119, 5.8, -26.5]),
  s('tests', 'matlab', 'Cube, Beam and Sieve Tests', 12, 20, 64, [-95, 1.5, -28], [-111, 0, -29.6, -79, 3.6, -26]),
  s('elab', 'elab', 'Electrical & Electronics Lab', 18, 26, 95, [-101, 4, 2], [-129, 0, -5, -73, 8, 9]),
  s('wind', 'elab', 'The Wind Turbine', 50, 16, 36, [-131, 10, -5], [-136, 0, -8, -126, 17, -3]),
  s('lake', 'lake', 'The Campus Lake', 15, 26, 75, [-103, 1, 30], [-134, 0, 13, -72, 5, 47]),
  s('hostel', 'hostel', 'Student Hostels', 90, 20, 110, [108, 6, -50], [94, 0, -80, 124, 13.5, -22]),
  s('mess', 'hostel', 'Mess Hall', 85, 20, 48, [108, 2, -10], [94, 0, -17, 122, 8.4, -3]),
  s('mosque', 'community', 'The Central Mosque', 20, 22, 80, [62, 6, -10], [52, 0, -20, 76, 18.5, 6]),
  s('medical', 'community', 'The Medical Centre', 20, 20, 40, [83, 2, -10], [76, 0, -16, 90, 5.5, 2]),
  s('student', 'community', 'Student Centre and Bank', 190, 22, 60, [10, 3, 71], [-14, 0, 65, 38, 7.5, 82]),
  s('minar', 'community', 'Shaheed Minar and the Pond', 10, 18, 70, [78, 2, 73], [40, 0, 62, 110, 10.5, 84]),
  s('bus', 'community', 'The Campus Bus', 30, 16, 40, [-27, 2, 50], [-33, 0, 46, -21, 4, 51]),
  s('sports', 'sports', 'Sports Ground', 170, 30, 100, [87, 1, 26], [52, 0, 5, 122, 15.5, 47]),
  s('drive', 'drive', 'The Access Drive', 0, 24, 120, [-90, 1, 140], [-102, 0, 88, -78, 5, 186]),
];

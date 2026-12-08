import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart, TourStop } from '../../core/types';
import { resolveOptions } from '../../core/options';
import { collectSolids } from '../../core/solids';
import { createMaterials } from '../../core/materials';
import { Site } from '../../core/Site';
import { AnimSet } from '../../core/anim';
import { makeLabel } from '../../core/Labels';
import { PAD, SITE } from './layout';
import { wasteVoice, type WasteVoiceId } from '../../../i18n/voice/waste.en';
import { buildGate } from './parts/gate';
import { buildAdmin } from './parts/admin';
import { buildReceiving } from './parts/receiving';
import { buildRecycling } from './parts/recycling';
import { buildWte } from './parts/wte';
import { buildOrganics } from './parts/organics';
import { buildLandfill } from './parts/landfill';
import { buildDrive } from './parts/drive';

/** Floating name tags: [text, x, y, z] (local metres). */
const LABELS: [string, number, number, number][] = [
  ['Main Gate', 0, 11, 96],
  ['Weighbridge', -9, 6, 90],
  ['Wheel Wash', 9, 5, 57],
  ['Administration', -70, 11, 88],
  ['Environmental Lab', 70, 8, 88],
  ['Tipping Hall', -85, 17, -64],
  ['Recycling Plant', -85, 13, -8],
  ['Trommel', -107, 8, -18],
  ['Sorting Line', -85, 5, -12],
  ['Baler', -54, 6, -12],
  ['Material Bays', -83, 7, 23],
  ['Fire Water Tank', -140, 10, 38],
  ['Waste-to-Energy Plant', 80, 34, -14],
  ['Bunker Hall', 41.5, 18, -14],
  ['Boiler House', 68, 33, -14],
  ['Turbine Hall', 92.5, 15, -17],
  ['Flue Gas Cleaning', 120, 20, -22],
  ['Stack 45 m', 126, 50, -8],
  ['Cooling Tower', 141, 17, -14],
  ['Switchyard', 140, 10, 5],
  ['Compost Yard', 60, 4, 37],
  ['Biogas Digesters', 123, 18, 38],
  ['Sanitary Landfill', 73, 14, -68],
  ['Working Face', 46, 8, -68],
  ['Landfill Gas Wells', 86, 14, -68],
  ['Leachate Pond', 136, 6, -78],
  ['Leachate Treatment', 132, 6, -50],
  ['Gas Flare', 151, 12, -52],
];

// Voiced tour (W5): 24 stops, the English lines are in src/i18n/voice/waste.en.ts (key = stop id = voiceId).
const stop = (id: WasteVoiceId, partId: string | undefined, titleBn: string, az: number, el: number, dist: number, target?: [number, number, number], focus?: TourStop['focus']): TourStop => ({
  id, partId, titleBn, voiceId: id, text: wasteVoice[id], shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target }, focus,
});
const WASTE_TOUR: TourStop[] = [
  stop('waste-intro', undefined, 'The Waste Management Complex', 165, 36, 330, [0, 5, 0]),
  stop('waste-gate', 'gate', 'Main Gate', 190, 14, 70, [0, 3, 92], [-14, 0, 84, 14, 8, 104]),
  stop('waste-weigh', 'gate', 'The Weighbridge', 20, 20, 40, [-9, 1, 90], [-13, 0, 82, -4, 4, 98]),
  stop('waste-wash', 'gate', 'The Wheel Wash', 20, 20, 36, [9, 1, 57], [3, 0, 51, 15, 2, 63]),
  stop('waste-hall', 'receiving', 'The Tipping Hall', 90, 20, 95, [-85, 4, -64], [-120, 0, -84, -50, 14, -44]),
  stop('waste-trommel', 'recycling', 'The Trommel', 10, 22, 36, [-107, 4, -17], [-114, 2, -21, -100, 7, -14]),
  stop('waste-sorting', 'recycling', 'The Sorting Line', 8, 20, 50, [-85, 2, -12], [-100, 0, -17, -70, 4.5, -7]),
  stop('waste-baler', 'recycling', 'The Baler', 25, 22, 30, [-55, 2, -12], [-60, 0, -14, -50, 4, -9]),
  stop('waste-bays', 'recycling', 'The Material Bays', 10, 24, 75, [-83, 2, 23], [-120, 0, 16, -48, 5, 31]),
  stop('waste-wte', 'wte', 'The Waste-to-Energy Plant', 20, 26, 170, [80, 8, -14], [28, 0, -30, 128, 46, 10]),
  stop('waste-bunker', 'wte', 'The Bunker Hall', 10, 22, 60, [41.5, 5, -14], [28, 0, -28, 55, 15, 10]),
  stop('waste-boiler', 'wte', 'The Boiler House', 20, 20, 70, [68, 12, -14], [56, 0, -28, 80, 31, 0]),
  stop('waste-turbine', 'wte', 'The Turbine Hall', 8, 18, 45, [92.5, 3, -17], [81, 0, -28, 104, 12, -6]),
  stop('waste-stack', 'wte', 'Gas Cleaning and the Stack', 15, 22, 95, [118, 18, -14], [106, 0, -30, 146, 47, -4]),
  stop('waste-compost', 'organics', 'The Compost Yard', 10, 26, 70, [60, 2, 37], [28, 0, 22, 92, 6, 52]),
  stop('waste-biogas', 'organics', 'The Biogas Plant', 15, 24, 70, [123, 5, 38], [104, 0, 24, 150, 14, 54]),
  stop('waste-landfill', 'landfill', 'The Sanitary Landfill', 200, 32, 150, [73, 4, -68], [30, 0, -100, 116, 11, -36]),
  stop('waste-liner', 'landfill', 'The Liner System', 250, 22, 55, [40, 1, -68], [32, 0, -86, 58, 3, -50]),
  stop('waste-face', 'landfill', 'The Working Face', 230, 26, 60, [48, 3, -68], [36, 0, -86, 60, 6, -50]),
  stop('waste-gaswells', 'landfill', 'Landfill Gas Wells and the Flare', 160, 30, 90, [100, 8, -60], [64, 0, -90, 156, 12, -44]),
  stop('waste-leachate', 'landfill', 'Leachate Pond and Treatment', 160, 30, 70, [136, 2, -70], [120, 0, -95, 150, 6, -45]),
  stop('waste-drive', 'drive', 'The Access Drive', 0, 28, 110, [-8, 1, 132], [-34, 0, 104, 18, 2, 165]),
  stop('waste-admin', 'admin', 'Administration', 20, 20, 60, [-70, 3, 88], [-87, 0, 81, -53, 8, 95]),
  stop('waste-lab', 'admin', 'Environmental Laboratory', 20, 20, 50, [70, 2, 88], [56, 0, 81, 84, 5.5, 95]),
];

export function createWaste(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', PAD.maxX);
  const mats = createMaterials();
  const site = new Site(SITE, PAD);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = 'waste';
  const parts: InfraPart[] = [buildGate(mats, anim), buildAdmin(mats), buildReceiving(mats, anim), buildRecycling(mats, anim), buildWte(mats, anim), buildOrganics(mats, anim), buildLandfill(mats, anim), buildDrive(mats, opts.groundY)];
  for (const p of parts) root.add(p.group);
  anim.update(0); // put the moving things (trucks, loader, forklift) on their first positions before the first frame
  root.add(site.buildGround(mats.concrete, opts.skirtDepth, mats.concreteDark));

  const labels = new THREE.Group();
  labels.name = 'labels';
  for (const [text, x, y, z] of LABELS) {
    const tag = makeLabel(text);
    tag.position.set(x, y, z);
    labels.add(tag);
  }
  root.add(labels);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const mat = o.material as THREE.Material;
      o.castShadow = !mat.transparent;
      o.receiveShadow = true;
    }
  });
  root.updateWorldMatrix(true, true);

  return {
    id: 'waste',
    narrationLang: 'en',
    nameBn: 'Waste Management Complex',
    category: 'civil',
    root,
    parts,
    tour: WASTE_TOUR,
    legend: [],
    footprint: { width: SITE.maxX - SITE.minX, depth: SITE.maxZ - SITE.minZ },
    solids: () => collectSolids(root),
    update: (dt) => anim.update(dt),
    setLabelsVisible: (v) => {
      labels.visible = v;
    },
    dispose: () => {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
      });
      Object.values(mats.pipe).forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, m]) => {
        if (k !== 'pipe') (m as THREE.Material).dispose();
      });
      anim.dispose();
    },
  };
}

export const wasteDef: InfrastructureDef = {
  id: 'waste',
  nameBn: 'Waste Management Complex',
  category: 'civil',
  create: (o) => createWaste(o),
};

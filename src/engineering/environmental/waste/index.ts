import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart, TourStop } from '../../core/types';
import { resolveOptions } from '../../core/options';
import { collectSolids } from '../../core/solids';
import { createMaterials } from '../../core/materials';
import { Site } from '../../core/Site';
import { AnimSet } from '../../core/anim';
import { makeLabel } from '../../core/Labels';
import { PAD, SITE } from './layout';
import { buildGate } from './parts/gate';
import { buildAdmin } from './parts/admin';
import { buildReceiving } from './parts/receiving';
import { buildRecycling } from './parts/recycling';
import { buildWte } from './parts/wte';
import { buildOrganics } from './parts/organics';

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
];

// W1 - W3 tour: 18 stops with inline text (the menu needs at least 5). The full voiced tour comes in step W5.
const stop = (id: string, partId: string | undefined, titleBn: string, az: number, el: number, dist: number, text: string, target?: [number, number, number], focus?: TourStop['focus']): TourStop => ({
  id, partId, titleBn, voiceId: id, text, shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target }, focus,
});
const WASTE_TOUR: TourStop[] = [
  stop('waste-intro', undefined, 'The Waste Management Complex', 165, 36, 330, 'This complex takes the solid waste of the city and turns it into something useful. Recyclables are sorted and sold, waste burns to make electricity, food waste becomes compost and biogas, and only what is left is buried safely.', [0, 5, 0]),
  stop('waste-gate', 'gate', 'Main Gate', 190, 14, 70, 'Every truck enters through this gate in the left lane and leaves in the right lane. The gate house keeps a record of each vehicle.', [0, 3, 92], [-14, 0, 84, 14, 8, 104]),
  stop('waste-weigh', 'gate', 'The Weighbridge', 20, 20, 40, 'A loaded truck stops on the weighbridge. Load cells under the steel platform weigh it. The truck is weighed again when it leaves empty, and the difference is the weight of the waste it brought.', [-9, 1, 90], [-13, 0, 82, -4, 4, 98]),
  stop('waste-wash', 'gate', 'The Wheel Wash', 20, 20, 36, 'Trucks that have been on the waste area drive through the water trough, and spray bars wash the mud and waste off the wheels, so the public road stays clean.', [9, 1, 57], [3, 0, 51, 15, 2, 63]),
  stop('waste-hall', 'receiving', 'The Tipping Hall', 90, 20, 95, 'Collection trucks back onto the tipping apron and tip their load into the hall. A wheel loader pushes the heap together and feeds the infeed hopper. Big items such as sofas and tyres are pulled out here by hand.', [-85, 4, -64], [-120, 0, -84, -50, 14, -44]),
  stop('waste-trommel', 'recycling', 'The Trommel', 10, 22, 36, 'The infeed conveyor lifts the waste into the trommel, a big rotating drum with holes in its wall. Small pieces, mainly food waste, fall through the holes and go to composting. The larger pieces travel on to the sorting line.', [-107, 4, -17], [-114, 2, -21, -100, 7, -14]),
  stop('waste-sorting', 'recycling', 'The Sorting Line', 8, 20, 50, 'Workers stand on both sides of the sorting belt and pick out plastic, paper and metal by hand. A magnet over the belt lifts the steel cans, and an eddy current drum throws aluminium cans out of the stream.', [-85, 2, -12], [-100, 0, -17, -70, 4.5, -7]),
  stop('waste-baler', 'recycling', 'The Baler', 25, 22, 30, 'Loose plastic, paper and metal are bulky. The baler squeezes them with a hydraulic ram into tight bales, so one truck can carry much more to the buyers who recycle them.', [-55, 2, -12], [-60, 0, -14, -50, 4, -9]),
  stop('waste-bays', 'recycling', 'The Material Bays', 10, 24, 75, 'Each material has its own bay: plastic, paper, metal and glass. A forklift carries the bales from the baler to the bays. Recycling saves energy and raw material, and it keeps waste out of the landfill.', [-83, 2, 23], [-120, 0, 16, -48, 5, 31]),
  stop('waste-wte', 'wte', 'The Waste-to-Energy Plant', 20, 26, 170, 'Waste that cannot be recycled is burned here at about eight hundred and fifty degrees. The heat boils water into steam, the steam spins a turbine, and a generator makes electricity. Burning also shrinks the waste to about a tenth of its volume.', [80, 8, -14], [28, 0, -30, 128, 46, 10]),
  stop('waste-bunker', 'wte', 'The Bunker Hall', 10, 22, 60, 'Trucks tip the waste into the bunker, a deep storage pit. A crane with a grab mixes the waste so that it burns evenly, and lifts it into the furnace hopper.', [41.5, 5, -14], [28, 0, -28, 55, 15, 10]),
  stop('waste-boiler', 'wte', 'The Boiler House', 20, 20, 70, 'In the furnace the waste burns on a moving grate. The hot gas passes through boiler tubes full of water, and the steam collects in the drum on the roof. The ash falls to the bottom, where the metal is picked out and the rest is used for road base.', [68, 12, -14], [56, 0, -28, 80, 31, 0]),
  stop('waste-turbine', 'wte', 'The Turbine Hall', 8, 18, 45, 'Steam from the boiler spins the turbine at three thousand turns a minute, which is exactly right for a fifty hertz generator. The generator makes the electricity, and the condenser turns the used steam back into water.', [92.5, 3, -17], [81, 0, -28, 104, 12, -6]),
  stop('waste-stack', 'wte', 'Gas Cleaning and the Stack', 15, 22, 95, 'Before the gas leaves, it is cleaned. Lime neutralises the acid gases, activated carbon takes out dioxins and mercury, and bag filters catch the dust. The white cloud above the stack is mostly water vapour. The cooling tower beside it gives back the waste heat of the steam.', [118, 18, -14], [106, 0, -30, 146, 47, -4]),
  stop('waste-compost', 'organics', 'The Compost Yard', 10, 26, 70, 'Food and garden waste is piled in long rows called windrows. A turner drives along each row to mix in air. For eight to twelve weeks the heap stays at fifty five to sixty five degrees, which kills germs, and it turns into compost for farms.', [60, 2, 37], [28, 0, 22, 92, 6, 52]),
  stop('waste-biogas', 'organics', 'The Biogas Plant', 15, 24, 70, 'Wet food waste goes into sealed tanks without air. Bacteria break it down and give off biogas, which is mostly methane. A gas engine burns it to make electricity and heat, and the flare burns any extra. What is left is a fertiliser.', [123, 5, 38], [104, 0, 24, 150, 14, 54]),
  stop('waste-admin', 'admin', 'Administration', 20, 20, 60, 'The administration building has the offices, the control room and the records of every load. Engineers plan the daily work here.', [-70, 3, 88], [-87, 0, 81, -53, 8, 95]),
  stop('waste-lab', 'admin', 'Environmental Laboratory', 20, 20, 50, 'The laboratory tests water from the leachate pond and the wells, and the air at the stack. The results show whether the plant is clean and safe for its neighbours.', [70, 2, 88], [56, 0, 81, 84, 5.5, 95]),
];

export function createWaste(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', PAD.maxX);
  const mats = createMaterials();
  const site = new Site(SITE, PAD);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = 'waste';
  const parts: InfraPart[] = [buildGate(mats, anim), buildAdmin(mats), buildReceiving(mats, anim), buildRecycling(mats, anim), buildWte(mats, anim), buildOrganics(mats, anim)];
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

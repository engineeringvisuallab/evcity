import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart, TourStop } from '../../core/types';
import { resolveOptions } from '../../core/options';
import { collectSolids } from '../../core/solids';
import { createMaterials } from '../../core/materials';
import { Site } from '../../core/Site';
import { makeLabel, makeSign } from '../../core/Labels';
import { AnimSet } from '../../core/anim';
import { box, cyl, building, road, lightPole } from '../../core/prims';
import { createExtra } from './parts/helpers';
import { buildDrilling } from './parts/drilling';
import { buildInsitu } from './parts/insitu';
import { buildSlope } from './parts/slope';
import { buildFoundation } from './parts/foundation';
import { buildLab } from './parts/lab';

/**
 * GEOTECHNICAL SITE (EVCity, Step G1 = site shell). Stands inside the engineering area 'eng-geotech' (hill, west of the map).
 * Local frame: x east, z south, origin = pad centre, ground y = 0, yaw 0. Pad 240 x 170 m. The entrance is on the EAST side (local +x),
 * in line with the east gate of the area fence (ENGINEERING_GATES).
 *
 * G1 built the shell, G2 fills Z1 (parts/drilling.ts) and Z2 (parts/insitu.ts), G3 fills Z3 (parts/slope.ts) and Z4 (parts/foundation.ts), G4 builds the soil laboratory (parts/lab.ts) and animates the SPT hammer, the CPT push head and the sieve shaker. G1 shell: the entrance road, the gatehouse and site office, a yard road and FOUR ZONE SLABS that the next steps fill:
 *   Z1 drilling and sampling yard (G2) | Z2 in-situ testing: CPT + plate load (G2) | Z3 slope and retaining wall (G3) | Z4 foundation test pit (G3)
 *   and the soil lab pad (G4) beside the office.
 */
const NAME = 'Geotechnical Engineering Site';
export const GEOTECH_PAD = { minX: -120, maxX: 120, minZ: -85, maxZ: 85 };
const SITE = { minX: -121, maxX: 121, minZ: -86, maxZ: 86 };

/** The zone slabs (centre x, z, size w x d). The later steps build on these exact rectangles. */
export const GEOTECH_ZONES = {
  drilling: { id: 'Z1', x: -62, z: -45, w: 70, d: 50 },
  insitu: { id: 'Z2', x: -62, z: 45, w: 70, d: 50 },
  slope: { id: 'Z3', x: 28, z: -45, w: 80, d: 50 },
  pit: { id: 'Z4', x: 28, z: 45, w: 80, d: 50 },
  lab: { id: 'LAB', x: 92, z: 40, w: 22, d: 16 },
} as const;

const LABELS: [string, number, number, number, number?][] = [
  ['Geotechnical engineering site', 100, 12, -4, 1.2],
  ['Gatehouse', 112, 5.2, -8, 0.8],
  ['Site office', 94, 6, -40, 0.8],
  ['Z1 Drilling and sampling yard', -62, 12, -22, 0.9],
  ['SPT drilling rig (tripod)', -80, 11, -45, 0.8],
  ['Soil profile and borehole log', -48, 7.5, -58, 0.8],
  ['Core sample trays', -45, 3.2, -28, 0.7],
  ['Water tank and mud pump', -90, 4.5, -30, 0.7],
  ['Z2 In-situ testing (CPT, plate load)', -62, 12, 24, 0.9],
  ['CPT truck and push frame', -84, 7, 38, 0.8],
  ['Plate load test', -48, 7, 52, 0.8],
  ['Data hut', -36, 5.2, 30, 0.7],
  ['Z3 Slope and retaining wall', 28, 16, -22, 0.9],
  ['Unstable slope: cracks and slip surface', 6, 14, -59, 0.8],
  ['Slope monitoring: inclinometer, piezometer, prisms', 14, 11.5, -52, 0.7],
  ['Retaining wall (cantilever, reinforced concrete)', 7, 8.5, -30, 0.8],
  ['Soil nail wall', 45, 11.5, -59, 0.8],
  ['Z4 Foundations', 28, 15, 24, 0.9],
  ['Foundation soil bin (soil shown see-through)', 28, 14, 62, 0.8],
  ['Trial pit with shoring', 55, 4, 32, 0.7],
  ['Soil laboratory', 92, 6.2, 40, 0.9],
  ['Sieve shaker', 85.5, 3.4, 45.5, 0.6],
  ['Triaxial cell', 96.2, 3.4, 45.5, 0.6],
  ['Direct shear', 93.3, 3.0, 45.5, 0.6],
  ['Consolidation frame', 100, 3.0, 45.5, 0.6],
  ['Drying oven', 83.4, 2.6, 37.5, 0.6],
];

const stop = (id: string, partId: string, title: string, text: string, az: number, el: number, dist: number, target: [number, number, number]): TourStop => ({ id, partId, titleBn: title, voiceId: id, text, shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target } });
const TOUR: TourStop[] = [
  stop('intro', 'yard', 'The geotechnical site', 'This is the geotechnical engineering site. Geotechnical engineers study the soil and rock under a building, a road or a dam before anything is built. The site has four working zones and a soil laboratory.', 120, 38, 230, [0, 0, 0]),
  stop('gate', 'office', '1. Gatehouse and site office', 'Every visitor reports at the gatehouse. The site office keeps the borehole logs and the test records of the site.', 70, 22, 60, [102, 3, -20]),
  stop('zones', 'yard', '2. The four zones', 'Zone one is for drilling and soil sampling. Zone two is for tests done in the ground itself. Zone three shows a slope with a retaining wall. Zone four is an open test pit for foundations.', 200, 45, 190, [-10, 0, 0]),
  stop('drill', 'drilling', '3. SPT drilling rig', 'This tripod rig does the standard penetration test. A heavy hammer is lifted by the rope and dropped on the rod. The engineer counts the blows needed to drive the sampler a fixed distance into the soil. This count, the N value, tells how dense or how stiff the soil is.', 150, 18, 38, [-80, 4, -45]),
  stop('profile', 'drilling', '4. Soil profile and core trays', 'The column shows the layers found in a borehole: topsoil, clay, sand, gravel and weathered rock. The core trays keep the samples in the order they came out, so the engineer can draw the borehole log.', 200, 18, 30, [-47, 2, -43]),
  stop('cpt', 'insitu', '5. CPT truck', 'The CPT truck pushes a steel rod with a cone at its tip into the ground at a steady speed. Sensors measure the resistance at the tip and along the sleeve every second, so a continuous soil profile is recorded without taking samples.', 150, 20, 34, [-84, 3, 38]),
  stop('plate', 'insitu', '6. Plate load test', 'A steel plate rests on the soil. A hydraulic jack pushes it down against a beam held by heavy concrete blocks. Dial gauges measure how far the plate settles under each load. The result gives the bearing capacity and the settlement of the soil.', 160, 20, 30, [-48, 3, 52]),
  stop('slope', 'slope', '7. Slope stability', 'This embankment is steeper than the soil can stand. The dark cracks at the top and the red arc show where a landslide starts to slide along a curved surface. Engineers watch the movement with an inclinometer tube, a piezometer that measures the water in the soil, and survey prisms.', 15, 16, 55, [6, 4, -59]),
  stop('wall', 'slope', '8. Retaining wall', 'A reinforced concrete cantilever wall holds the soil on one side. Look at the cross section at the south end: gravel behind the wall and a pipe at its foot carry the water away, because water pressure is the main enemy of a retaining wall. The small holes in the wall are weep holes.', 10, 16, 40, [7, 3, -30]),
  stop('nail', 'slope', '9. Soil nail wall', 'Here a steep cut is held by steel bars called soil nails, drilled into the soil and covered with sprayed concrete. The square plates are the nail heads. The nails tie the soil mass together so it behaves like one block.', 60, 15, 45, [50, 4, -59]),
  stop('bins', 'foundation', '10. Foundation soil bin', 'The glass bin shows the soil layers under three kinds of foundation. A single footing and a raft spread the load near the surface. Piles pass through the weak layers and rest on rock. The engineer chooses by the soil profile.', 180, 15, 50, [28, 4, 62]),
  stop('pit', 'foundation', '11. Trial pit', 'A trial pit lets the engineer look at the soil with their own eyes. Timber walls and struts keep the sides from caving in. Nobody works in a pit without shoring and a ladder. This is a model of a shored pit standing on the slab.', 200, 18, 22, [55, 1, 32]),
  stop('lab', 'lab', '12. Soil laboratory', 'Samples from the field are tested here. The sieve shaker sorts the soil by grain size, the oven dries a sample to find its water content, and the liquid limit device shows how the clay behaves with water. The direct shear, triaxial and consolidation machines measure the strength and the settlement of the soil. These numbers go into the design of the foundation.', 180, 20, 30, [92, 2, 41]),
];

export function createGeotech(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', GEOTECH_PAD.maxX);
  const mats = createMaterials();
  const site = new Site(SITE, GEOTECH_PAD);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = 'geotech';
  const yard = new THREE.Group();
  yard.name = 'yard';
  const office = new THREE.Group();
  office.name = 'office';
  const drilling = new THREE.Group();
  drilling.name = 'drilling';
  const insitu = new THREE.Group();
  insitu.name = 'insitu';
  const slope = new THREE.Group();
  slope.name = 'slope';
  const foundation = new THREE.Group();
  foundation.name = 'foundation';
  const lab = new THREE.Group();
  lab.name = 'lab';
  root.add(yard, office, drilling, insitu, slope, foundation, lab);
  const extra = createExtra();
  const parts: InfraPart[] = [
    { id: 'yard', nameBn: 'Roads and the four test zones', group: yard },
    { id: 'office', nameBn: 'Gatehouse and site office', group: office },
    { id: 'drilling', nameBn: 'Z1 Drilling and sampling yard', group: drilling },
    { id: 'insitu', nameBn: 'Z2 In-situ testing', group: insitu },
    { id: 'slope', nameBn: 'Z3 Slope and retaining wall', group: slope },
    { id: 'foundation', nameBn: 'Z4 Foundations and trial pit', group: foundation },
    { id: 'lab', nameBn: 'Soil laboratory', group: lab },
  ];
  root.add(site.buildGround(mats.gravel, opts.skirtDepth, mats.concreteDark));

  // roads: entrance spine along z = 0 (east edge to the far west zones) + two cross roads to the zone pairs
  road(yard, mats.asphalt, 120, 0, -100, 0, 8);
  road(yard, mats.asphalt, -62, -22, -62, 22, 6); // between Z1 and Z2
  road(yard, mats.asphalt, 28, -22, 28, 22, 6); // between Z3 and Z4
  for (let x = 116; x >= -96; x -= 8) box(yard, 3, 0.02, 0.2, mats.white, x, 0.06, 0); // dashed centre line
  // zone slabs with yellow edge lines (the later steps stand on these)
  for (const z of [GEOTECH_ZONES.drilling, GEOTECH_ZONES.insitu, GEOTECH_ZONES.slope, GEOTECH_ZONES.pit]) {
    box(yard, z.w, 0.04, z.d, mats.concrete, z.x, 0.06, z.z);
    for (const s of [-1, 1]) {
      box(yard, z.w, 0.02, 0.3, mats.yellow, z.x, 0.1, z.z + (s * (z.d - 0.6)) / 2);
      box(yard, 0.3, 0.02, z.d, mats.yellow, z.x + (s * (z.w - 0.6)) / 2, 0.1, z.z);
    }
    const sign = makeSign(`${z.id}`, 3, 1.2);
    sign.position.set(z.x, 2.6, z.z + z.d / 2 - 1);
    const post = new THREE.Group();
    post.add(sign);
    yard.add(post);
    cyl(yard, 0.1, 2.6, mats.steel, z.x - 1.4, 0, z.z + z.d / 2 - 1.1, 8);
    cyl(yard, 0.1, 2.6, mats.steel, z.x + 1.4, 0, z.z + z.d / 2 - 1.1, 8);
  }
  // the lab pad (the lab hut is built in G4)
  box(yard, GEOTECH_ZONES.lab.w, 0.04, GEOTECH_ZONES.lab.d, mats.concreteDark, GEOTECH_ZONES.lab.x, 0.06, GEOTECH_ZONES.lab.z);
  // small parking bay beside the entrance road
  box(yard, 22, 0.04, 8, mats.asphalt, 100, 0.06, 14);
  for (let i = 0; i < 5; i++) box(yard, 0.15, 0.02, 6, mats.white, 91 + i * 4.5, 0.1, 14);
  // street lights along the spine
  for (let x = 100; x >= -80; x -= 36) lightPole(yard, mats, x, -7, 1);

  // gatehouse (north of the entrance road) with a barrier arm; the road itself stays open
  building(office, mats, { x: 112, z: -8, w: 5, d: 4, h: 3, door: 'S' });
  cyl(office, 0.15, 1.1, mats.steel, 114, 0, 4.5, 8);
  box(office, 0.12, 0.12, 4, mats.red, 114, 1.0, 2.5);
  // site office: records of boreholes and tests
  building(office, mats, { x: 94, z: -40, w: 18, d: 9, h: 3.4, door: 'S' });
  box(office, 4, 0.1, 2, mats.yellow, 94, 0.2, -34); // doorstep marking

  // G2: Z1 and Z2 equipment
  buildDrilling(drilling, mats, extra, anim);
  buildInsitu(insitu, mats, anim);
  // G3: Z3 and Z4 (the slope and the nail wall are extruded shapes: their collision comes from slopeSolids)
  const slopeSolids = buildSlope(slope, mats, extra);
  buildFoundation(foundation, mats, extra);
  // G4: the soil laboratory
  buildLab(lab, mats, extra, anim);

  const labels = new THREE.Group();
  labels.name = 'labels';
  for (const [text, x, y, z, sc] of LABELS) {
    const tag = makeLabel(text, sc ?? 1);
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
  const solids = collectSolids(root);
  return {
    id: 'geotech',
    nameBn: NAME,
    category: 'civil',
    narrationLang: 'en',
    root,
    parts,
    tour: TOUR,
    legend: [],
    footprint: { width: 242, depth: 172 },
    solids: () => [...solids, ...slopeSolids],
    setLabelsVisible: (v) => { labels.visible = v; },
    update: (dt) => anim.update(dt),
    dispose: () => {
      root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose(); });
      Object.values(mats.pipe).forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, m]) => { if (k !== 'pipe') (m as THREE.Material).dispose(); });
      extra.dispose();
      anim.dispose();
    },
  };
}

export const geotechDef: InfrastructureDef = { id: 'geotech', nameBn: NAME, category: 'civil', create: (o) => createGeotech(o) };

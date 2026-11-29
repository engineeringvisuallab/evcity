import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart, TourStop } from '../../core/types';
import { resolveOptions } from '../../core/options';
import type { SolidShape } from '../../core/solids';
import { createMaterials } from '../../core/materials';
import { Site } from '../../core/Site';
import { makeLabel } from '../../core/Labels';
import { AnimSet } from '../../core/anim';
import { box } from '../../core/prims';
import { buildWells, WELLS, RIG_PAD } from './wells';
import { buildProcessing } from './processing';
import { buildStorage, EXPORT } from './storage';
import { buildAccess, GATE } from './access';
import { buildActivity } from './activity';
import { buildOffice, GATEHOUSE, ADMIN, CONTROL, FIRE_TANK, PUMPHOUSE, WINDSOCK, ASSEMBLY } from './office';

/**
 * NATURAL GAS FIELD (EVCity GAS-1): the level pad and the SITE PLAN of the gas field inside the engineering area 'eng-gasfield'.
 * Local frame = world axes (yaw 0): x east, z south, floor = 0. Pad 300 x 330 m (InfraSites 'gas', centre world (-3462, 2425)).
 * The pad stands on the flat west part of the area; the hill is cut back on its east edge. The entrance is on the SOUTH side (local +z).
 *
 * GAS-1 only lays out the ground: the roads and the four working zones (marked on the ground, no equipment yet). Later steps fill the zones:
 *   WELL FIELD (north-west)       GAS-2  well pads, wellheads, drilling rig
 *   PROCESSING (middle, east)     GAS-3  separator, dehydration, compressors, pipe racks
 *   STORAGE + FLARE (north-east)  GAS-4  condensate tanks, metering station, export pipeline, flare stack
 *   GATE + OFFICE (south-west)   GAS-5  gatehouse, control room, fire pump (the south-east corner stays gravel for parking)
 */
const NAME = 'Natural Gas Field';
export const GAS_PAD = { minX: -150, maxX: 150, minZ: -165, maxZ: 165 };

/** Working zones, local metres: [id, title, cx, cz, width (x), depth (z)]. They never touch the roads (spine x -5..5, cross road z 68..78). */
export const GAS_ZONES: readonly [string, string, number, number, number, number][] = [
  ['wells', 'Well field', -80, -55, 120, 190],
  ['process', 'Gas processing', 85, 15, 120, 90],
  ['storage', 'Storage and flare', 85, -100, 120, 90],
  ['gate', 'Gate and office', -72.5, 120, 125, 70],
];

const LABELS: [string, number, number, number, number?][] = [
  ['Natural gas field', 0, 14, 150, 1.4],
  ['Well field', -80, 6, -55, 1.2],
  ['Gas processing', 85, 6, 15, 1.2],
  ['Storage and flare', 85, 6, -100, 1.2],
  ['Gate and office', -72.5, 12, 104, 1.2],
  ['Gatehouse', GATEHOUSE.cx, 5, GATEHOUSE.cz, 0.8],
  ['Admin office', ADMIN.cx, 11, ADMIN.cz, 1.0],
  ['Central control room', CONTROL.cx, 8, CONTROL.cz, 1.0],
  ['Fire water tank', FIRE_TANK.cx, 11, FIRE_TANK.cz, 0.8],
  ['Fire pump house', PUMPHOUSE.cx, 6, PUMPHOUSE.cz, 0.8],
  ['Car park', 47, 3, 121, 0.9],
  ['Windsock', WINDSOCK.x, WINDSOCK.h + 3, WINDSOCK.z, 0.7],
  ['Emergency assembly point', ASSEMBLY.x, 5, ASSEMBLY.z, 0.8],
  ['Fire main (hydrants)', -40, 3, 81.5, 0.7],
  ['Access drive to the collector road', 0, 4, 275, 0.9],
  ['Site gate', 0, 7.4, GATE.z, 0.9],
  ['Tanker loading bay', 17, 6, -89, 0.8],
  ['Main road', 0, 4, -30, 0.9],
  ['Gathering line (to the pipe rack)', -28, 3, 34, 0.8],
  ['Pipe rack over the main road', 0, 10, 30, 0.9],
  ['Inlet separator', 45, 7, 30, 0.9],
  ['TEG dehydration tower', 80, 20, 30, 0.9],
  ['Glycol reboiler', 80, 13.5, 48, 0.8],
  ['Compressors', 120, 8.5, 30, 1.0],
  ['Air cooler', 125, 8, -8, 0.9],
  ['Condensate line', 45, 3, -45, 0.7],
  ['Sales gas line', 126, 3, -42, 0.7],
  ['Condensate tanks and dike', 50, 12, -109, 0.9],
  ['Metering station', 126, 7, -68, 0.9],
  ['Pig launcher', 131, 3.5, -118, 0.8],
  ['Export pipeline (buried, markers)', 230, 4, EXPORT.z, 0.9],
  ['Flare stack', 140, 44, -141, 1.0],
  ['Knock-out drum', 140, 5, -129, 0.7],
  ['Drilling rig', RIG_PAD.cx, 44, RIG_PAD.cz, 1.0],
  ...WELLS.map(([id, x, z]): [string, number, number, number, number] => [`Well ${id.slice(1)}`, x, 6.5, z, 0.8]),
];
const stop = (id: string, title: string, text: string, az: number, el: number, dist: number, target: [number, number, number]): TourStop => ({ id, partId: 'layout', titleBn: title, voiceId: id, text, shot: { azimuthDeg: az, elevationDeg: el, distance: dist, target } });
const TOUR: TourStop[] = [
  stop('intro', 'The natural gas field', 'This is the natural gas field. Gas comes up from the wells, is cleaned and dried in the processing area, and leaves by pipeline. The whole site is built: ground, roads, wells, processing, storage, flare, gate, office, and the trucks and people at work.', 200, 38, 330, [0, 0, 0]),
  stop('ground', '1. The level ground', 'A gas site needs level ground for its tanks and pipes. The west part of this land was already flat, so the pad stands there. On the east side the hill was cut back to make room, and the slope was graded so it does not slide.', 120, 18, 180, [140, 4, 0]),
  stop('zones', '2. Four working zones', 'The site is planned in four zones: the well field in the north-west, gas processing in the middle, storage and flare in the north-east, and the gate and office in the south. Heavy equipment stays apart from the offices for safety.', 160, 55, 300, [0, 0, 0]),
  stop('road', '3. The main road', 'One main road runs from the south gate up the middle of the site. Trucks and the crew use it, and a cross road reaches the processing zone.', 20, 30, 140, [0, 0, 70]),
  stop('gate', '4. The south gate', 'The fence has one gate, on the south side, in line with the main road. Every truck and every worker comes in here, so the gate and the office zone stand right beside it and nobody has to cross the working zones.', 340, 24, 150, [0, 3, 150]),
  stop('wells', '5. The well field', 'Six producing wells stand on their own concrete pads, 50 to 60 metres apart so that a fire or a leak at one well cannot reach the next. Each well is a steel pipe, the casing, drilled about two kilometres down into the gas reservoir.', 150, 35, 150, [-80, 0, -65]),
  stop('tree', '6. The wellhead', 'The valve stack on top of the casing is called a Christmas tree. The gas comes up by its own pressure. The master valve below can shut the well completely, the wing valve sends the gas into the flow line, and the cap on top lets a crew lower tools into the well.', 130, 14, 16, [-50, 2.5, -115]),
  stop('gather', '7. The gathering line', 'A yellow flow line leaves every wellhead and joins the gathering header along the east side of the well field. The yellow dots show the gas moving. The header ends at an isolation valve; the next step carries it on to the processing area.', 80, 32, 140, [-60, 1, -50]),
  stop('rig', '8. The drilling rig', 'A drilling rig digs new wells. The derrick lifts and lowers the pipe, the rotary table on the floor turns it, and mud from the mud tanks is pumped down to cool the bit and carry the rock out. Keep clear: the legs and the tanks are solid.', 210, 22, 90, [-80, 18, 18]),
  stop('rack', '9. The pipe rack', 'The gas crosses the main road on a pipe rack seven and a half metres up, so trucks pass underneath. The rack is made of steel frames with a cable tray beside the pipe.', 20, 12, 60, [0, 7, 30]),
  stop('separator', '10. The inlet separator', 'The raw gas first enters a horizontal separator. Water and light oil, called condensate, are heavier than gas, so they fall to the bottom and leave by the thin dark line going north to storage. The gas leaves from the top.', 120, 18, 40, [45, 3, 30]),
  stop('teg', '11. Drying the gas', 'Wet gas would make ice and corrode the pipeline. In the tall contactor tower the gas rises through glycol, a liquid that soaks up water. The wet glycol goes to the reboiler, where heat boils the water off, and the clean glycol returns to the top of the tower.', 150, 20, 55, [80, 7, 36]),
  stop('compressor', '12. The compressors', 'Two compressors push the dry gas up to pipeline pressure. The electric motor on the right turns the shaft, and the casing on the left squeezes the gas. The roof keeps the rain and sun off the machines.', 200, 18, 50, [114, 2, 30]),
  stop('cooler', '13. The air cooler', 'Compressing the gas makes it hot. The hot gas flows through the tube bundle of the air cooler while two big fans blow air over the tubes. The cooled gas leaves to the north towards the metering station, which comes in a later step.', 160, 24, 45, [125, 4, -8]),
  stop('tanks', '14. The condensate tanks', 'The condensate that the separator caught is stored in two tanks. Both stand inside a concrete dike. If a tank ever leaked, the dike would hold all the liquid so it cannot spread. A tanker truck takes the condensate away.', 120, 25, 80, [50, 4, -108]),
  stop('meter', '15. The metering station', 'The sales gas is measured before it leaves, because it is sold by the cubic metre. The gas passes an ultrasonic flow meter on one of two parallel runs. The second run is a spare, so one meter can be serviced while the other works.', 200, 22, 45, [126, 2, -68]),
  stop('export', '16. The export pipeline', 'At the pig launcher a plug called a pig is pushed into the pipeline. The gas drives it along and it scrapes the pipe clean. From here the pipeline is buried. The yellow marker posts show where it runs, east over the hill to the area fence and on to the gas grid.', 60, 20, 110, [180, 3, -118]),
  stop('flare', '17. The flare stack', 'If the pressure in the plant gets too high, a relief valve opens and the extra gas goes to the flare. The knock-out drum catches liquid drops first, then the gas burns safely at the top of the tall stack. The stack stands far from the tanks and the offices.', 230, 12, 90, [140, 12, -135]),
  stop('office', '18. The gate and the office', 'Everyone enters through the gatehouse, where the guard checks each vehicle and person. Beyond it are the admin office, the central control room and the car park. Cars never go into the process area: the plant is reached on foot with a permit.', 330, 22, 90, [-60, 3, 125]),
  stop('control', '19. The central control room', 'The control room is low and strongly built, because it must keep working even in an emergency. Operators watch every pressure and flow on screens here, and the mast and dish on the roof carry the radio and data links.', 200, 16, 40, [-60, 3, 120]),
  stop('fire', '20. Fire protection', 'A fire tank and a diesel fire pump feed a ring of water pipe with hydrants every 40 to 60 metres. The pump runs on diesel so it still works if the power fails. The windsock shows which way the wind blows, and on an alarm everyone walks upwind to the assembly point.', 120, 20, 120, [-60, 2, 90]),
  stop('drive', '21. The access drive and the gate', 'The gas field has its own access drive. It runs from the collector road, climbs the slope, passes through the gate in the fence and joins the main road of the site. Traffic keeps left, as everywhere in the city.', 20, 22, 140, [0, 3, 250]),
  stop('bay', '22. Loading the condensate tanker', 'A tanker truck comes in off the main road, stops on the yellow line and fills from the loading arm. The condensate reaches the arm from the tank farm through a pipe that crosses over the dike wall. Then the tanker turns round on the apron and drives out.', 150, 24, 55, [22, 2, -92]),
  stop('crew', '23. The crew at work', 'People work all over the site: a guard at the gate, a crew at the rig, an inspector who visits each well, an operator who checks the machines, and staff who walk to the office. They wear helmets and bright vests so they can be seen from far away.', 300, 20, 90, [-70, 1, 30]),
];

export function createGasField(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', GAS_PAD.maxX);
  const mats = createMaterials();
  const site = new Site({ minX: GAS_PAD.minX - 1, maxX: GAS_PAD.maxX + 1, minZ: GAS_PAD.minZ - 1, maxZ: GAS_PAD.maxZ + 1 }, GAS_PAD);
  const anim = new AnimSet();
  const solids: SolidShape[] = [];
  const root = new THREE.Group();
  root.name = 'gas';
  const group = new THREE.Group();
  group.name = 'layout';
  root.add(group);
  const parts: InfraPart[] = [{ id: 'layout', nameBn: 'Site plan', group }];
  root.add(site.buildGround(mats.gravel, opts.skirtDepth, mats.concreteDark));

  // roads (asphalt with yellow edge lines): the main road from the south gate to the north end, and a cross road to the processing zone
  const road = (w: number, d: number, cx: number, cz: number): void => {
    box(group, w, 0.05, d, mats.asphalt, cx, 0.02, cz);
  };
  road(10, 330, 0, 0); // main road, x -5..5
  road(140, 10, 75, 73); // cross road, x 5..145, z 68..78
  for (const x of [-4.6, 4.6]) box(group, 0.25, 0.02, 330, mats.yellow, x, 0.06, 0);
  // zone slabs: flat concrete floors with a yellow outline (the equipment stands on them in the next steps)
  for (const [, , cx, cz, w, d] of GAS_ZONES) {
    box(group, w, 0.04, d, mats.concrete, cx, 0.03, cz);
    for (const s of [-1, 1]) {
      box(group, w, 0.02, 0.3, mats.yellow, cx, 0.06, cz + (s * (d - 0.3)) / 2);
      box(group, 0.3, 0.02, d, mats.yellow, cx + (s * (w - 0.3)) / 2, 0.06, cz);
    }
  }

  buildWells(group, mats, anim, solids); // GAS-2
  buildProcessing(group, mats, anim, solids); // GAS-3
  buildStorage(group, mats, anim, solids, opts.groundY); // GAS-4
  buildOffice(group, mats, anim, solids); // GAS-5
  buildAccess(group, mats, anim, solids, opts.groundY); // GAS-6: access drive, gate, tanker loading bay
  buildActivity(group, mats, anim, opts.groundY); // GAS-6: tanker, pickup, workers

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
      const fx = o.name === 'fx';
      o.castShadow = !mat.transparent && !fx;
      o.receiveShadow = !fx;
    }
  });
  root.updateWorldMatrix(true, true);
  return {
    id: 'gas',
    nameBn: NAME,
    category: 'energy',
    narrationLang: 'en',
    root,
    parts,
    tour: TOUR,
    legend: [],
    footprint: { width: 302, depth: 332 },
    solids: () => [...solids],
    setLabelsVisible: (v) => { labels.visible = v; },
    update: (dt) => anim.update(dt),
    dispose: () => {
      root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose(); });
      Object.values(mats.pipe).forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, m]) => { if (k !== 'pipe') (m as THREE.Material).dispose(); });
      anim.dispose();
    },
  };
}

export const gasFieldDef: InfrastructureDef = { id: 'gas', nameBn: NAME, category: 'energy', create: (o) => createGasField(o) };

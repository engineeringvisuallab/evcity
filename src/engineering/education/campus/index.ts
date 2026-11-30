import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart } from '../../core/types';
import { resolveOptions } from '../../core/options';
import { collectSolids } from '../../core/solids';
import { createMaterials } from '../../core/materials';
import { Site } from '../../core/Site';
import { makeLabel } from '../../core/Labels';
import { PAD, SITE } from './layout';
import { buildSiteWorks } from './parts/site';
import { buildLectureHall } from './parts/lecture';
import { buildLibrary } from './parts/library';
import { buildWorkshop } from './parts/workshop';
import { buildMaterialsLab, buildElectricalLab } from './parts/labs';
import { buildHostel } from './parts/hostel';
import { buildSports } from './parts/sports';
import { buildDrive } from './parts/drive';
import { buildAcademic } from './parts/academic';
import { buildCommunity } from './parts/community';
import { buildLake } from './parts/lake';
import { CAMPUS_TOUR } from './tourScript';
import { AnimSet } from '../../core/anim';

/** Floating name tags: [text, x, y, z] (local metres). Hostel and sports tags: C3. */
const LABELS: [string, number, number, number][] = [
  ['Main Gate', -90, 9, 82],
  ['Administration', -45, 11, 69],
  ['Central Quad', 0, 6, 12],
  ['Lecture Halls', 0, 15, -45],
  ['Central Library', 68, 15, -45],
  ['Mechanical Workshop', -101, 12, -62],
  ['Materials & Structures Lab', -101, 12, -26],
  ['Electrical & Electronics Lab', -101, 9, 2],
  ['Hostel A', 108, 17, -66],
  ['Hostel B', 108, 17, -36],
  ['Mess Hall', 108, 9, -10],
  ['Sports Ground', 87, 14, 26],
  ['Civil Engineering', -20, 15, -75],
  ['Computer Science', 20, 15, -75],
  ['Auditorium', 70, 14, -75],
  ['Central Mosque', 62, 19, -10],
  ['Medical Centre', 83, 8, -10],
  ['Student Centre', 0, 10, 71],
  ['Bank & ATM', 28, 7, 71],
  ['Shaheed Minar', 62, 12, 73],
  ['Campus Pond', 100, 5, 73],
  ['Bus Stop', -27, 6, 48.5],
  ['Campus Lake', -103, 6, 30],
];

export function createCampus(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', PAD.maxX);
  const mats = createMaterials();
  const site = new Site(SITE, PAD);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = 'campus';
  const parts: InfraPart[] = [buildSiteWorks(mats), buildLectureHall(mats), buildLibrary(mats), buildWorkshop(mats, anim), buildMaterialsLab(mats, anim), buildElectricalLab(mats, anim), buildHostel(mats), buildSports(mats, anim), buildDrive(mats, opts.groundY), buildAcademic(mats), buildCommunity(mats, anim), buildLake(mats, anim)];
  for (const p of parts) root.add(p.group);
  anim.update(0); // put the moving things (runners, forklift, shuttle bus) on their first positions before the first frame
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
    id: 'campus',
    narrationLang: 'en',
    nameBn: 'Engineering Institute',
    category: 'civil',
    root,
    parts,
    tour: CAMPUS_TOUR,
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

export const campusDef: InfrastructureDef = {
  id: 'campus',
  nameBn: 'Engineering Institute',
  category: 'civil',
  create: (o) => createCampus(o),
};

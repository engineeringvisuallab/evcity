import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart } from '../core/types';
import { resolveOptions } from '../core/options';
import { collectSolids } from '../core/solids';
import { createMaterials } from '../core/materials';
import { Site } from '../core/Site';
import { makeLabel } from '../core/Labels';
import { PAD, SITE } from './layout';
import { NUCLEAR_TOUR } from './tourScript';
import { buildNuclearGate, buildNuclearSite, buildNuclearSecurity } from './parts';
import { createNuclearMats } from './ctx';
import { buildReactor } from './reactor';
import { buildPrimaryLoop } from './primary';
import { buildSecondary } from './secondary';
import { buildCooling } from './cooling';
import { buildFuelBuilding, buildDiesel, buildZones } from './safety';
import { buildControlRoom } from './control';
import { AnimSet } from '../core/anim';

/** Floating name tags: [text, x, y, z] (local metres). More are added with each step. */
const LABELS: [string, number, number, number][] = [
  ['Main Gate', 0, 10, 104],
  ['Administration Building', -62, 11, 78],
  ['Car Park', 62, 6, 80],
  ['Security Checkpoint', 0, 10, 46],
  ['Reactor Containment', -60, 52, -35],
  ['Reactor Vessel', -60, 22, -35],
  ['Control Rods', -60, 25, -35],
  ['Steam Generator', -48, 26, -29],
  ['Reactor Coolant Pump', -51, 10, -34],
  ['Pressurizer', -63, 19, -46],
  ['Main Steam Pipes', -30, 31, -38],
  ['Turbine Hall', 47, 24, -35],
  ['HP Turbine', 25, 15.5, -35],
  ['LP Turbines', 46, 18.5, -35],
  ['Generator', 69, 15, -35],
  ['Condenser', 45, 8.5, -35],
  ['Moisture Separator Reheater', 46, 7, -43],
  ['Deaerator', 22, 17, -25.5],
  ['Feed Pumps', 29, 4.5, -25],
  ['Transformer', 86, 9, -35],
  ['Cooling Tower', 100, 60, -57],
  ['Cooling Water Pipes', 82, 6, -45],
  ['Cold Water Pumps', 83, 5, -55],
  ['Make-up Water Intake', 120, 6, -51],
  ['Spent Fuel Building', -60, 16, 8],
  ['Spent Fuel Pool', -62, 9, 3],
  ['Fuel Handling Crane', -62, 10, 3],
  ['Dry Cask Storage', -105, 8, 8],
  ['Emergency Diesel A', 26, 11, 34],
  ['Emergency Diesel B', 58, 11, 34],
  ['Radiation Zones', 16, 7, 51],
  ['Main Control Room', -20, 11, 6],
  ['Video Wall', -30, 6.5, 6],
  ['SCRAM Button', -23, 3.2, 5],
];

export function createNuclearPlant(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', PAD.maxX);
  const mats = createMaterials();
  const nm = createNuclearMats();
  const anim = new AnimSet();
  const site = new Site(SITE, PAD);
  const root = new THREE.Group();
  root.name = 'nuclear';
  const parts: InfraPart[] = [buildNuclearGate(mats), buildNuclearSite(mats), buildNuclearSecurity(mats), buildReactor(mats, nm, anim), buildPrimaryLoop(mats, nm, anim), buildSecondary(mats, nm, anim), buildCooling(mats, nm, anim), buildFuelBuilding(mats, nm, anim), buildDiesel(mats, nm, anim), buildZones(mats, nm, anim), buildControlRoom(mats, nm, anim)];
  for (const p of parts) root.add(p.group);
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
    id: 'nuclear',
    nameBn: 'Nuclear Power Plant (PWR)',
    category: 'energy',
    narrationLang: 'en', // the tour text is English (same as the other plants), without this the game would read it with the Bangla voice
    root,
    parts,
    tour: NUCLEAR_TOUR,
    legend: [],
    footprint: { width: SITE.maxX - SITE.minX, depth: SITE.maxZ - SITE.minZ },
    solids: () => collectSolids(root),
    setLabelsVisible: (v) => {
      labels.visible = v;
    },
    update: (dt) => anim.update(dt),
    dispose: () => {
      Object.values(nm).forEach((x) => x.dispose());
      anim.dispose();
      for (const p of parts) ((p.group.userData.disposables as THREE.Material[] | undefined) ?? []).forEach((x) => x.dispose());
      root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
      });
      Object.entries(mats).forEach(([k, m]) => {
        if (k === 'pipe') Object.values(m as Record<string, THREE.Material>).forEach((x) => x.dispose());
        else (m as THREE.Material).dispose();
      });
    },
  };
}

export const nuclearDef: InfrastructureDef = {
  id: 'nuclear',
  nameBn: 'Nuclear Power Plant (PWR)',
  category: 'energy',
  create: (o) => createNuclearPlant(o),
};

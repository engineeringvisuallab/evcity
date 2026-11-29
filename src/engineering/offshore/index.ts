import * as THREE from 'three';
import type { Infrastructure, InfrastructureDef, InfraBuildOptions, InfraPart } from '../core/types';
import { resolveOptions } from '../core/options';
import { collectSolids } from '../core/solids';
import { createMaterials } from '../core/materials';
import { makeLabel } from '../core/Labels';
import { AnimSet } from '../core/anim';
import { PAD, SITE, PL, DK, TURBINES, SUBSEA_WELL, VESSEL } from './layout';
import { OFFSHORE_TOUR } from './tourScript';
import { createOffshoreMats, makeCtx } from './ctx';
import { buildJacket } from './jacket';
import { buildTopsides } from './topsides';
import { buildProcess } from './process';
import { buildSubsea } from './subsea';
import { buildWind } from './wind';
import { buildVessel } from './vessel';

/** Floating name tags: [text, x, y, z] in PLATFORM-local metres (x, y, z), turned into site-local below. */
const PLATFORM_LABELS: [string, number, number, number][] = [
  ['Steel Jacket', 0, 8, 0],
  ['Splash Zone', 17, 4, 14],
  ['Main Deck', 0, DK + 3, -14],
  ['Wells & Christmas Trees', -10, DK + 6, 7],
  ['Drilling Derrick', -9.5, DK + 47, 0],
  ['Production Separator', 6, DK + 5, -10],
  ['Gas Scrubber', 14, DK + 8, -10],
  ['Gas Compressor', 15, DK + 5, -3.5],
  ['Export Pump', 3, DK + 3, -13.6],
  ['Gas Turbine Generators', -5, DK + 8, 12],
  ['Flare Boom', -33, DK + 30, -28],
  ['Living Quarters', 13.5, DK + 14, 8.5],
  ['Helideck', 16, DK + 17, 8.5],
  ['Lifeboats', 22, DK + 11, 6],
  ['Pedestal Crane', -17, DK + 24, 13.5],
  ['Boat Landing', 6, 6, 51],
  ['Stair to Deck', 3, 10, 30],
  ['Oil Riser', 6, 6, -21],
  ['Gas Riser', 10, 6, -21],
  ['Power Cable J-Tube', 23, 8, 6],
];
const SITE_LABELS: [string, number, number, number][] = [
  ['Supply Vessel', VESSEL.x, 12, VESSEL.z],
  ['Satellite Well', SUBSEA_WELL.x, -36, SUBSEA_WELL.z],
  ['Oil & Gas Pipelines', PL.x + 8, -30, -150],
  ['Wind Turbine 1', TURBINES[0].x, 105, TURBINES[0].z],
  ['Wind Turbine 2', TURBINES[1].x, 105, TURBINES[1].z],
  ['Wind Turbine 3', TURBINES[2].x, 105, TURBINES[2].z],
  ['Monopile Foundation', TURBINES[1].x, 14, TURBINES[1].z + 8],
];

export function createOffshoreSite(options?: InfraBuildOptions): Infrastructure {
  const opts = resolveOptions(options, 'E', PAD.maxX);
  const mats = createMaterials();
  const om = createOffshoreMats();
  const ctx = makeCtx(opts);
  const anim = new AnimSet();
  const root = new THREE.Group();
  root.name = 'offshore';
  const parts: InfraPart[] = [
    buildJacket(mats, om, ctx),
    buildTopsides(mats, om, ctx, anim),
    buildProcess(mats, om, anim),
    buildSubsea(mats, om, ctx, anim),
    buildWind(mats, om, ctx, anim),
    buildVessel(mats, om, anim),
  ];
  for (const pt of parts) root.add(pt.group);

  const labels = new THREE.Group();
  labels.name = 'labels';
  for (const [text, x, y, z] of PLATFORM_LABELS) {
    const tag = makeLabel(text);
    tag.position.set(PL.x + x, y, PL.z + z);
    labels.add(tag);
  }
  for (const [text, x, y, z] of SITE_LABELS) {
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
    id: 'offshore',
    nameBn: 'Offshore Oil, Gas & Wind Platform',
    category: 'energy',
    narrationLang: 'en', // the tour text is English: without this the game would read it with the Bangla voice
    root,
    parts,
    tour: OFFSHORE_TOUR,
    legend: [],
    footprint: { width: SITE.maxX - SITE.minX, depth: SITE.maxZ - SITE.minZ },
    solids: () => collectSolids(root),
    setLabelsVisible: (v) => {
      labels.visible = v;
    },
    update: (dt) => anim.update(dt),
    dispose: () => {
      Object.values(om).forEach((x) => x.dispose());
      anim.dispose();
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

export const offshoreDef: InfrastructureDef = {
  id: 'offshore',
  nameBn: 'Offshore Oil, Gas & Wind Platform',
  category: 'energy',
  create: (o) => createOffshoreSite(o),
};
